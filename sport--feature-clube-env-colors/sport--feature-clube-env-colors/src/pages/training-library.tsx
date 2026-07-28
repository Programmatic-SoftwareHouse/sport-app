import { useState, useEffect, useCallback, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Stage, Layer, Image as KonvaImage, Circle, Rect, Line, Arrow, Text as KonvaText, Group, Transformer } from 'react-konva';
import type Konva from 'konva';
import type { KonvaEventObject } from 'konva/lib/Node';
import { useSessionStore } from "@/app/store";
import {
    type TrainingPlan,
    type TrainingStep,
    type DrawingObject,
    FOOTBALL_BACKGROUNDS,
    getBackgroundUrl,
    PLAYER_COLORS,
    generateObjectId,
    generateStepId,
    createTrainingPlan,
    updateTrainingPlan,
    deleteTrainingPlan,
    subscribeToClubTrainingPlans,
    uploadPlanGif,
} from "@/services/api/firestore-training";
import toast from "react-hot-toast";
import { cn } from "@/lib/cn";
import {
    ArrowLeft, Plus, Save, Eye, Download, Pencil, Trash2, Play, Pause,
    ChevronLeft, ChevronRight, MousePointer2, X, Clock, Users, Search,
    ListOrdered, AlignLeft, Loader2, ImageOff,
} from "lucide-react";

export const meta = () => {
    return [
        { title: "Training Library | Development" },
        { name: "description", content: "Create and manage training exercises and drills" },
    ];
};

type ViewMode = 'list' | 'create' | 'edit' | 'preview';
type Tool = 'select' | 'player' | 'ball' | 'cone' | 'goal' | 'ladder' | 'hurdle' | 'pole' | 'mannequin' | 'flag' |
    'circle' | 'rectangle' | 'line' | 'arrow' | 'curved-arrow' | 'dashed-line' | 'text' | 'zone';

const CANVAS_WIDTH = 600;
const CANVAS_HEIGHT = 600;

const decodeUserIdFromToken = (token: string | null): string => {
    if (!token) return "unknown-user";
    try {
        const payload = JSON.parse(atob(token.split(".")[1] ?? ""));
        return payload.sub ?? payload.userId ?? payload.id ?? "unknown-user";
    } catch {
        return "unknown-user";
    }
};

export default function TrainingLibraryPage() {
    const selectedClubId = useSessionStore((state) => state.selectedClubId);
    const token = useSessionStore((state) => state.token);
    const createdBy = decodeUserIdFromToken(token);
    const [viewMode, setViewMode] = useState<ViewMode>('list');
    const [plans, setPlans] = useState<TrainingPlan[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedPlan, setSelectedPlan] = useState<TrainingPlan | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [rightPanelTab, setRightPanelTab] = useState<'steps' | 'details'>('steps');

    // Editor state
    const [currentPlan, setCurrentPlan] = useState<Partial<TrainingPlan>>({
        title: '',
        introduction: '',
        description: '',
        keyCoachingPoints: '',
        tags: [],
        duration: 15,
        minPlayers: 8,
        materials: '',
        backgroundType: 'tall_full',
        backgroundCategory: 'football',
        steps: [],
    });
    const [currentStepIndex, setCurrentStepIndex] = useState(0);
    const [showBackgroundPicker, setShowBackgroundPicker] = useState(false);

    // Canvas state
    const stageRef = useRef<Konva.Stage>(null);
    const transformerRef = useRef<Konva.Transformer>(null);
    const [activeTool, setActiveTool] = useState<Tool>('select');
    const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);
    const [activePlayerColor, setActivePlayerColor] = useState<keyof typeof PLAYER_COLORS>('orange');
    const [backgroundImage, setBackgroundImage] = useState<HTMLImageElement | null>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
    const [showTextInput, setShowTextInput] = useState(false);
    const [textInputPos, setTextInputPos] = useState({ x: 0, y: 0 });
    const [textInput, setTextInput] = useState('');

    // Preview state
    const [previewStepIndex, setPreviewStepIndex] = useState(0);
    const [isPlaying, setIsPlaying] = useState(false);
    const [tagInput, setTagInput] = useState('');
    const [animatedObjects, setAnimatedObjects] = useState<DrawingObject[]>([]);
    const [isAnimating, setIsAnimating] = useState(false);
    const animationRef = useRef<number | null>(null);
    const [animationSpeed, setAnimationSpeed] = useState(1000);

    // Load plans from Firebase
    useEffect(() => {
        if (!selectedClubId) {
            setLoading(false);
            return;
        }
        const unsubscribe = subscribeToClubTrainingPlans(selectedClubId, (loadedPlans) => {
            setPlans(loadedPlans);
            setLoading(false);
        });
        return () => unsubscribe();
    }, [selectedClubId]);

    // Load background image when changed
    useEffect(() => {
        if (!currentPlan.backgroundType || !currentPlan.backgroundCategory) return;
        const url = getBackgroundUrl(
            currentPlan.backgroundCategory as 'football' | 'football-bw',
            currentPlan.backgroundType,
            false
        );
        if (url) {
            const img = new window.Image();
            img.crossOrigin = 'anonymous';
            img.src = url;
            img.onload = () => setBackgroundImage(img);
        }
    }, [currentPlan.backgroundType, currentPlan.backgroundCategory]);

    // Update transformer when selection changes
    useEffect(() => {
        if (!transformerRef.current || !stageRef.current || viewMode === 'preview') return;
        const transformer = transformerRef.current;
        if (selectedObjectId) {
            const node = stageRef.current.findOne(`#${selectedObjectId}`);
            if (node) transformer.nodes([node]);
        } else {
            transformer.nodes([]);
        }
        transformer.getLayer()?.batchDraw();
    }, [selectedObjectId, currentPlan.steps, viewMode]);

    // Smooth animation between steps
    const animateToStep = useCallback((fromStep: TrainingStep, toStep: TrainingStep, duration: number) => {
        const startTime = performance.now();
        const fromObjects = new Map(fromStep.objects.map(obj => [obj.id, obj]));
        const toObjects = new Map(toStep.objects.map(obj => [obj.id, obj]));
        const allIds = new Set([...fromObjects.keys(), ...toObjects.keys()]);

        const animate = (currentTime: number) => {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const easeProgress = progress < 0.5
                ? 2 * progress * progress
                : 1 - Math.pow(-2 * progress + 2, 2) / 2;

            const interpolatedObjects: DrawingObject[] = [];
            allIds.forEach(id => {
                const fromObj = fromObjects.get(id);
                const toObj = toObjects.get(id);
                if (fromObj && toObj) {
                    interpolatedObjects.push({
                        ...toObj,
                        x: fromObj.x + (toObj.x - fromObj.x) * easeProgress,
                        y: fromObj.y + (toObj.y - fromObj.y) * easeProgress,
                        rotation: (fromObj.rotation || 0) + ((toObj.rotation || 0) - (fromObj.rotation || 0)) * easeProgress,
                        width: fromObj.width && toObj.width
                            ? fromObj.width + (toObj.width - fromObj.width) * easeProgress
                            : toObj.width,
                        height: fromObj.height && toObj.height
                            ? fromObj.height + (toObj.height - fromObj.height) * easeProgress
                            : toObj.height,
                        radius: fromObj.radius && toObj.radius
                            ? fromObj.radius + (toObj.radius - fromObj.radius) * easeProgress
                            : toObj.radius,
                    });
                } else if (toObj) {
                    interpolatedObjects.push({ ...toObj });
                } else if (fromObj && progress < 1) {
                    interpolatedObjects.push({ ...fromObj });
                }
            });

            setAnimatedObjects(interpolatedObjects);
            if (progress < 1) {
                animationRef.current = requestAnimationFrame(animate);
            } else {
                setIsAnimating(false);
                setAnimatedObjects(toStep.objects);
            }
        };

        setIsAnimating(true);
        animationRef.current = requestAnimationFrame(animate);
    }, []);

    useEffect(() => {
        if (viewMode === 'preview' && currentPlan.steps && currentPlan.steps.length > 0) {
            const currentStep = currentPlan.steps[previewStepIndex];
            if (currentStep && !isAnimating) {
                setAnimatedObjects(currentStep.objects);
            }
        }
    }, [viewMode, currentPlan.steps, previewStepIndex, isAnimating]);

    const goToStepAnimated = useCallback((newIndex: number) => {
        if (!currentPlan.steps || isAnimating) return;
        const currentStep = currentPlan.steps[previewStepIndex];
        const nextStep = currentPlan.steps[newIndex];
        if (currentStep && nextStep && previewStepIndex !== newIndex) {
            animateToStep(currentStep, nextStep, animationSpeed);
            setPreviewStepIndex(newIndex);
        }
    }, [currentPlan.steps, previewStepIndex, isAnimating, animateToStep, animationSpeed]);

    useEffect(() => {
        if (!isPlaying || viewMode !== 'preview' || !currentPlan.steps || currentPlan.steps.length <= 1 || isAnimating) return;
        const timeoutId = setTimeout(() => {
            const nextIndex = (previewStepIndex + 1) % currentPlan.steps!.length;
            goToStepAnimated(nextIndex);
        }, animationSpeed + 500);
        return () => clearTimeout(timeoutId);
    }, [isPlaying, viewMode, currentPlan.steps, previewStepIndex, isAnimating, goToStepAnimated, animationSpeed]);

    useEffect(() => {
        return () => {
            if (animationRef.current) cancelAnimationFrame(animationRef.current);
        };
    }, []);

    // Keyboard shortcuts
    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Delete' || e.key === 'Backspace') {
                if (!showTextInput && selectedObjectId && viewMode !== 'preview') {
                    deleteSelectedObject();
                }
            }
            if (e.key === 'Escape') {
                setSelectedObjectId(null);
                setActiveTool('select');
                setShowTextInput(false);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [selectedObjectId, showTextInput, viewMode]);

    const getCurrentStep = useCallback((): TrainingStep | null => {
        if (!currentPlan.steps || currentPlan.steps.length === 0) return null;
        const index = viewMode === 'preview' ? previewStepIndex : currentStepIndex;
        return currentPlan.steps[index] || null;
    }, [currentPlan.steps, currentStepIndex, previewStepIndex, viewMode]);

    const updateCurrentStep = useCallback((updater: (step: TrainingStep) => TrainingStep) => {
        setCurrentPlan(prev => {
            if (!prev.steps) return prev;
            const newSteps = [...prev.steps];
            newSteps[currentStepIndex] = updater(newSteps[currentStepIndex]);
            return { ...prev, steps: newSteps };
        });
    }, [currentStepIndex]);

    const addStep = useCallback(() => {
        const currentStep = getCurrentStep();
        const newStep: TrainingStep = {
            id: generateStepId(),
            name: `Step ${(currentPlan.steps?.length || 0) + 1}`,
            duration: 1500,
            objects: currentStep ? [...currentStep.objects] : [],
        };
        setCurrentPlan(prev => ({
            ...prev,
            steps: [...(prev.steps || []), newStep],
        }));
        setCurrentStepIndex((currentPlan.steps?.length || 0));
    }, [currentPlan.steps, getCurrentStep]);

    const deleteStep = useCallback((index: number) => {
        if (!currentPlan.steps || currentPlan.steps.length <= 1) return;
        setCurrentPlan(prev => ({
            ...prev,
            steps: prev.steps?.filter((_, i) => i !== index),
        }));
        if (currentStepIndex >= (currentPlan.steps.length - 1)) {
            setCurrentStepIndex(Math.max(0, currentStepIndex - 1));
        }
    }, [currentPlan.steps, currentStepIndex]);

    const deleteSelectedObject = useCallback(() => {
        if (!selectedObjectId) return;
        updateCurrentStep(step => ({
            ...step,
            objects: step.objects.filter(obj => obj.id !== selectedObjectId),
        }));
        setSelectedObjectId(null);
    }, [selectedObjectId, updateCurrentStep]);

    const handleStageClick = useCallback((e: KonvaEventObject<MouseEvent>) => {
        if (viewMode === 'preview') return;
        const stage = stageRef.current;
        if (!stage) return;
        const pos = stage.getPointerPosition();
        if (!pos) return;

        if (e.target === stage && activeTool === 'select') {
            setSelectedObjectId(null);
            return;
        }

        if (activeTool !== 'select' && e.target === stage) {
            if (activeTool === 'text') {
                setShowTextInput(true);
                setTextInputPos(pos);
                return;
            }

            const newObject: DrawingObject = {
                id: generateObjectId(),
                type: activeTool as DrawingObject['type'],
                x: pos.x,
                y: pos.y,
            };

            switch (activeTool) {
                case 'player':
                    newObject.playerColor = activePlayerColor;
                    newObject.radius = 15;
                    break;
                case 'ball':
                    newObject.radius = 10;
                    newObject.fill = '#fff';
                    newObject.stroke = '#000';
                    newObject.strokeWidth = 2;
                    break;
                case 'cone':
                    newObject.fill = '#f97316';
                    newObject.width = 20;
                    newObject.height = 25;
                    break;
                case 'goal':
                    newObject.width = 80;
                    newObject.height = 30;
                    newObject.stroke = '#fff';
                    newObject.strokeWidth = 3;
                    break;
                case 'ladder':
                    newObject.width = 40;
                    newObject.height = 100;
                    newObject.stroke = '#eab308';
                    newObject.strokeWidth = 2;
                    break;
                case 'hurdle':
                    newObject.width = 50;
                    newObject.height = 20;
                    newObject.fill = '#f97316';
                    break;
                case 'pole':
                    newObject.width = 6;
                    newObject.height = 60;
                    newObject.fill = '#f97316';
                    break;
                case 'flag':
                    newObject.width = 20;
                    newObject.height = 40;
                    newObject.fill = '#ef4444';
                    break;
                case 'mannequin':
                    newObject.fill = '#3b82f6';
                    newObject.width = 30;
                    newObject.height = 50;
                    break;
                case 'circle':
                    newObject.radius = 30;
                    newObject.stroke = '#fff';
                    newObject.strokeWidth = 2;
                    break;
                case 'rectangle':
                case 'zone':
                    newObject.width = 60;
                    newObject.height = 40;
                    newObject.stroke = activeTool === 'zone' ? '#f97316' : '#fff';
                    newObject.strokeWidth = 2;
                    newObject.fill = activeTool === 'zone' ? 'rgba(249, 115, 22, 0.2)' : undefined;
                    break;
            }

            if (!['line', 'arrow', 'curved-arrow', 'dashed-line'].includes(activeTool)) {
                updateCurrentStep(step => ({
                    ...step,
                    objects: [...step.objects, newObject],
                }));
            }
        }
    }, [activeTool, activePlayerColor, viewMode, updateCurrentStep]);

    const handleMouseDown = useCallback((e: KonvaEventObject<MouseEvent>) => {
        if (viewMode === 'preview') return;
        const stage = stageRef.current;
        if (!stage) return;
        const pos = stage.getPointerPosition();
        if (!pos || e.target !== stage) return;
        if (['line', 'arrow', 'curved-arrow', 'dashed-line'].includes(activeTool)) {
            setIsDrawing(true);
            setDrawStart(pos);
        }
    }, [activeTool, viewMode]);

    const handleMouseUp = useCallback((e: KonvaEventObject<MouseEvent>) => {
        if (!isDrawing || !drawStart || viewMode === 'preview') return;
        const stage = stageRef.current;
        if (!stage) return;
        const pos = stage.getPointerPosition();
        if (!pos) return;

        const newObject: DrawingObject = {
            id: generateObjectId(),
            type: activeTool as DrawingObject['type'],
            x: drawStart.x,
            y: drawStart.y,
            points: [0, 0, pos.x - drawStart.x, pos.y - drawStart.y],
            stroke: '#fff',
            strokeWidth: 3,
        };

        updateCurrentStep(step => ({
            ...step,
            objects: [...step.objects, newObject],
        }));
        setIsDrawing(false);
        setDrawStart(null);
    }, [activeTool, drawStart, isDrawing, viewMode, updateCurrentStep]);

    const handleDragEnd = useCallback((id: string, e: KonvaEventObject<DragEvent>) => {
        if (viewMode === 'preview') return;
        updateCurrentStep(step => ({
            ...step,
            objects: step.objects.map(obj =>
                obj.id === id ? { ...obj, x: e.target.x(), y: e.target.y() } : obj
            ),
        }));
    }, [viewMode, updateCurrentStep]);

    const handleTransformEnd = useCallback((id: string, e: KonvaEventObject<Event>) => {
        if (viewMode === 'preview') return;
        const node = e.target;
        updateCurrentStep(step => ({
            ...step,
            objects: step.objects.map(obj => {
                if (obj.id === id) {
                    const updated = { ...obj, x: node.x(), y: node.y(), rotation: node.rotation() };
                    if (obj.width) updated.width = node.width() * node.scaleX();
                    if (obj.height) updated.height = node.height() * node.scaleY();
                    if (obj.radius) updated.radius = obj.radius * Math.max(node.scaleX(), node.scaleY());
                    return updated;
                }
                return obj;
            }),
        }));
        node.scaleX(1);
        node.scaleY(1);
    }, [viewMode, updateCurrentStep]);

    const handleTextSubmit = useCallback(() => {
        if (!textInput.trim()) {
            setShowTextInput(false);
            setTextInput('');
            return;
        }
        const newObject: DrawingObject = {
            id: generateObjectId(),
            type: 'text',
            x: textInputPos.x,
            y: textInputPos.y,
            text: textInput,
            fontSize: 16,
            fill: '#fff',
        };
        updateCurrentStep(step => ({
            ...step,
            objects: [...step.objects, newObject],
        }));
        setShowTextInput(false);
        setTextInput('');
    }, [textInput, textInputPos, updateCurrentStep]);

    const [isExporting, setIsExporting] = useState(false);
    const [exportProgress, setExportProgress] = useState(0);

    const handleSavePlan = async () => {
        if (!selectedClubId) {
            toast.error('Please log in and select a club');
            return;
        }
        if (!currentPlan.title?.trim()) {
            toast.error('Please enter a title');
            return;
        }
        if (!currentPlan.steps || currentPlan.steps.length === 0) {
            toast.error('Please add at least one step');
            return;
        }

        setIsExporting(true);
        toast.loading('Saving exercise...', { id: 'save' });

        try {
            const planData = {
                ...currentPlan,
                clubId: selectedClubId,
                createdBy,
                title: currentPlan.title!,
                backgroundType: currentPlan.backgroundType!,
                backgroundCategory: currentPlan.backgroundCategory as 'football' | 'football-bw',
                steps: currentPlan.steps!,
            };

            let planId: string;
            if (selectedPlan?.id) {
                await updateTrainingPlan(selectedPlan.id, planData);
                planId = selectedPlan.id;
            } else {
                planId = await createTrainingPlan(planData);
            }

            if (backgroundImage && currentPlan.steps && currentPlan.steps.length > 0) {
                toast.loading('Generating preview...', { id: 'save' });
                try {
                    // @ts-expect-error gifenc doesn't have type declarations
                    const gifenc = await import('gifenc');
                    const GIFEncoder = gifenc.GIFEncoder || gifenc.default?.GIFEncoder;
                    const quantizeFn = gifenc.quantize || gifenc.default?.quantize;
                    const applyPaletteFn = gifenc.applyPalette || gifenc.default?.applyPalette;

                    if (GIFEncoder && quantizeFn && applyPaletteFn) {
                        const width = CANVAS_WIDTH;
                        const height = CANVAS_HEIGHT;
                        const framesPerTransition = 10;
                        const holdFrames = 8;
                        const frameDelay = 60;
                        const gif = GIFEncoder();
                        const canvas = document.createElement('canvas');
                        canvas.width = width;
                        canvas.height = height;
                        const ctx = canvas.getContext('2d')!;
                        const steps = currentPlan.steps;

                        const renderToCanvas = (objects: DrawingObject[]) => {
                            ctx.clearRect(0, 0, width, height);
                            ctx.drawImage(backgroundImage, 0, 0, width, height);
                            objects.forEach(obj => {
                                ctx.save();
                                ctx.translate(obj.x, obj.y);
                                if (obj.rotation) ctx.rotate((obj.rotation * Math.PI) / 180);
                                switch (obj.type) {
                                    case 'player':
                                        ctx.beginPath();
                                        ctx.arc(0, 0, obj.radius || 15, 0, Math.PI * 2);
                                        ctx.fillStyle = PLAYER_COLORS[obj.playerColor || 'orange'];
                                        ctx.fill();
                                        ctx.strokeStyle = '#fff';
                                        ctx.lineWidth = 2;
                                        ctx.stroke();
                                        break;
                                    case 'ball':
                                        ctx.beginPath();
                                        ctx.arc(0, 0, obj.radius || 10, 0, Math.PI * 2);
                                        ctx.fillStyle = '#fff';
                                        ctx.fill();
                                        ctx.strokeStyle = '#000';
                                        ctx.lineWidth = 1;
                                        ctx.stroke();
                                        ctx.beginPath();
                                        ctx.arc(0, 0, (obj.radius || 10) * 0.4, 0, Math.PI * 2);
                                        ctx.fillStyle = '#000';
                                        ctx.fill();
                                        break;
                                    case 'cone':
                                        ctx.beginPath();
                                        ctx.moveTo(0, 0);
                                        ctx.lineTo((obj.width || 20) / 2, -(obj.height || 25));
                                        ctx.lineTo(obj.width || 20, 0);
                                        ctx.closePath();
                                        ctx.fillStyle = obj.fill || '#f97316';
                                        ctx.fill();
                                        break;
                                    case 'goal':
                                        ctx.strokeStyle = obj.stroke || '#fff';
                                        ctx.lineWidth = obj.strokeWidth || 3;
                                        ctx.strokeRect(0, 0, obj.width || 80, obj.height || 30);
                                        break;
                                    case 'circle':
                                        ctx.beginPath();
                                        ctx.arc(0, 0, obj.radius || 30, 0, Math.PI * 2);
                                        if (obj.fill) { ctx.fillStyle = obj.fill; ctx.fill(); }
                                        ctx.strokeStyle = obj.stroke || '#fff';
                                        ctx.lineWidth = obj.strokeWidth || 2;
                                        ctx.stroke();
                                        break;
                                    case 'rectangle':
                                    case 'zone':
                                        if (obj.fill) { ctx.fillStyle = obj.fill; ctx.fillRect(0, 0, obj.width || 60, obj.height || 40); }
                                        ctx.strokeStyle = obj.stroke || '#fff';
                                        ctx.lineWidth = obj.strokeWidth || 2;
                                        ctx.strokeRect(0, 0, obj.width || 60, obj.height || 40);
                                        break;
                                    case 'arrow': {
                                        const arrowPts = obj.points || [0, 0, 50, 50];
                                        const dx = arrowPts[2] - arrowPts[0];
                                        const dy = arrowPts[3] - arrowPts[1];
                                        const angle = Math.atan2(dy, dx);
                                        ctx.strokeStyle = obj.stroke || '#fff';
                                        ctx.fillStyle = obj.stroke || '#fff';
                                        ctx.lineWidth = obj.strokeWidth || 3;
                                        ctx.beginPath();
                                        ctx.moveTo(arrowPts[0], arrowPts[1]);
                                        ctx.lineTo(arrowPts[2], arrowPts[3]);
                                        ctx.stroke();
                                        ctx.save();
                                        ctx.translate(arrowPts[2], arrowPts[3]);
                                        ctx.rotate(angle);
                                        ctx.beginPath();
                                        ctx.moveTo(0, 0);
                                        ctx.lineTo(-10, -5);
                                        ctx.lineTo(-10, 5);
                                        ctx.closePath();
                                        ctx.fill();
                                        ctx.restore();
                                        break;
                                    }
                                    case 'line':
                                    case 'dashed-line': {
                                        ctx.strokeStyle = obj.stroke || '#fff';
                                        ctx.lineWidth = obj.strokeWidth || 3;
                                        if (obj.type === 'dashed-line') ctx.setLineDash([10, 5]);
                                        ctx.beginPath();
                                        const pts = obj.points || [0, 0, 50, 50];
                                        ctx.moveTo(pts[0], pts[1]);
                                        ctx.lineTo(pts[2], pts[3]);
                                        ctx.stroke();
                                        ctx.setLineDash([]);
                                        break;
                                    }
                                    case 'text':
                                        ctx.fillStyle = obj.fill || '#fff';
                                        ctx.font = `bold ${obj.fontSize || 16}px Arial`;
                                        ctx.fillText(obj.text || '', 0, 0);
                                        break;
                                }
                                ctx.restore();
                            });
                        };

                        const interpolate = (from: TrainingStep, to: TrainingStep, progress: number): DrawingObject[] => {
                            const fromMap = new Map(from.objects.map(o => [o.id, o]));
                            const toMap = new Map(to.objects.map(o => [o.id, o]));
                            const allIds = new Set([...fromMap.keys(), ...toMap.keys()]);
                            const eased = progress < 0.5 ? 2 * progress * progress : 1 - Math.pow(-2 * progress + 2, 2) / 2;
                            const result: DrawingObject[] = [];
                            allIds.forEach(id => {
                                const f = fromMap.get(id);
                                const t = toMap.get(id);
                                if (f && t) {
                                    result.push({ ...t, x: f.x + (t.x - f.x) * eased, y: f.y + (t.y - f.y) * eased });
                                } else if (t) {
                                    result.push({ ...t });
                                } else if (f && progress < 1) {
                                    result.push({ ...f });
                                }
                            });
                            return result;
                        };

                        for (let stepIndex = 0; stepIndex < steps.length; stepIndex++) {
                            const currentStep = steps[stepIndex];
                            const nextStep = steps[(stepIndex + 1) % steps.length];
                            for (let h = 0; h < holdFrames; h++) {
                                renderToCanvas(currentStep.objects);
                                const imageData = ctx.getImageData(0, 0, width, height);
                                const palette = quantizeFn(imageData.data, 256);
                                const index = applyPaletteFn(imageData.data, palette);
                                gif.writeFrame(index, width, height, { palette, delay: frameDelay });
                            }
                            if (steps.length > 1) {
                                for (let f = 0; f < framesPerTransition; f++) {
                                    const progress = f / framesPerTransition;
                                    const interpolatedObjects = interpolate(currentStep, nextStep, progress);
                                    renderToCanvas(interpolatedObjects);
                                    const imageData = ctx.getImageData(0, 0, width, height);
                                    const palette = quantizeFn(imageData.data, 256);
                                    const index = applyPaletteFn(imageData.data, palette);
                                    gif.writeFrame(index, width, height, { palette, delay: frameDelay });
                                }
                            }
                        }

                        gif.finish();
                        const bytes = gif.bytes();
                        const gifBlob = new Blob([bytes], { type: 'image/gif' });
                        toast.loading('Uploading preview...', { id: 'save' });
                        const gifUrl = await uploadPlanGif(planId, gifBlob);
                        await updateTrainingPlan(planId, { gifUrl });
                    }
                } catch (gifError) {
                    console.error('GIF generation error:', gifError);
                }
            }

            toast.success('Exercise saved successfully!', { id: 'save' });
            setViewMode('list');
            resetEditor();
        } catch (error) {
            console.error('Error saving plan:', error);
            toast.error('Failed to save exercise', { id: 'save' });
        } finally {
            setIsExporting(false);
        }
    };

    const handleDeletePlan = async (planId: string) => {
        if (!confirm('Are you sure you want to delete this exercise?')) return;
        try {
            await deleteTrainingPlan(planId);
            toast.success('Exercise deleted');
        } catch (error) {
            console.error('Error deleting plan:', error);
            toast.error('Failed to delete exercise');
        }
    };

    const resetEditor = () => {
        setCurrentPlan({
            title: '',
            introduction: '',
            description: '',
            keyCoachingPoints: '',
            tags: [],
            duration: 15,
            minPlayers: 8,
            materials: '',
            backgroundType: 'tall_full',
            backgroundCategory: 'football',
            steps: [],
        });
        setCurrentStepIndex(0);
        setSelectedPlan(null);
        setSelectedObjectId(null);
        setActiveTool('select');
        setRightPanelTab('steps');
    };

    const startCreating = () => {
        resetEditor();
        setCurrentPlan(prev => ({
            ...prev,
            steps: [{ id: generateStepId(), name: 'Step 1', duration: 1500, objects: [] }],
        }));
        setViewMode('create');
        setShowBackgroundPicker(true);
    };

    const startEditing = (plan: TrainingPlan) => {
        setSelectedPlan(plan);
        setCurrentPlan(plan);
        setCurrentStepIndex(0);
        setRightPanelTab('steps');
        setViewMode('edit');
    };

    const startPreview = (plan: TrainingPlan) => {
        setSelectedPlan(plan);
        setCurrentPlan(plan);
        setPreviewStepIndex(0);
        setIsPlaying(false);
        setViewMode('preview');
    };

    const interpolateStepObjects = useCallback((fromStep: TrainingStep, toStep: TrainingStep, progress: number): DrawingObject[] => {
        const fromObjects = new Map(fromStep.objects.map(obj => [obj.id, obj]));
        const toObjects = new Map(toStep.objects.map(obj => [obj.id, obj]));
        const allIds = new Set([...fromObjects.keys(), ...toObjects.keys()]);
        const easeProgress = progress < 0.5
            ? 2 * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 2) / 2;
        const interpolatedObjects: DrawingObject[] = [];
        allIds.forEach(id => {
            const fromObj = fromObjects.get(id);
            const toObj = toObjects.get(id);
            if (fromObj && toObj) {
                interpolatedObjects.push({
                    ...toObj,
                    x: fromObj.x + (toObj.x - fromObj.x) * easeProgress,
                    y: fromObj.y + (toObj.y - fromObj.y) * easeProgress,
                    rotation: (fromObj.rotation || 0) + ((toObj.rotation || 0) - (fromObj.rotation || 0)) * easeProgress,
                    width: fromObj.width && toObj.width ? fromObj.width + (toObj.width - fromObj.width) * easeProgress : toObj.width,
                    height: fromObj.height && toObj.height ? fromObj.height + (toObj.height - fromObj.height) * easeProgress : toObj.height,
                    radius: fromObj.radius && toObj.radius ? fromObj.radius + (toObj.radius - fromObj.radius) * easeProgress : toObj.radius,
                });
            } else if (toObj) {
                interpolatedObjects.push({ ...toObj });
            } else if (fromObj && progress < 1) {
                interpolatedObjects.push({ ...fromObj });
            }
        });
        return interpolatedObjects;
    }, []);

    const renderObjectsToCanvas = useCallback((
        ctx: CanvasRenderingContext2D,
        objects: DrawingObject[],
        bgImage: HTMLImageElement | null,
        width: number,
        height: number
    ) => {
        ctx.clearRect(0, 0, width, height);
        if (bgImage) ctx.drawImage(bgImage, 0, 0, width, height);

        objects.forEach(obj => {
            ctx.save();
            ctx.translate(obj.x, obj.y);
            if (obj.rotation) ctx.rotate((obj.rotation * Math.PI) / 180);

            switch (obj.type) {
                case 'player':
                    ctx.beginPath();
                    ctx.arc(0, 0, obj.radius || 15, 0, Math.PI * 2);
                    ctx.fillStyle = PLAYER_COLORS[obj.playerColor || 'orange'];
                    ctx.fill();
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 2;
                    ctx.stroke();
                    ctx.shadowColor = '#000';
                    ctx.shadowBlur = 3;
                    break;
                case 'ball':
                    ctx.beginPath();
                    ctx.arc(0, 0, obj.radius || 10, 0, Math.PI * 2);
                    ctx.fillStyle = '#fff';
                    ctx.fill();
                    ctx.strokeStyle = '#000';
                    ctx.lineWidth = 1;
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(0, 0, (obj.radius || 10) * 0.4, 0, Math.PI * 2);
                    ctx.fillStyle = '#000';
                    ctx.fill();
                    break;
                case 'cone':
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo((obj.width || 20) / 2, -(obj.height || 25));
                    ctx.lineTo(obj.width || 20, 0);
                    ctx.closePath();
                    ctx.fillStyle = obj.fill || '#f97316';
                    ctx.fill();
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 1;
                    ctx.stroke();
                    break;
                case 'goal':
                    ctx.strokeStyle = obj.stroke || '#fff';
                    ctx.lineWidth = obj.strokeWidth || 3;
                    ctx.strokeRect(0, 0, obj.width || 80, obj.height || 30);
                    break;
                case 'hurdle':
                    ctx.fillStyle = obj.fill || '#f97316';
                    ctx.fillRect(0, 0, obj.width || 50, obj.height || 20);
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(0, 0, obj.width || 50, obj.height || 20);
                    break;
                case 'pole':
                    ctx.fillStyle = obj.fill || '#f97316';
                    ctx.fillRect(0, 0, obj.width || 6, obj.height || 60);
                    break;
                case 'flag':
                    ctx.strokeStyle = '#333';
                    ctx.lineWidth = 3;
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(0, obj.height || 40);
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(obj.width || 20, 8);
                    ctx.lineTo(0, 16);
                    ctx.closePath();
                    ctx.fillStyle = obj.fill || '#ef4444';
                    ctx.fill();
                    break;
                case 'mannequin':
                    ctx.fillStyle = obj.fill || '#3b82f6';
                    ctx.beginPath();
                    ctx.arc(0, -20, 10, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.fillRect(-(obj.width || 30) / 2, -10, obj.width || 30, (obj.height || 50) - 20);
                    break;
                case 'circle':
                    ctx.beginPath();
                    ctx.arc(0, 0, obj.radius || 30, 0, Math.PI * 2);
                    if (obj.fill) { ctx.fillStyle = obj.fill; ctx.fill(); }
                    ctx.strokeStyle = obj.stroke || '#fff';
                    ctx.lineWidth = obj.strokeWidth || 2;
                    ctx.stroke();
                    break;
                case 'rectangle':
                case 'zone':
                    if (obj.fill) { ctx.fillStyle = obj.fill; ctx.fillRect(0, 0, obj.width || 60, obj.height || 40); }
                    ctx.strokeStyle = obj.stroke || '#fff';
                    ctx.lineWidth = obj.strokeWidth || 2;
                    ctx.strokeRect(0, 0, obj.width || 60, obj.height || 40);
                    break;
                case 'line':
                case 'dashed-line': {
                    ctx.strokeStyle = obj.stroke || '#fff';
                    ctx.lineWidth = obj.strokeWidth || 3;
                    if (obj.type === 'dashed-line') ctx.setLineDash([10, 5]);
                    ctx.beginPath();
                    const pts = obj.points || [0, 0, 50, 50];
                    ctx.moveTo(pts[0], pts[1]);
                    ctx.lineTo(pts[2], pts[3]);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    break;
                }
                case 'arrow':
                case 'curved-arrow': {
                    const arrowPts = obj.points || [0, 0, 50, 50];
                    const dx = arrowPts[2] - arrowPts[0];
                    const dy = arrowPts[3] - arrowPts[1];
                    const angle = Math.atan2(dy, dx);
                    ctx.strokeStyle = obj.stroke || '#fff';
                    ctx.fillStyle = obj.stroke || '#fff';
                    ctx.lineWidth = obj.strokeWidth || 3;
                    ctx.beginPath();
                    ctx.moveTo(arrowPts[0], arrowPts[1]);
                    ctx.lineTo(arrowPts[2], arrowPts[3]);
                    ctx.stroke();
                    ctx.save();
                    ctx.translate(arrowPts[2], arrowPts[3]);
                    ctx.rotate(angle);
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.lineTo(-10, -5);
                    ctx.lineTo(-10, 5);
                    ctx.closePath();
                    ctx.fill();
                    ctx.restore();
                    break;
                }
                case 'text':
                    ctx.fillStyle = obj.fill || '#fff';
                    ctx.font = `bold ${obj.fontSize || 16}px Arial`;
                    ctx.fillText(obj.text || '', 0, 0);
                    break;
                case 'ladder':
                    ctx.strokeStyle = obj.stroke || '#eab308';
                    ctx.lineWidth = obj.strokeWidth || 2;
                    ctx.strokeRect(0, 0, obj.width || 40, obj.height || 100);
                    for (let i = 1; i <= 5; i++) {
                        ctx.beginPath();
                        ctx.moveTo(0, i * 16);
                        ctx.lineTo(obj.width || 40, i * 16);
                        ctx.stroke();
                    }
                    break;
            }
            ctx.restore();
        });
    }, []);

    const exportAsGif = async () => {
        if (!currentPlan.steps || currentPlan.steps.length === 0 || !backgroundImage) {
            toast.error('No steps to export');
            return;
        }
        setIsExporting(true);
        setExportProgress(0);
        toast.loading('Generating GIF...', { id: 'export' });

        try {
            // @ts-expect-error gifenc doesn't have type declarations
            const gifenc = await import('gifenc');
            const GIFEncoder = gifenc.GIFEncoder || gifenc.default?.GIFEncoder;
            const quantize = gifenc.quantize || gifenc.default?.quantize;
            const applyPalette = gifenc.applyPalette || gifenc.default?.applyPalette;

            if (!GIFEncoder || !quantize || !applyPalette) throw new Error('Failed to load gifenc library');

            const width = CANVAS_WIDTH;
            const height = CANVAS_HEIGHT;
            const framesPerTransition = 15;
            const holdFrames = 10;
            const frameDelay = 50;
            const gif = GIFEncoder();
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d')!;
            const steps = currentPlan.steps;
            const totalFrames = steps.length * (framesPerTransition + holdFrames);
            let frameCount = 0;

            for (let stepIndex = 0; stepIndex < steps.length; stepIndex++) {
                const currentStep = steps[stepIndex];
                const nextStep = steps[(stepIndex + 1) % steps.length];
                for (let h = 0; h < holdFrames; h++) {
                    renderObjectsToCanvas(ctx, currentStep.objects, backgroundImage, width, height);
                    const imageData = ctx.getImageData(0, 0, width, height);
                    const palette = quantize(imageData.data, 256);
                    const index = applyPalette(imageData.data, palette);
                    gif.writeFrame(index, width, height, { palette, delay: frameDelay });
                    frameCount++;
                    setExportProgress(Math.round((frameCount / totalFrames) * 100));
                }
                if (steps.length > 1) {
                    for (let f = 0; f < framesPerTransition; f++) {
                        const progress = f / framesPerTransition;
                        const interpolatedObjects = interpolateStepObjects(currentStep, nextStep, progress);
                        renderObjectsToCanvas(ctx, interpolatedObjects, backgroundImage, width, height);
                        const imageData = ctx.getImageData(0, 0, width, height);
                        const palette = quantize(imageData.data, 256);
                        const index = applyPalette(imageData.data, palette);
                        gif.writeFrame(index, width, height, { palette, delay: frameDelay });
                        frameCount++;
                        setExportProgress(Math.round((frameCount / totalFrames) * 100));
                    }
                }
            }

            gif.finish();
            const bytes = gif.bytes();
            const blob = new Blob([bytes], { type: 'image/gif' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.download = `${currentPlan.title || 'training-plan'}.gif`;
            link.href = url;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            toast.success('GIF exported!', { id: 'export' });
        } catch (error) {
            console.error('Export error:', error);
            toast.error('Failed to export GIF', { id: 'export' });
        } finally {
            setIsExporting(false);
            setExportProgress(0);
        }
    };

    const handleAddTag = () => {
        if (!tagInput.trim()) return;
        setCurrentPlan(prev => ({ ...prev, tags: [...(prev.tags || []), tagInput.trim()] }));
        setTagInput('');
    };

    const handleRemoveTag = (tag: string) => {
        setCurrentPlan(prev => ({ ...prev, tags: prev.tags?.filter(t => t !== tag) }));
    };

    const renderObject = (obj: DrawingObject, isPreview = false) => {
        const commonProps = {
            id: obj.id,
            key: obj.id,
            x: obj.x,
            y: obj.y,
            rotation: obj.rotation || 0,
            draggable: !isPreview,
            onClick: () => !isPreview && setSelectedObjectId(obj.id),
            onTap: () => !isPreview && setSelectedObjectId(obj.id),
            onDragEnd: (e: KonvaEventObject<DragEvent>) => handleDragEnd(obj.id, e),
            onTransformEnd: (e: KonvaEventObject<Event>) => handleTransformEnd(obj.id, e),
        };

        switch (obj.type) {
            case 'player':
                return (
                    <Circle {...commonProps} radius={obj.radius || 15} fill={PLAYER_COLORS[obj.playerColor || 'orange']}
                        stroke="#fff" strokeWidth={2} shadowColor="#000" shadowBlur={3} shadowOpacity={0.3} />
                );
            case 'ball':
                return (
                    <Group {...commonProps}>
                        <Circle radius={obj.radius || 10} fill="#fff" stroke="#000" strokeWidth={1} />
                        <Circle radius={(obj.radius || 10) * 0.4} fill="#000" />
                    </Group>
                );
            case 'cone':
                return (
                    <Line {...commonProps}
                        points={[0, 0, (obj.width || 20) / 2, -(obj.height || 25), obj.width || 20, 0]}
                        closed fill={obj.fill || '#f97316'} stroke="#fff" strokeWidth={1} />
                );
            case 'goal':
                return <Rect {...commonProps} width={obj.width || 80} height={obj.height || 30}
                    stroke={obj.stroke || '#fff'} strokeWidth={obj.strokeWidth || 3} cornerRadius={2} />;
            case 'ladder':
                return (
                    <Group {...commonProps}>
                        <Rect width={obj.width || 40} height={obj.height || 100}
                            stroke={obj.stroke || '#eab308'} strokeWidth={obj.strokeWidth || 2} />
                        {Array.from({ length: 5 }).map((_, i) => (
                            <Line key={i} points={[0, (i + 1) * 16, obj.width || 40, (i + 1) * 16]}
                                stroke={obj.stroke || '#eab308'} strokeWidth={2} />
                        ))}
                    </Group>
                );
            case 'hurdle':
                return <Rect {...commonProps} width={obj.width || 50} height={obj.height || 20}
                    fill={obj.fill || '#f97316'} stroke="#fff" strokeWidth={1} cornerRadius={2} />;
            case 'pole':
                return <Rect {...commonProps} width={obj.width || 6} height={obj.height || 60}
                    fill={obj.fill || '#f97316'} cornerRadius={3} />;
            case 'flag':
                return (
                    <Group {...commonProps}>
                        <Line points={[0, 0, 0, obj.height || 40]} stroke="#333" strokeWidth={3} />
                        <Line points={[0, 0, obj.width || 20, 8, 0, 16]} closed fill={obj.fill || '#ef4444'} />
                    </Group>
                );
            case 'mannequin':
                return (
                    <Group {...commonProps}>
                        <Circle y={-20} radius={10} fill={obj.fill || '#3b82f6'} />
                        <Rect y={-10} width={obj.width || 30} height={(obj.height || 50) - 20}
                            offsetX={(obj.width || 30) / 2} fill={obj.fill || '#3b82f6'} cornerRadius={5} />
                    </Group>
                );
            case 'circle':
                return <Circle {...commonProps} radius={obj.radius || 30} stroke={obj.stroke || '#fff'}
                    strokeWidth={obj.strokeWidth || 2} fill={obj.fill} />;
            case 'rectangle':
            case 'zone':
                return <Rect {...commonProps} width={obj.width || 60} height={obj.height || 40}
                    stroke={obj.stroke || '#fff'} strokeWidth={obj.strokeWidth || 2} fill={obj.fill}
                    cornerRadius={obj.type === 'zone' ? 4 : 0} />;
            case 'line':
            case 'dashed-line':
                return <Line {...commonProps} points={obj.points || [0, 0, 50, 50]}
                    stroke={obj.stroke || '#fff'} strokeWidth={obj.strokeWidth || 3}
                    dash={obj.type === 'dashed-line' ? [10, 5] : undefined} />;
            case 'arrow':
            case 'curved-arrow':
                return <Arrow {...commonProps} points={obj.points || [0, 0, 50, 50]}
                    stroke={obj.stroke || '#fff'} strokeWidth={obj.strokeWidth || 3}
                    fill={obj.stroke || '#fff'} pointerLength={10} pointerWidth={10} />;
            case 'text':
                return <KonvaText {...commonProps} text={obj.text || ''} fontSize={obj.fontSize || 16}
                    fill={obj.fill || '#fff'} fontFamily="Arial" fontStyle="bold" />;
            default:
                return null;
        }
    };

    // ── Filtered plans ──────────────────────────────────────────────────────────
    const filteredPlans = plans.filter(plan => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return plan.title.toLowerCase().includes(q) ||
            plan.introduction?.toLowerCase().includes(q) ||
            plan.tags?.some(t => t.toLowerCase().includes(q));
    });

    // ═══════════════════════════════════════════════════════════════════════════
    // LIST VIEW
    // ═══════════════════════════════════════════════════════════════════════════
    if (viewMode === 'list') {
        return (
            <div className="space-y-6">
                {/* Hero */}
                <section className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-8 text-white">
                    <div
                        className="absolute inset-0 opacity-[0.06]"
                        style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
                    />
                    <div className="relative flex flex-wrap items-center justify-between gap-4">
                        <div>
                            <p className="text-xs font-semibold uppercase tracking-widest text-[#8aabcf]">Training Library</p>
                            <h1 className="mt-1 text-2xl font-bold">Exercises & Drills</h1>
                            <p className="mt-1 text-sm text-[#7a9ec4]">
                                Design animated training exercises for your team
                            </p>
                        </div>
                        <button
                            onClick={startCreating}
                            className="flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[var(--color-tertiary)] shadow-sm transition-all hover:bg-[#f0f4ff] active:scale-95"
                        >
                            <Plus size={16} />
                            Create Exercise
                        </button>
                    </div>
                </section>

                {/* Search & Count */}
                <div className="flex items-center justify-between gap-4">
                    <div className="relative max-w-sm flex-1">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9cabc8]" />
                        <input
                            type="text"
                            placeholder="Search exercises..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="h-10 w-full rounded-xl border border-[#d3daea] bg-white pl-9 pr-4 text-sm text-[#002244] placeholder-[#9cabc8] outline-none transition-all focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[#00338d22]"
                        />
                    </div>
                    {!loading && (
                        <span className="shrink-0 text-sm text-[#697794]">
                            {filteredPlans.length} {filteredPlans.length === 1 ? 'exercise' : 'exercises'}
                        </span>
                    )}
                </div>

                {/* Content */}
                {loading ? (
                    <div className="flex h-64 items-center justify-center">
                        <Loader2 size={28} className="animate-spin text-[var(--color-primary)]" />
                    </div>
                ) : plans.length === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#ccd5e8] bg-[#f8faff] py-20"
                    >
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eef3ff]">
                            <ImageOff size={28} className="text-[#7b87a8]" />
                        </div>
                        <h3 className="mb-1 text-base font-semibold text-[#002244]">No exercises yet</h3>
                        <p className="mb-6 text-sm text-[#697794]">Create your first training exercise to get started</p>
                        <button
                            onClick={startCreating}
                            className="flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#00286f] active:scale-95"
                        >
                            <Plus size={16} />
                            Create Your First Exercise
                        </button>
                    </motion.div>
                ) : filteredPlans.length === 0 ? (
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#ccd5e8] bg-[#f8faff] py-16">
                        <p className="text-sm text-[#697794]">No exercises match your search</p>
                        <button onClick={() => setSearchQuery('')} className="mt-2 text-sm text-[var(--color-primary)] hover:underline">
                            Clear search
                        </button>
                    </div>
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                        {filteredPlans.map((plan, index) => (
                            <motion.div
                                key={plan.id}
                                initial={{ opacity: 0, y: 16 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: index * 0.04 }}
                                className="group overflow-hidden rounded-2xl border border-[#dde3f0] bg-white shadow-sm transition-all hover:shadow-md hover:border-[#c0ccdf]"
                            >
                                {/* Thumbnail */}
                                <div className="relative aspect-video overflow-hidden bg-[#f3f6fc]">
                                    {plan.gifUrl ? (
                                        <img src={plan.gifUrl} alt={plan.title} className="h-full w-full object-cover" />
                                    ) : plan.thumbnail ? (
                                        <img src={plan.thumbnail} alt={plan.title} className="h-full w-full object-cover" />
                                    ) : (
                                        <img
                                            src={getBackgroundUrl(plan.backgroundCategory, plan.backgroundType, true)}
                                            alt="Field"
                                            className="h-full w-full object-cover opacity-60"
                                        />
                                    )}

                                    {/* Steps badge */}
                                    <div className="absolute right-2 top-2 rounded-lg bg-black/60 px-2 py-0.5 text-xs font-medium text-white backdrop-blur-sm">
                                        {plan.steps?.length || 0} steps
                                    </div>

                                    {/* Hover actions overlay */}
                                    <div className="absolute inset-0 flex items-center justify-center gap-2 bg-[#002244]/75 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                                        <button
                                            onClick={() => startPreview(plan)}
                                            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/90 text-[#002244] shadow transition-all hover:bg-white hover:scale-105"
                                            title="Preview"
                                        >
                                            <Play size={16} className="translate-x-0.5" />
                                        </button>
                                        <button
                                            onClick={() => startEditing(plan)}
                                            className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/90 text-[#002244] shadow transition-all hover:bg-white hover:scale-105"
                                            title="Edit"
                                        >
                                            <Pencil size={15} />
                                        </button>
                                        <button
                                            onClick={() => plan.id && handleDeletePlan(plan.id)}
                                            className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#da1a2e]/90 text-white shadow transition-all hover:bg-[#da1a2e] hover:scale-105"
                                            title="Delete"
                                        >
                                            <Trash2 size={15} />
                                        </button>
                                    </div>
                                </div>

                                {/* Card body */}
                                <div className="p-4">
                                    <h3 className="mb-1 font-semibold text-[#002244] leading-snug">{plan.title}</h3>
                                    {plan.introduction && (
                                        <p className="mb-3 line-clamp-2 text-xs text-[#697794]">{plan.introduction}</p>
                                    )}

                                    {/* Meta row */}
                                    <div className="flex flex-wrap items-center gap-3 text-xs text-[#7b87a8]">
                                        {plan.duration && (
                                            <span className="flex items-center gap-1">
                                                <Clock size={12} />
                                                {plan.duration} min
                                            </span>
                                        )}
                                        {plan.minPlayers && (
                                            <span className="flex items-center gap-1">
                                                <Users size={12} />
                                                {plan.minPlayers}+
                                            </span>
                                        )}
                                    </div>

                                    {/* Tags */}
                                    {plan.tags && plan.tags.length > 0 && (
                                        <div className="mt-3 flex flex-wrap gap-1">
                                            {plan.tags.slice(0, 3).map(tag => (
                                                <span key={tag} className="rounded-full bg-[#eef3ff] px-2 py-0.5 text-xs font-medium text-[var(--color-primary)]">
                                                    {tag}
                                                </span>
                                            ))}
                                            {plan.tags.length > 3 && (
                                                <span className="rounded-full bg-[#f3f6fc] px-2 py-0.5 text-xs text-[#9cabc8]">
                                                    +{plan.tags.length - 3}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                )}
            </div>
        );
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // EDITOR / PREVIEW VIEW
    // ═══════════════════════════════════════════════════════════════════════════
    const currentStep = getCurrentStep();

    return (
        <div className="flex h-[calc(100vh-4rem)] flex-col overflow-hidden rounded-2xl border border-[#dde3f0] bg-white shadow-sm">

            {/* ── Top Bar ─────────────────────────────────────────────────────── */}
            <div className="flex shrink-0 items-center justify-between border-b border-[#dde3f0] bg-white px-4 py-2.5">
                {/* Left: back + breadcrumb */}
                <div className="flex items-center gap-3">
                    <button
                        onClick={() => { setViewMode('list'); resetEditor(); }}
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#dde3f0] bg-[#f3f6fc] text-[#415073] transition-colors hover:bg-[#edf1f8]"
                    >
                        <ArrowLeft size={16} />
                    </button>
                    <div className="flex items-center gap-1.5 text-sm">
                        <span className="text-[#9cabc8]">Training Library</span>
                        <span className="text-[#c8d3e6]">/</span>
                        <span className="font-medium text-[#002244]">
                            {viewMode === 'preview' ? 'Preview' : viewMode === 'create' ? 'New Exercise' : `Edit: ${currentPlan.title || 'Untitled'}`}
                        </span>
                    </div>
                </div>

                {/* Right: action buttons */}
                <div className="flex items-center gap-2">
                    {viewMode === 'preview' ? (
                        <>
                            <button
                                onClick={() => setViewMode('edit')}
                                className="flex items-center gap-1.5 rounded-xl border border-[#dde3f0] bg-[#f3f6fc] px-3.5 py-2 text-sm font-medium text-[#415073] transition-colors hover:bg-[#edf1f8]"
                            >
                                <Pencil size={14} />
                                Edit
                            </button>
                            <button
                                onClick={exportAsGif}
                                disabled={isExporting}
                                className={cn(
                                    "flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-semibold text-white transition-all",
                                    isExporting
                                        ? "bg-emerald-600/80 cursor-not-allowed"
                                        : "bg-emerald-600 hover:bg-emerald-700 active:scale-95"
                                )}
                            >
                                {isExporting ? (
                                    <><Loader2 size={14} className="animate-spin" /> {exportProgress}%</>
                                ) : (
                                    <><Download size={14} /> Export GIF</>
                                )}
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                onClick={() => startPreview(currentPlan as TrainingPlan)}
                                className="flex items-center gap-1.5 rounded-xl border border-[#dde3f0] bg-[#f3f6fc] px-3.5 py-2 text-sm font-medium text-[#415073] transition-colors hover:bg-[#edf1f8]"
                            >
                                <Eye size={14} />
                                Preview
                            </button>
                            <button
                                onClick={handleSavePlan}
                                disabled={isExporting}
                                className={cn(
                                    "flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold text-white transition-all",
                                    isExporting
                                        ? "bg-[var(--color-primary)]/70 cursor-not-allowed"
                                        : "bg-[var(--color-primary)] hover:bg-[#00286f] active:scale-95"
                                )}
                            >
                                {isExporting ? (
                                    <><Loader2 size={14} className="animate-spin" /> Saving...</>
                                ) : (
                                    <><Save size={14} /> Save</>
                                )}
                            </button>
                        </>
                    )}
                </div>
            </div>

            {/* ── Body ────────────────────────────────────────────────────────── */}
            <div className="flex flex-1 overflow-hidden">

                {/* ── Left Toolbar (edit mode only) ──────────────────────────── */}
                {viewMode !== 'preview' && (
                    <div className="flex w-48 shrink-0 flex-col overflow-y-auto border-r border-[#dde3f0] bg-[#fafcff]">

                        {/* Select tool */}
                        <div className="p-2.5 border-b border-[#edf1f8]">
                            <button
                                onClick={() => setActiveTool('select')}
                                className={cn(
                                    "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-all",
                                    activeTool === 'select'
                                        ? "bg-[var(--color-primary)] text-white shadow-sm"
                                        : "text-[#415073] hover:bg-[#edf1f8]"
                                )}
                            >
                                <MousePointer2 size={15} />
                                Select / Move
                            </button>
                        </div>

                        {/* Drawing */}
                        <ToolSection label="Drawing">
                            <ToolBtn tool="line" active={activeTool === 'line'} onClick={() => setActiveTool('line')} title="Line">
                                {ToolIcons.line}
                            </ToolBtn>
                            <ToolBtn tool="arrow" active={activeTool === 'arrow'} onClick={() => setActiveTool('arrow')} title="Arrow">
                                {ToolIcons.arrow}
                            </ToolBtn>
                            <ToolBtn tool="curved-arrow" active={activeTool === 'curved-arrow'} onClick={() => setActiveTool('curved-arrow')} title="Curved Arrow">
                                {ToolIcons.curvedArrow}
                            </ToolBtn>
                            <ToolBtn tool="dashed-line" active={activeTool === 'dashed-line'} onClick={() => setActiveTool('dashed-line')} title="Dashed Line">
                                {ToolIcons.dashedLine}
                            </ToolBtn>
                            <ToolBtn tool="text" active={activeTool === 'text'} onClick={() => setActiveTool('text')} title="Text">
                                {ToolIcons.text}
                            </ToolBtn>
                        </ToolSection>

                        {/* Shapes */}
                        <ToolSection label="Shapes">
                            <ToolBtn tool="circle" active={activeTool === 'circle'} onClick={() => setActiveTool('circle')} title="Circle">
                                {ToolIcons.circle}
                            </ToolBtn>
                            <ToolBtn tool="rectangle" active={activeTool === 'rectangle'} onClick={() => setActiveTool('rectangle')} title="Rectangle">
                                {ToolIcons.rectangle}
                            </ToolBtn>
                            <ToolBtn tool="zone" active={activeTool === 'zone'} onClick={() => setActiveTool('zone')} title="Zone">
                                {ToolIcons.zone}
                            </ToolBtn>
                        </ToolSection>

                        {/* Equipment */}
                        <ToolSection label="Equipment">
                            <ToolBtn tool="ball" active={activeTool === 'ball'} onClick={() => setActiveTool('ball')} title="Ball">
                                {ToolIcons.ball}
                            </ToolBtn>
                            <ToolBtn tool="cone" active={activeTool === 'cone'} onClick={() => setActiveTool('cone')} title="Cone">
                                {ToolIcons.cone}
                            </ToolBtn>
                            <ToolBtn tool="goal" active={activeTool === 'goal'} onClick={() => setActiveTool('goal')} title="Goal">
                                {ToolIcons.goal}
                            </ToolBtn>
                            <ToolBtn tool="ladder" active={activeTool === 'ladder'} onClick={() => setActiveTool('ladder')} title="Ladder">
                                {ToolIcons.ladder}
                            </ToolBtn>
                            <ToolBtn tool="hurdle" active={activeTool === 'hurdle'} onClick={() => setActiveTool('hurdle')} title="Hurdle">
                                {ToolIcons.hurdle}
                            </ToolBtn>
                            <ToolBtn tool="pole" active={activeTool === 'pole'} onClick={() => setActiveTool('pole')} title="Pole">
                                {ToolIcons.pole}
                            </ToolBtn>
                            <ToolBtn tool="flag" active={activeTool === 'flag'} onClick={() => setActiveTool('flag')} title="Flag">
                                {ToolIcons.flag}
                            </ToolBtn>
                            <ToolBtn tool="mannequin" active={activeTool === 'mannequin'} onClick={() => setActiveTool('mannequin')} title="Mannequin">
                                {ToolIcons.mannequin}
                            </ToolBtn>
                        </ToolSection>

                        {/* Players */}
                        <ToolSection label="Players">
                            <div className="col-span-4 grid grid-cols-4 gap-1.5">
                                {Object.entries(PLAYER_COLORS).map(([color, hex]) => (
                                    <button
                                        key={color}
                                        onClick={() => { setActivePlayerColor(color as keyof typeof PLAYER_COLORS); setActiveTool('player'); }}
                                        title={color}
                                        className={cn(
                                            "h-8 w-full rounded-lg border-2 transition-all hover:scale-110",
                                            activeTool === 'player' && activePlayerColor === color
                                                ? "border-[#002244] scale-110 shadow-sm"
                                                : "border-transparent"
                                        )}
                                        style={{ backgroundColor: hex }}
                                    />
                                ))}
                            </div>
                        </ToolSection>

                        {/* Bottom actions */}
                        <div className="mt-auto border-t border-[#edf1f8] p-2.5 space-y-1.5">
                            {selectedObjectId && (
                                <button
                                    onClick={deleteSelectedObject}
                                    className="flex w-full items-center gap-2 rounded-xl bg-[#fff1f3] px-3 py-2 text-sm font-medium text-[#962230] transition-colors hover:bg-[#fde8ea]"
                                >
                                    <Trash2 size={14} />
                                    Delete Selected
                                </button>
                            )}
                            <button
                                onClick={() => setShowBackgroundPicker(true)}
                                className="flex w-full items-center gap-2 rounded-xl border border-[#dde3f0] bg-white px-3 py-2 text-sm font-medium text-[#415073] transition-colors hover:bg-[#f3f6fc]"
                            >
                                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <rect x="3" y="3" width="18" height="18" rx="3" />
                                    <path d="M3 9h18M9 21V9" />
                                </svg>
                                Change Field
                            </button>
                        </div>
                    </div>
                )}

                {/* ── Canvas Area ──────────────────────────────────────────────── */}
                <div className="flex flex-1 flex-col items-center justify-start overflow-auto bg-[#edf1f8] p-6">
                    <div className="relative overflow-hidden rounded-2xl border border-[#d0d8eb] shadow-xl" style={{ width: CANVAS_WIDTH }}>
                        <Stage
                            ref={stageRef}
                            width={CANVAS_WIDTH}
                            height={CANVAS_HEIGHT}
                            onClick={handleStageClick}
                            onMouseDown={handleMouseDown}
                            onMouseUp={handleMouseUp}
                            style={{
                                cursor: viewMode === 'preview' ? 'default' : activeTool === 'select' ? 'default' : 'crosshair',
                                display: 'block',
                            }}
                        >
                            <Layer>
                                {backgroundImage && (
                                    <KonvaImage image={backgroundImage} width={CANVAS_WIDTH} height={CANVAS_HEIGHT} listening={false} />
                                )}
                                {viewMode === 'preview'
                                    ? animatedObjects.map(obj => renderObject(obj, true))
                                    : currentStep?.objects.map(obj => renderObject(obj, false))
                                }
                                {viewMode !== 'preview' && <Transformer ref={transformerRef} />}
                            </Layer>
                        </Stage>

                        {/* Text input overlay */}
                        {showTextInput && (
                            <div className="absolute z-20" style={{ left: textInputPos.x, top: textInputPos.y }}>
                                <input
                                    type="text"
                                    autoFocus
                                    value={textInput}
                                    onChange={(e) => setTextInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter') handleTextSubmit();
                                        if (e.key === 'Escape') setShowTextInput(false);
                                    }}
                                    onBlur={handleTextSubmit}
                                    className="rounded-lg border border-[#dde3f0] bg-white/90 px-2 py-1 text-sm text-[#002244] shadow outline-none backdrop-blur-sm focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[#00338d22]"
                                    placeholder="Enter text..."
                                />
                            </div>
                        )}

                        {/* Active tool hint */}
                        {viewMode !== 'preview' && activeTool !== 'select' && (
                            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-xs text-white/90 backdrop-blur-sm pointer-events-none">
                                {['line', 'arrow', 'curved-arrow', 'dashed-line'].includes(activeTool)
                                    ? 'Click and drag to draw'
                                    : activeTool === 'text'
                                        ? 'Click to place text'
                                        : 'Click to place'}
                            </div>
                        )}
                    </div>

                    {/* ── Preview Controls ─────────────────────────────────────── */}
                    {viewMode === 'preview' && currentPlan.steps && currentPlan.steps.length > 1 && (
                        <div className="mt-5 flex flex-col items-center gap-3">
                            {/* Step indicator */}
                            <div className="flex items-center gap-1.5">
                                {currentPlan.steps.map((_, index) => (
                                    <button
                                        key={index}
                                        onClick={() => !isAnimating && goToStepAnimated(index)}
                                        disabled={isAnimating}
                                        className={cn(
                                            "rounded-full transition-all duration-300",
                                            index === previewStepIndex
                                                ? "h-2.5 w-6 bg-[var(--color-primary)]"
                                                : "h-2.5 w-2.5 bg-[#d0d8eb] hover:bg-[#aab5cc]",
                                            isAnimating && "cursor-not-allowed"
                                        )}
                                    />
                                ))}
                            </div>

                            {/* Controls row */}
                            <div className="flex items-center gap-3">
                                <button
                                    onClick={() => {
                                        if (isAnimating) return;
                                        const prev = (previewStepIndex - 1 + (currentPlan.steps?.length || 1)) % (currentPlan.steps?.length || 1);
                                        goToStepAnimated(prev);
                                    }}
                                    disabled={isAnimating}
                                    className={cn(
                                        "flex h-9 w-9 items-center justify-center rounded-xl border transition-all",
                                        isAnimating
                                            ? "border-[#edf1f8] bg-[#f8faff] text-[#c8d3e6] cursor-not-allowed"
                                            : "border-[#dde3f0] bg-white text-[#415073] hover:bg-[#f3f6fc]"
                                    )}
                                >
                                    <ChevronLeft size={16} />
                                </button>

                                <button
                                    onClick={() => setIsPlaying(!isPlaying)}
                                    className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-primary)] text-white shadow-sm transition-all hover:bg-[#00286f] active:scale-95"
                                >
                                    {isPlaying ? <Pause size={16} /> : <Play size={16} className="translate-x-0.5" />}
                                </button>

                                <button
                                    onClick={() => {
                                        if (isAnimating) return;
                                        const next = (previewStepIndex + 1) % (currentPlan.steps?.length || 1);
                                        goToStepAnimated(next);
                                    }}
                                    disabled={isAnimating}
                                    className={cn(
                                        "flex h-9 w-9 items-center justify-center rounded-xl border transition-all",
                                        isAnimating
                                            ? "border-[#edf1f8] bg-[#f8faff] text-[#c8d3e6] cursor-not-allowed"
                                            : "border-[#dde3f0] bg-white text-[#415073] hover:bg-[#f3f6fc]"
                                    )}
                                >
                                    <ChevronRight size={16} />
                                </button>
                            </div>

                            {/* Speed + step label */}
                            <div className="flex items-center gap-4">
                                <span className="text-xs text-[#697794]">
                                    Step {previewStepIndex + 1} / {currentPlan.steps.length}
                                    {isAnimating && (
                                        <span className="ml-2 inline-flex items-center gap-1 text-[var(--color-primary)]">
                                            <Loader2 size={10} className="animate-spin" /> animating
                                        </span>
                                    )}
                                </span>
                                <div className="flex items-center gap-1">
                                    {[500, 1000, 1500, 2000].map(speed => (
                                        <button
                                            key={speed}
                                            onClick={() => setAnimationSpeed(speed)}
                                            className={cn(
                                                "rounded-lg px-2 py-1 text-xs font-medium transition-colors",
                                                animationSpeed === speed
                                                    ? "bg-[var(--color-primary)] text-white"
                                                    : "bg-[#edf1f8] text-[#697794] hover:bg-[#dde3f0]"
                                            )}
                                        >
                                            {speed === 500 ? 'Fast' : speed === 1000 ? 'Normal' : speed === 1500 ? 'Slow' : 'V. Slow'}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* ── Right Sidebar ────────────────────────────────────────────── */}
                <div className="flex w-72 shrink-0 flex-col border-l border-[#dde3f0] bg-white">

                    {viewMode !== 'preview' ? (
                        <>
                            {/* Tab bar */}
                            <div className="flex shrink-0 border-b border-[#dde3f0]">
                                <button
                                    onClick={() => setRightPanelTab('steps')}
                                    className={cn(
                                        "flex flex-1 items-center justify-center gap-1.5 py-3 text-sm font-medium transition-colors border-b-2",
                                        rightPanelTab === 'steps'
                                            ? "border-[var(--color-primary)] text-[var(--color-primary)]"
                                            : "border-transparent text-[#697794] hover:text-[#415073]"
                                    )}
                                >
                                    <ListOrdered size={14} />
                                    Steps
                                </button>
                                <button
                                    onClick={() => setRightPanelTab('details')}
                                    className={cn(
                                        "flex flex-1 items-center justify-center gap-1.5 py-3 text-sm font-medium transition-colors border-b-2",
                                        rightPanelTab === 'details'
                                            ? "border-[var(--color-primary)] text-[var(--color-primary)]"
                                            : "border-transparent text-[#697794] hover:text-[#415073]"
                                    )}
                                >
                                    <AlignLeft size={14} />
                                    Details
                                </button>
                            </div>

                            {/* Tab content */}
                            <div className="flex-1 overflow-y-auto">
                                {rightPanelTab === 'steps' ? (
                                    /* Steps Panel */
                                    <div className="p-3">
                                        <div className="space-y-1.5">
                                            {currentPlan.steps?.map((step, index) => (
                                                <div
                                                    key={step.id}
                                                    onClick={() => setCurrentStepIndex(index)}
                                                    className={cn(
                                                        "group flex cursor-pointer items-center gap-2.5 rounded-xl border p-2.5 transition-all",
                                                        index === currentStepIndex
                                                            ? "border-[var(--color-primary)] bg-[#eef3ff]"
                                                            : "border-[#edf1f8] bg-[#fafcff] hover:border-[#dde3f0] hover:bg-white"
                                                    )}
                                                >
                                                    <span className={cn(
                                                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-xs font-bold",
                                                        index === currentStepIndex
                                                            ? "bg-[var(--color-primary)] text-white"
                                                            : "bg-[#edf1f8] text-[#415073]"
                                                    )}>
                                                        {index + 1}
                                                    </span>
                                                    <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-[#edf1f8]">
                                                        {step.thumbnail ? (
                                                            <img src={step.thumbnail} alt="" className="h-full w-full object-cover" />
                                                        ) : (
                                                            <div className="flex h-full w-full items-center justify-center text-[10px] font-medium text-[#9cabc8]">
                                                                {step.objects.length}obj
                                                            </div>
                                                        )}
                                                    </div>
                                                    <span className="flex-1 truncate text-sm font-medium text-[#002244]">{step.name}</span>
                                                    {(currentPlan.steps?.length || 0) > 1 && (
                                                        <button
                                                            onClick={(e) => { e.stopPropagation(); deleteStep(index); }}
                                                            className="hidden h-6 w-6 items-center justify-center rounded-lg text-[#9cabc8] transition-colors hover:bg-[#fff1f3] hover:text-[#da1a2e] group-hover:flex"
                                                        >
                                                            <X size={13} />
                                                        </button>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                        <button
                                            onClick={addStep}
                                            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#c8d3e6] py-2.5 text-sm font-medium text-[#7b87a8] transition-colors hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
                                        >
                                            <Plus size={14} />
                                            Add step
                                        </button>
                                    </div>
                                ) : (
                                    /* Details Panel */
                                    <div className="space-y-4 p-4">
                                        <FormField label="Title *">
                                            <input
                                                type="text"
                                                value={currentPlan.title || ''}
                                                onChange={(e) => setCurrentPlan(prev => ({ ...prev, title: e.target.value }))}
                                                className={inputCls}
                                                placeholder="e.g. 4v4 Attacking Waves"
                                            />
                                        </FormField>

                                        <FormField label="Introduction">
                                            <input
                                                type="text"
                                                value={currentPlan.introduction || ''}
                                                onChange={(e) => setCurrentPlan(prev => ({ ...prev, introduction: e.target.value }))}
                                                className={inputCls}
                                                placeholder="A short one-liner"
                                            />
                                        </FormField>

                                        <FormField label="Description">
                                            <textarea
                                                value={currentPlan.description || ''}
                                                onChange={(e) => setCurrentPlan(prev => ({ ...prev, description: e.target.value }))}
                                                className={cn(inputCls, "resize-none")}
                                                placeholder="Describe the exercise..."
                                                rows={3}
                                            />
                                        </FormField>

                                        <FormField label="Key Coaching Points">
                                            <input
                                                type="text"
                                                value={currentPlan.keyCoachingPoints || ''}
                                                onChange={(e) => setCurrentPlan(prev => ({ ...prev, keyCoachingPoints: e.target.value }))}
                                                className={inputCls}
                                                placeholder="Key points for coaches"
                                            />
                                        </FormField>

                                        {/* Tags */}
                                        <FormField label="Tags">
                                            <div className="flex gap-2">
                                                <input
                                                    type="text"
                                                    value={tagInput}
                                                    onChange={(e) => setTagInput(e.target.value)}
                                                    onKeyDown={(e) => e.key === 'Enter' && handleAddTag()}
                                                    className={cn(inputCls, "flex-1")}
                                                    placeholder="Add tag..."
                                                />
                                                <button
                                                    onClick={handleAddTag}
                                                    className="rounded-xl border border-[#dde3f0] bg-[#f3f6fc] px-3 text-sm font-medium text-[#415073] transition-colors hover:bg-[#edf1f8]"
                                                >
                                                    Add
                                                </button>
                                            </div>
                                            {currentPlan.tags && currentPlan.tags.length > 0 && (
                                                <div className="mt-2 flex flex-wrap gap-1">
                                                    {currentPlan.tags.map(tag => (
                                                        <span key={tag} className="flex items-center gap-1 rounded-full bg-[#eef3ff] px-2.5 py-1 text-xs font-medium text-[var(--color-primary)]">
                                                            {tag}
                                                            <button onClick={() => handleRemoveTag(tag)} className="text-[#7b87a8] hover:text-[#da1a2e]">
                                                                <X size={11} />
                                                            </button>
                                                        </span>
                                                    ))}
                                                </div>
                                            )}
                                        </FormField>

                                        <div className="grid grid-cols-2 gap-3">
                                            <FormField label="Duration (min)">
                                                <input
                                                    type="number"
                                                    value={currentPlan.duration || ''}
                                                    onChange={(e) => setCurrentPlan(prev => ({ ...prev, duration: parseInt(e.target.value) || 0 }))}
                                                    className={inputCls}
                                                    placeholder="15"
                                                />
                                            </FormField>
                                            <FormField label="Min Players">
                                                <input
                                                    type="number"
                                                    value={currentPlan.minPlayers || ''}
                                                    onChange={(e) => setCurrentPlan(prev => ({ ...prev, minPlayers: parseInt(e.target.value) || 0 }))}
                                                    className={inputCls}
                                                    placeholder="8"
                                                />
                                            </FormField>
                                        </div>

                                        <FormField label="Materials">
                                            <input
                                                type="text"
                                                value={currentPlan.materials || ''}
                                                onChange={(e) => setCurrentPlan(prev => ({ ...prev, materials: e.target.value }))}
                                                className={inputCls}
                                                placeholder="e.g. 3 balls, 24 cones"
                                            />
                                        </FormField>
                                    </div>
                                )}
                            </div>
                        </>
                    ) : (
                        /* Preview Info Panel */
                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            <div>
                                <h2 className="text-base font-semibold text-[#002244]">{currentPlan.title}</h2>
                                {currentPlan.introduction && (
                                    <p className="mt-1 text-sm text-[#697794]">{currentPlan.introduction}</p>
                                )}
                            </div>

                            {currentPlan.description && (
                                <div className="rounded-xl border border-[#edf1f8] bg-[#f8faff] p-3">
                                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#9cabc8]">Description</p>
                                    <p className="text-sm text-[#415073]">{currentPlan.description}</p>
                                </div>
                            )}

                            {currentPlan.keyCoachingPoints && (
                                <div className="rounded-xl border border-[#edf1f8] bg-[#f8faff] p-3">
                                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#9cabc8]">Coaching Points</p>
                                    <p className="text-sm text-[#415073]">{currentPlan.keyCoachingPoints}</p>
                                </div>
                            )}

                            <div className="grid grid-cols-2 gap-2">
                                {currentPlan.duration ? (
                                    <div className="rounded-xl border border-[#edf1f8] bg-[#f8faff] p-3">
                                        <p className="text-xs text-[#9cabc8]">Duration</p>
                                        <p className="mt-0.5 text-sm font-semibold text-[#002244]">{currentPlan.duration} min</p>
                                    </div>
                                ) : null}
                                {currentPlan.minPlayers ? (
                                    <div className="rounded-xl border border-[#edf1f8] bg-[#f8faff] p-3">
                                        <p className="text-xs text-[#9cabc8]">Players</p>
                                        <p className="mt-0.5 text-sm font-semibold text-[#002244]">{currentPlan.minPlayers}+</p>
                                    </div>
                                ) : null}
                            </div>

                            {currentPlan.materials && (
                                <div className="rounded-xl border border-[#edf1f8] bg-[#f8faff] p-3">
                                    <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-[#9cabc8]">Materials</p>
                                    <p className="text-sm text-[#415073]">{currentPlan.materials}</p>
                                </div>
                            )}

                            {currentPlan.tags && currentPlan.tags.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                    {currentPlan.tags.map(tag => (
                                        <span key={tag} className="rounded-full bg-[#eef3ff] px-2.5 py-1 text-xs font-medium text-[var(--color-primary)]">
                                            {tag}
                                        </span>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* ── Background Picker Modal ──────────────────────────────────────── */}
            <AnimatePresence>
                {showBackgroundPicker && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0a0a66] p-4"
                        onClick={() => setShowBackgroundPicker(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.96, opacity: 0, y: 8 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.96, opacity: 0, y: 8 }}
                            transition={{ duration: 0.18 }}
                            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-black/5"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="mb-5 flex items-center justify-between">
                                <h3 className="text-lg font-semibold text-[#002244]">Select Field Background</h3>
                                <button
                                    onClick={() => setShowBackgroundPicker(false)}
                                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#dde3f0] text-[#697794] transition-colors hover:bg-[#f3f6fc]"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            {/* Football (Color) */}
                            <div className="mb-6">
                                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#697794]">Football — Colour</p>
                                <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5 md:grid-cols-7">
                                    {FOOTBALL_BACKGROUNDS.football.map(bg => (
                                        <button
                                            key={bg.id}
                                            onClick={() => {
                                                setCurrentPlan(prev => ({ ...prev, backgroundCategory: 'football', backgroundType: bg.id }));
                                                setShowBackgroundPicker(false);
                                            }}
                                            className={cn(
                                                "overflow-hidden rounded-xl border-2 transition-all hover:scale-105",
                                                currentPlan.backgroundCategory === 'football' && currentPlan.backgroundType === bg.id
                                                    ? "border-[var(--color-primary)] ring-2 ring-[#00338d33]"
                                                    : "border-transparent hover:border-[#c0ccdf]"
                                            )}
                                        >
                                            <img src={getBackgroundUrl('football', bg.id, true)} alt={bg.name} className="aspect-square w-full object-cover" />
                                            <span className="block truncate px-1 pb-1 pt-0.5 text-center text-[10px] text-[#697794]">{bg.name}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Football B&W */}
                            <div>
                                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#697794]">Football — Black & White</p>
                                <div className="grid grid-cols-4 gap-2.5 sm:grid-cols-5 md:grid-cols-7">
                                    {FOOTBALL_BACKGROUNDS['football-bw'].map(bg => (
                                        <button
                                            key={bg.id}
                                            onClick={() => {
                                                setCurrentPlan(prev => ({ ...prev, backgroundCategory: 'football-bw', backgroundType: bg.id }));
                                                setShowBackgroundPicker(false);
                                            }}
                                            className={cn(
                                                "overflow-hidden rounded-xl border-2 transition-all hover:scale-105",
                                                currentPlan.backgroundCategory === 'football-bw' && currentPlan.backgroundType === bg.id
                                                    ? "border-[var(--color-primary)] ring-2 ring-[#00338d33]"
                                                    : "border-transparent hover:border-[#c0ccdf]"
                                            )}
                                        >
                                            <img src={getBackgroundUrl('football-bw', bg.id, true)} alt={bg.name} className="aspect-square w-full object-cover" />
                                            <span className="block truncate px-1 pb-1 pt-0.5 text-center text-[10px] text-[#697794]">{bg.name}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}

// ── Helper components ──────────────────────────────────────────────────────────

const inputCls = "w-full rounded-xl border border-[#d3daea] bg-white px-3 py-2 text-sm text-[#002244] placeholder-[#9cabc8] outline-none transition-all focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[#00338d22]";

function FormField({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div>
            <label className="mb-1 block text-xs font-medium text-[#697794]">{label}</label>
            {children}
        </div>
    );
}

function ToolSection({ label, children }: { label: string; children: React.ReactNode }) {
    return (
        <div className="border-b border-[#edf1f8] p-2.5">
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.1em] text-[#9cabc8]">{label}</p>
            <div className="grid grid-cols-4 gap-1">
                {children}
            </div>
        </div>
    );
}

function ToolBtn({ active, onClick, title, children }: {
    tool: string;
    active: boolean;
    onClick: () => void;
    title: string;
    children: React.ReactNode;
}) {
    return (
        <button
            onClick={onClick}
            title={title}
            className={cn(
                "flex h-9 w-full items-center justify-center rounded-xl border text-xs transition-all",
                active
                    ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white shadow-sm"
                    : "border-[#edf1f8] bg-white text-[#415073] hover:border-[#dde3f0] hover:bg-[#f3f6fc]"
            )}
        >
            {children}
        </button>
    );
}

// ── Tool icons ─────────────────────────────────────────────────────────────────
const ToolIcons = {
    circle: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="8" />
        </svg>
    ),
    rectangle: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="4" y="6" width="16" height="12" rx="1" />
        </svg>
    ),
    zone: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="4" y="6" width="16" height="12" rx="2" strokeDasharray="4 2" />
        </svg>
    ),
    line: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <line x1="5" y1="19" x2="19" y2="5" />
        </svg>
    ),
    arrow: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="5" y1="19" x2="19" y2="5" />
            <polyline points="10,5 19,5 19,14" />
        </svg>
    ),
    curvedArrow: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 10a7 7 0 0 1 7-7h8" />
            <polyline points="14,1 18,5 14,9" />
        </svg>
    ),
    dashedLine: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeDasharray="4 3">
            <line x1="5" y1="19" x2="19" y2="5" />
        </svg>
    ),
    text: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="4,7 4,4 20,4 20,7" />
            <line x1="12" y1="4" x2="12" y2="20" />
            <line x1="8" y1="20" x2="16" y2="20" />
        </svg>
    ),
    ball: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="12" cy="12" r="9" />
            <circle cx="12" cy="12" r="3" fill="currentColor" />
        </svg>
    ),
    cone: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 4L5 20h14L12 4z" />
        </svg>
    ),
    goal: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="3" y="7" width="18" height="10" />
            <line x1="3" y1="11" x2="21" y2="11" />
            <line x1="9" y1="7" x2="9" y2="17" />
            <line x1="15" y1="7" x2="15" y2="17" />
        </svg>
    ),
    ladder: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="6" y1="4" x2="6" y2="20" />
            <line x1="18" y1="4" x2="18" y2="20" />
            <line x1="6" y1="8" x2="18" y2="8" />
            <line x1="6" y1="13" x2="18" y2="13" />
            <line x1="6" y1="18" x2="18" y2="18" />
        </svg>
    ),
    hurdle: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="4" y="10" width="16" height="4" rx="1" fill="currentColor" />
            <line x1="6" y1="14" x2="6" y2="20" />
            <line x1="18" y1="14" x2="18" y2="20" />
        </svg>
    ),
    pole: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <rect x="10" y="3" width="4" height="18" rx="2" />
        </svg>
    ),
    flag: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="6" y1="4" x2="6" y2="20" />
            <path d="M6 4h12l-3 4 3 4H6" fill="currentColor" />
        </svg>
    ),
    mannequin: (
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="5" r="3" />
            <path d="M8 10h8l-1 10h-2v-4h-2v4H9l-1-10z" />
        </svg>
    ),
};

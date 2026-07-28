import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  type Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

const VIDEO_ANALYSES_COLLECTION = "video_analyses";

const sanitizeForFirestore = <T>(value: T): T => {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeForFirestore(item)) as T;
  }
  if (value && typeof value === "object") {
    const output: Record<string, unknown> = {};
    Object.entries(value as Record<string, unknown>).forEach(([key, item]) => {
      if (item !== undefined) {
        output[key] = sanitizeForFirestore(item);
      }
    });
    return output as T;
  }
  return value;
};

export interface VideoAnalysisClip {
  id: string;
  name: string;
  duration: number;
  type: string;
  startTime: number;
  endTime: number;
  label?: string;
  notes?: string;
  description?: string;
}

export interface VideoAnalysisAnnotation {
  id: string;
  type: "text" | "circle" | "spotlight" | "line" | "arrow" | "polygon";
  clipId: string;
  startTime: number;
  endTime: number;
  time?: number;
  text?: string;
  x: number;
  y: number;
  width?: number;
  height?: number;
  radius?: number;
  points?: number[];
  rotation?: number;
  scaleX?: number;
  scaleY?: number;
  opacity?: number;
  stroke?: string;
  strokeWidth?: number;
  color?: string;
}

export interface VideoAnalysis {
  id?: string;
  name: string;
  description?: string;
  videoFileName?: string;
  videoDuration?: number;
  videoUrl?: string;
  thumbnailUrl?: string;
  storagePath?: string;
  canvasWidth?: number;
  canvasHeight?: number;
  clips: VideoAnalysisClip[];
  annotations: VideoAnalysisAnnotation[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export async function createVideoAnalysis(
  analysis: Omit<VideoAnalysis, "id" | "createdAt" | "updatedAt">,
): Promise<string> {
  const payload = sanitizeForFirestore({
    ...analysis,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  const docRef = await addDoc(collection(db, VIDEO_ANALYSES_COLLECTION), payload);
  return docRef.id;
}

export async function updateVideoAnalysis(id: string, updates: Partial<VideoAnalysis>): Promise<void> {
  const payload = sanitizeForFirestore({
    ...updates,
    updatedAt: serverTimestamp(),
  });
  await updateDoc(doc(db, VIDEO_ANALYSES_COLLECTION, id), payload);
}

export async function deleteVideoAnalysis(id: string): Promise<void> {
  await deleteDoc(doc(db, VIDEO_ANALYSES_COLLECTION, id));
}

export async function getAllVideoAnalyses(): Promise<VideoAnalysis[]> {
  const q = query(collection(db, VIDEO_ANALYSES_COLLECTION), orderBy("createdAt", "desc"));
  const snapshot = await getDocs(q);
  return snapshot.docs.map((item) => ({
    id: item.id,
    ...(item.data() as Omit<VideoAnalysis, "id">),
  }));
}

export async function getVideoAnalysis(id: string): Promise<VideoAnalysis | null> {
  const snapshot = await getDoc(doc(db, VIDEO_ANALYSES_COLLECTION, id));
  if (!snapshot.exists()) return null;
  return {
    id: snapshot.id,
    ...(snapshot.data() as Omit<VideoAnalysis, "id">),
  };
}

export async function saveVideoAnalysisData(
  analysis: Partial<VideoAnalysis> & Pick<VideoAnalysis, "name" | "clips" | "annotations">,
): Promise<string>;
export async function saveVideoAnalysisData(
  id: string,
  clips: VideoAnalysisClip[],
  annotations: VideoAnalysisAnnotation[],
  canvasWidth?: number,
  canvasHeight?: number,
): Promise<string>;
export async function saveVideoAnalysisData(
  analysisOrId: (Partial<VideoAnalysis> & Pick<VideoAnalysis, "name" | "clips" | "annotations">) | string,
  clipsArg?: VideoAnalysisClip[],
  annotationsArg?: VideoAnalysisAnnotation[],
  canvasWidth?: number,
  canvasHeight?: number,
): Promise<string> {
  if (typeof analysisOrId === "string") {
    await updateVideoAnalysis(analysisOrId, {
      clips: clipsArg ?? [],
      annotations: annotationsArg ?? [],
      canvasWidth,
      canvasHeight,
    });
    return analysisOrId;
  }

  if (analysisOrId.id) {
    const { id, ...updates } = analysisOrId;
    await updateVideoAnalysis(id, updates);
    return id;
  }

  const { id: _id, ...toCreate } = analysisOrId;
  return createVideoAnalysis(toCreate);
}

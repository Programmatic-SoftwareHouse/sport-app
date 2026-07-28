import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import { motion, AnimatePresence } from "motion/react";
import { useSessionStore } from "@/app/store";
import {
    createVideoAnalysis,
    deleteVideoAnalysis,
    getAllVideoAnalyses,
    updateVideoAnalysis,
    type VideoAnalysis,
} from "@/services/api/video-analyses";
import {
    createVideoPlaylist,
    subscribeToClubVideoPlaylists,
} from "@/services/api/firestore-video-playlists";
import {
    storage,
    ref,
    uploadBytesResumable,
    getDownloadURL,
    deleteObject,
} from "@/lib/firebase";
import { cn } from "@/lib/cn";
import {
    Play, Upload, Search, Plus, MoreVertical, Trash2, Pencil,
    Lock, Users, Clock, ListVideo, Film, X, Loader2, ChevronLeft,
} from "lucide-react";

export const meta = () => {
    return [
        { title: "Video Library | Development" },
        { name: "description", content: "Your team's video library" },
    ];
};

interface VideoWithUrl extends VideoAnalysis {
    videoUrl?: string;
    thumbnailUrl?: string;
    uploadProgress?: number;
    visibility?: 'team' | 'club' | 'only_me';
    author?: string;
    authorAvatar?: string;
    uploadedAt?: Date;
}

type PlaylistCard = {
    id: string;
    name: string;
    clipCount: number;
    visibility: 'team' | 'club' | 'only_me';
};

type TabType = 'browse' | 'team' | 'club' | 'your_content';

const tabs: { id: TabType; label: string }[] = [
    { id: 'browse', label: 'Browse' },
    { id: 'team', label: 'Team' },
    { id: 'club', label: 'Club' },
    { id: 'your_content', label: 'Your Content' },
];

const decodeUserIdFromToken = (token: string | null): string => {
    if (!token) return "unknown-user";
    try {
        const payload = JSON.parse(atob(token.split(".")[1] ?? ""));
        return payload.sub ?? payload.userId ?? payload.id ?? "unknown-user";
    } catch {
        return "unknown-user";
    }
};

export default function VideosPage() {
    const navigate = useNavigate();
    const selectedClubId = useSessionStore((state) => state.selectedClubId);
    const token = useSessionStore((state) => state.token);
    const createdBy = decodeUserIdFromToken(token);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [activeTab, setActiveTab] = useState<TabType>('browse');
    const [searchQuery, setSearchQuery] = useState('');
    const [videos, setVideos] = useState<VideoWithUrl[]>([]);
    const [playlists, setPlaylists] = useState<PlaylistCard[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreatingPlaylist, setIsCreatingPlaylist] = useState(false);
    const [uploadingVideos, setUploadingVideos] = useState<{ [key: string]: number }>({});
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [showVideoMenu, setShowVideoMenu] = useState<string | null>(null);
    const [isDraggingOver, setIsDraggingOver] = useState(false);

    const loadVideos = useCallback(async () => {
        try {
            setIsLoading(true);
            const analyses = await getAllVideoAnalyses();
            const videosWithUrls: VideoWithUrl[] = analyses.map(analysis => ({
                ...analysis,
                visibility: 'team',
                author: 'Team Member',
                uploadedAt: analysis.createdAt?.toDate?.() || new Date(),
            }));
            setVideos(videosWithUrls);
        } catch (error) {
            console.error('Error loading videos:', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        loadVideos();
    }, [loadVideos]);

    useEffect(() => {
        if (!selectedClubId) {
            setPlaylists([]);
            return;
        }

        const unsubscribe = subscribeToClubVideoPlaylists(selectedClubId, (loadedPlaylists) => {
            const mappedPlaylists: PlaylistCard[] = loadedPlaylists.map((playlist) => ({
                id: playlist.id ?? "",
                name: playlist.name,
                clipCount: Array.isArray(playlist.clipIds) ? playlist.clipIds.length : 0,
                visibility: playlist.visibility ?? "team",
            }));
            setPlaylists(mappedPlaylists);
        });

        return () => unsubscribe();
    }, [selectedClubId]);

    const handleCreatePlaylist = async () => {
        if (!selectedClubId) {
            alert("Please select a club first.");
            return;
        }

        const playlistName = window.prompt("Playlist name");
        if (playlistName === null) return;

        const trimmedName = playlistName.trim();
        if (!trimmedName) {
            alert("Playlist name is required.");
            return;
        }

        try {
            setIsCreatingPlaylist(true);
            await createVideoPlaylist({
                clubId: selectedClubId,
                name: trimmedName,
                clipIds: [],
                visibility: "team",
                createdBy,
            });
        } catch (error) {
            console.error("Error creating playlist:", error);
            alert("Failed to create playlist. Please try again.");
        } finally {
            setIsCreatingPlaylist(false);
        }
    };

    const handleFileUpload = async (files: FileList | null) => {
        if (!files || files.length === 0) return;

        for (const file of Array.from(files)) {
            if (!file.type.startsWith('video/')) {
                alert('Please select a video file');
                continue;
            }

            const tempId = `temp-${Date.now()}-${Math.random()}`;
            setUploadingVideos(prev => ({ ...prev, [tempId]: 0 }));

            try {
                const analysisId = await createVideoAnalysis({
                    name: file.name.replace(/\.[^/.]+$/, ""),
                    description: "",
                    videoFileName: file.name,
                    videoDuration: 0,
                    clips: [],
                    annotations: [],
                });

                const storagePath = `videos/${analysisId}/${file.name}`;
                const storageRef = ref(storage, storagePath);
                const uploadTask = uploadBytesResumable(storageRef, file);

                uploadTask.on('state_changed',
                    (snapshot) => {
                        const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                        setUploadingVideos(prev => ({ ...prev, [tempId]: progress }));
                    },
                    (error) => {
                        console.error('Upload error:', error);
                        setUploadingVideos(prev => {
                            const updated = { ...prev };
                            delete updated[tempId];
                            return updated;
                        });
                        alert('Failed to upload video');
                    },
                    async () => {
                        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                        const video = document.createElement('video');
                        video.src = downloadURL;
                        video.onloadedmetadata = async () => {
                            await updateVideoAnalysis(analysisId, {
                                videoUrl: downloadURL,
                                videoDuration: video.duration,
                                storagePath,
                            });
                            setUploadingVideos(prev => {
                                const updated = { ...prev };
                                delete updated[tempId];
                                return updated;
                            });
                            loadVideos();
                        };
                    }
                );
            } catch (error) {
                console.error('Error starting upload:', error);
                setUploadingVideos(prev => {
                    const updated = { ...prev };
                    delete updated[tempId];
                    return updated;
                });
            }
        }

        setShowUploadModal(false);
    };

    const handleDeleteVideo = async (video: VideoWithUrl) => {
        if (!confirm(`Delete "${video.name}"? This cannot be undone.`)) return;
        try {
            if (video.id) await deleteVideoAnalysis(video.id);
            if (video.storagePath) {
                try {
                    await deleteObject(ref(storage, video.storagePath));
                } catch (e) {
                    console.log("Could not delete from storage:", e);
                }
            }
            loadVideos();
        } catch (error) {
            console.error('Error deleting video:', error);
            alert('Failed to delete video');
        }
        setShowVideoMenu(null);
    };

    const handleOpenVideo = (video: VideoWithUrl) => {
        if (video.id) navigate(`/video-preview/${video.id}`);
    };

    const formatDuration = (seconds?: number) => {
        if (!seconds) return '0:00';
        const hrs = Math.floor(seconds / 3600);
        const mins = Math.floor((seconds % 3600) / 60);
        const secs = Math.floor(seconds % 60);
        if (hrs > 0) return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        return `${mins}:${String(secs).padStart(2, '0')}`;
    };

    const formatDate = (date?: Date) => {
        if (!date) return '';
        return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
    };

    const filteredVideos = videos.filter(video => {
        const matchesSearch = video.name?.toLowerCase().includes(searchQuery.toLowerCase());
        switch (activeTab) {
            case 'team': return matchesSearch && video.visibility === 'team';
            case 'club': return matchesSearch && video.visibility === 'club';
            case 'your_content': return matchesSearch && video.visibility === 'only_me';
            default: return matchesSearch;
        }
    });

    const uploadingCount = Object.keys(uploadingVideos).length;
    const totalVideos = filteredVideos.length + uploadingCount;

    return (
        <div className="space-y-6">

            {/* ── Hero ─────────────────────────────────────────────────────────── */}
            <section className="relative overflow-hidden rounded-2xl bg-[var(--color-tertiary)] px-8 py-8 text-white">
                <div
                    className="absolute inset-0 opacity-[0.06]"
                    style={{ backgroundImage: "url(/patterns/pattern-1.svg)", backgroundSize: "cover" }}
                />
                <div className="relative flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-widest text-[#8aabcf]">Video Library</p>
                        <h1 className="mt-1 text-2xl font-bold">Team Videos</h1>
                        <p className="mt-1 text-sm text-[#7a9ec4]">
                            Upload, organise and analyse your team footage
                        </p>
                    </div>
                    <button
                        onClick={() => setShowUploadModal(true)}
                        className="flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[var(--color-tertiary)] shadow-sm transition-all hover:bg-[#f0f4ff] active:scale-95"
                    >
                        <Upload size={15} />
                        Upload Video
                    </button>
                </div>
            </section>

            {/* ── Tabs + Search ────────────────────────────────────────────────── */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                {/* Pill tabs */}
                <div className="flex items-center gap-1 rounded-xl border border-[#dde3f0] bg-[#f3f6fc] p-1">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={cn(
                                "rounded-lg px-4 py-1.5 text-sm font-medium transition-all",
                                activeTab === tab.id
                                    ? "bg-[var(--color-primary)] text-white shadow-sm"
                                    : "text-[#697794] hover:text-[#415073]"
                            )}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Search */}
                <div className="relative min-w-[260px] flex-1 max-w-sm">
                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9cabc8]" />
                    <input
                        type="text"
                        placeholder="Search videos..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="h-10 w-full rounded-xl border border-[#d3daea] bg-white pl-9 pr-4 text-sm text-[#002244] placeholder-[#9cabc8] outline-none transition-all focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[#00338d22]"
                    />
                </div>
            </div>

            {/* ── Videos Section ───────────────────────────────────────────────── */}
            <section>
                <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Users size={16} className="text-[#697794]" />
                        <h2 className="text-base font-semibold text-[#002244]">Your team's library</h2>
                        {!isLoading && (
                            <span className="rounded-full bg-[#eef3ff] px-2 py-0.5 text-xs font-medium text-[var(--color-primary)]">
                                {totalVideos}
                            </span>
                        )}
                    </div>
                </div>

                {isLoading ? (
                    <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <div key={i} className="animate-pulse">
                                <div className="mb-3 aspect-video rounded-2xl bg-[#edf1f8]" />
                                <div className="flex gap-2">
                                    <div className="h-8 w-8 shrink-0 rounded-full bg-[#edf1f8]" />
                                    <div className="flex-1 space-y-1.5">
                                        <div className="h-3.5 w-3/4 rounded bg-[#edf1f8]" />
                                        <div className="h-3 w-1/2 rounded bg-[#edf1f8]" />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : totalVideos === 0 ? (
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#ccd5e8] bg-[#f8faff] py-20"
                    >
                        <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#eef3ff]">
                            <Film size={28} className="text-[#7b87a8]" />
                        </div>
                        <h3 className="mb-1 text-base font-semibold text-[#002244]">No videos yet</h3>
                        <p className="mb-6 text-sm text-[#697794]">Upload your first video to get started</p>
                        <button
                            onClick={() => setShowUploadModal(true)}
                            className="flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#00286f] active:scale-95"
                        >
                            <Upload size={15} />
                            Upload a Video
                        </button>
                    </motion.div>
                ) : (
                    <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                        {/* Uploading placeholders */}
                        {Object.entries(uploadingVideos).map(([id, progress]) => (
                            <div key={id} className="group">
                                <div className="relative aspect-video overflow-hidden rounded-2xl border border-[#dde3f0] bg-[#f3f6fc]">
                                    <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                                        <Loader2 size={28} className="animate-spin text-[var(--color-primary)]" />
                                        <span className="text-sm font-semibold text-[#002244]">{Math.round(progress)}%</span>
                                    </div>
                                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#e8eefc]">
                                        <div
                                            className="h-full bg-[var(--color-primary)] transition-all duration-300"
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>
                                </div>
                                <p className="mt-2.5 text-xs text-[#9cabc8]">Uploading...</p>
                            </div>
                        ))}

                        {/* Video cards */}
                        {filteredVideos.map((video) => (
                            <motion.div
                                key={video.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="group relative cursor-pointer"
                                onClick={() => handleOpenVideo(video)}
                            >
                                {/* Thumbnail */}
                                <div className="relative aspect-video overflow-hidden rounded-2xl border border-[#dde3f0] bg-[#f3f6fc] shadow-sm transition-all group-hover:shadow-md group-hover:border-[#c0ccdf]">
                                    {video.videoUrl ? (
                                        <video
                                            src={video.videoUrl}
                                            className="h-full w-full object-cover"
                                            onMouseEnter={(e) => e.currentTarget.play()}
                                            onMouseLeave={(e) => {
                                                e.currentTarget.pause();
                                                e.currentTarget.currentTime = 0;
                                            }}
                                            muted
                                            loop
                                            playsInline
                                        />
                                    ) : (
                                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#edf1f8] to-[#e0e8f4]">
                                            <Film size={32} className="text-[#aab5cc]" />
                                        </div>
                                    )}

                                    {/* Duration badge */}
                                    <div className="absolute bottom-2 right-2 rounded-lg bg-black/60 px-1.5 py-0.5 font-mono text-xs text-white backdrop-blur-sm">
                                        {formatDuration(video.videoDuration)}
                                    </div>

                                    {/* Visibility badge */}
                                    <div className="absolute left-2 top-2">
                                        <span className="flex items-center gap-1 rounded-lg bg-black/50 px-2 py-0.5 text-[10px] font-medium uppercase text-white/90 backdrop-blur-sm">
                                            {video.visibility === 'only_me'
                                                ? <Lock size={9} />
                                                : <Users size={9} />
                                            }
                                            {video.visibility === 'only_me' ? 'Private' : video.visibility}
                                        </span>
                                    </div>

                                    {/* Play overlay */}
                                    <div className="absolute inset-0 flex items-center justify-center bg-[#002244]/50 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 shadow-lg backdrop-blur-sm">
                                            <Play size={18} className="translate-x-0.5 text-[#002244]" />
                                        </div>
                                    </div>
                                </div>

                                {/* Info row */}
                                <div className="mt-2.5 flex items-start gap-2">
                                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#00338d] to-[#0050c8] text-xs font-bold text-white">
                                        {video.name?.charAt(0)?.toUpperCase() || 'V'}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <h3 className="truncate text-sm font-semibold text-[#002244]">{video.name}</h3>
                                        <p className="text-xs text-[#9cabc8]">{formatDate(video.uploadedAt)}</p>
                                    </div>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setShowVideoMenu(showVideoMenu === video.id ? null : video.id!);
                                        }}
                                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#c8d3e6] opacity-0 transition-all hover:bg-[#f3f6fc] hover:text-[#415073] group-hover:opacity-100"
                                    >
                                        <MoreVertical size={15} />
                                    </button>
                                </div>

                                {/* Context menu */}
                                <AnimatePresence>
                                    {showVideoMenu === video.id && (
                                        <motion.div
                                            initial={{ opacity: 0, scale: 0.95, y: -4 }}
                                            animate={{ opacity: 1, scale: 1, y: 0 }}
                                            exit={{ opacity: 0, scale: 0.95, y: -4 }}
                                            transition={{ duration: 0.1 }}
                                            className="absolute right-0 top-[calc(100%-1.5rem)] z-20 w-48 overflow-hidden rounded-xl border border-[#dde3f0] bg-white shadow-xl"
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            <button
                                                onClick={() => handleOpenVideo(video)}
                                                className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-[#415073] transition-colors hover:bg-[#f3f6fc]"
                                            >
                                                <Play size={14} className="text-[var(--color-primary)]" />
                                                Open Preview
                                            </button>
                                            <div className="mx-3 border-t border-[#edf1f8]" />
                                            <button
                                                onClick={() => handleDeleteVideo(video)}
                                                className="flex w-full items-center gap-3 px-4 py-2.5 text-sm text-[#962230] transition-colors hover:bg-[#fff1f3]"
                                            >
                                                <Trash2 size={14} />
                                                Delete
                                            </button>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </motion.div>
                        ))}

                        {/* Upload CTA tile */}
                        {filteredVideos.length > 0 && (
                            <button
                                onClick={() => setShowUploadModal(true)}
                                className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#c8d3e6] bg-[#f8faff] text-sm font-medium text-[#7b87a8] transition-all hover:border-[var(--color-primary)] hover:bg-[#eef3ff] hover:text-[var(--color-primary)]"
                            >
                                <Plus size={22} />
                                Upload more
                            </button>
                        )}
                    </div>
                )}
            </section>

            {/* ── Playlists Section ────────────────────────────────────────────── */}
            {selectedClubId && (
                <section>
                    <div className="mb-4 flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <ListVideo size={16} className="text-[#697794]" />
                            <h2 className="text-base font-semibold text-[#002244]">Playlists</h2>
                            <span className="rounded-full bg-[#eef3ff] px-2 py-0.5 text-xs font-medium text-[var(--color-primary)]">
                                {playlists.length}
                            </span>
                        </div>
                        <button
                            onClick={handleCreatePlaylist}
                            disabled={isCreatingPlaylist}
                            className="flex items-center gap-1.5 rounded-xl border border-[#dde3f0] bg-white px-3 py-1.5 text-xs font-medium text-[#415073] transition-colors hover:bg-[#f3f6fc] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <Plus size={13} />
                            {isCreatingPlaylist ? "Creating..." : "New Playlist"}
                        </button>
                    </div>

                    <div className="grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
                        {playlists.map((playlist) => (
                            <div key={playlist.id} className="group cursor-pointer">
                                <div className="relative aspect-video overflow-hidden rounded-2xl border border-[#dde3f0] bg-gradient-to-br from-[#00338d] to-[#001d3d] shadow-sm transition-all group-hover:shadow-md">
                                    {/* Clip count watermark */}
                                    <span className="absolute inset-0 flex items-center justify-center text-7xl font-bold text-white/10">
                                        {playlist.clipCount}
                                    </span>

                                    {/* Playlist badge */}
                                    <div className="absolute left-2 top-2 flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 backdrop-blur-sm">
                                        <ListVideo size={11} className="text-white/80" />
                                        <span className="text-[10px] font-medium text-white/80">Playlist</span>
                                    </div>

                                    {/* Visibility */}
                                    <div className="absolute bottom-2 left-2">
                                        <span className="flex items-center gap-1 rounded-lg bg-black/40 px-2 py-0.5 text-[10px] font-medium uppercase text-white/80 backdrop-blur-sm">
                                            {playlist.visibility === 'only_me' ? <Lock size={9} /> : <Users size={9} />}
                                            {playlist.visibility === 'only_me' ? 'Private' : 'Team'}
                                        </span>
                                    </div>

                                    {/* Clip count */}
                                    <div className="absolute bottom-2 right-2 text-right">
                                        <p className="text-2xl font-bold leading-none text-white">{playlist.clipCount}</p>
                                        <p className="text-[10px] text-white/60">clips</p>
                                    </div>

                                    {/* Hover overlay */}
                                    <div className="absolute inset-0 flex items-center justify-center bg-[#002244]/40 opacity-0 transition-opacity group-hover:opacity-100">
                                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/90">
                                            <Play size={16} className="translate-x-0.5 text-[#002244]" />
                                        </div>
                                    </div>
                                </div>
                                <h3 className="mt-2.5 truncate text-sm font-semibold text-[#002244]">{playlist.name}</h3>
                                <p className="text-xs text-[#9cabc8]">{playlist.clipCount} clips</p>
                            </div>
                        ))}

                        {/* Create playlist tile */}
                        <button
                            onClick={handleCreatePlaylist}
                            disabled={isCreatingPlaylist}
                            className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#c8d3e6] bg-[#f8faff] text-sm font-medium text-[#7b87a8] transition-all hover:border-[var(--color-primary)] hover:bg-[#eef3ff] hover:text-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            <Plus size={22} />
                            {isCreatingPlaylist ? "Creating..." : "New playlist"}
                        </button>
                    </div>
                </section>
            )}

            {/* ── Upload Modal ─────────────────────────────────────────────────── */}
            <AnimatePresence>
                {showUploadModal && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0a0a66] p-4"
                        onClick={() => setShowUploadModal(false)}
                    >
                        <motion.div
                            initial={{ scale: 0.96, opacity: 0, y: 8 }}
                            animate={{ scale: 1, opacity: 1, y: 0 }}
                            exit={{ scale: 0.96, opacity: 0, y: 8 }}
                            transition={{ duration: 0.18 }}
                            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl ring-1 ring-black/5"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="mb-5 flex items-center justify-between">
                                <div>
                                    <h2 className="text-lg font-semibold text-[#002244]">Upload Video</h2>
                                    <p className="text-sm text-[#697794]">Add footage to your team library</p>
                                </div>
                                <button
                                    onClick={() => setShowUploadModal(false)}
                                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-[#dde3f0] text-[#697794] transition-colors hover:bg-[#f3f6fc]"
                                >
                                    <X size={16} />
                                </button>
                            </div>

                            <div
                                className={cn(
                                    "cursor-pointer rounded-2xl border-2 border-dashed p-12 text-center transition-all",
                                    isDraggingOver
                                        ? "border-[var(--color-primary)] bg-[#eef3ff]"
                                        : "border-[#c8d3e6] bg-[#f8faff] hover:border-[var(--color-primary)] hover:bg-[#eef3ff]"
                                )}
                                onClick={() => fileInputRef.current?.click()}
                                onDragOver={(e) => { e.preventDefault(); setIsDraggingOver(true); }}
                                onDragLeave={(e) => { e.preventDefault(); setIsDraggingOver(false); }}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setIsDraggingOver(false);
                                    handleFileUpload(e.dataTransfer.files);
                                }}
                            >
                                <div className="mb-4 flex justify-center">
                                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eef3ff]">
                                        <Upload size={24} className="text-[var(--color-primary)]" />
                                    </div>
                                </div>
                                <p className="mb-1 font-semibold text-[#002244]">
                                    Drop your video here or click to browse
                                </p>
                                <p className="text-sm text-[#9cabc8]">
                                    Supports MP4, WebM, MOV · Up to 2 GB
                                </p>
                            </div>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="video/*"
                                multiple
                                className="hidden"
                                onChange={(e) => handleFileUpload(e.target.files)}
                            />

                            <div className="mt-5 flex items-center justify-end gap-3">
                                <button
                                    onClick={() => setShowUploadModal(false)}
                                    className="rounded-xl border border-[#dde3f0] bg-[#f3f6fc] px-4 py-2 text-sm font-medium text-[#415073] transition-colors hover:bg-[#edf1f8]"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2 text-sm font-semibold text-white transition-all hover:bg-[#00286f] active:scale-95"
                                >
                                    <Upload size={14} />
                                    Select Files
                                </button>
                            </div>
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Click-outside dismiss for context menu */}
            {showVideoMenu && (
                <div className="fixed inset-0 z-10" onClick={() => setShowVideoMenu(null)} />
            )}
        </div>
    );
}

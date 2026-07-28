import {
    addDoc,
    collection,
    onSnapshot,
    orderBy,
    query,
    serverTimestamp,
    where,
    type Timestamp,
    type Unsubscribe,
} from "firebase/firestore";
import { db } from "@/lib/firebase";

export type PlaylistVisibility = "team" | "club" | "only_me";

export interface VideoPlaylist {
    id?: string;
    clubId: string;
    name: string;
    clipIds?: string[];
    visibility: PlaylistVisibility;
    createdBy: string;
    createdAt?: Timestamp;
    updatedAt?: Timestamp;
}

export async function createVideoPlaylist(
    playlist: Omit<VideoPlaylist, "id" | "createdAt" | "updatedAt">
): Promise<string> {
    try {
        const docRef = await addDoc(collection(db, "video_playlists"), {
            ...playlist,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        });
        return docRef.id;
    } catch (error) {
        console.error("Error creating video playlist:", error);
        throw error;
    }
}

export function subscribeToClubVideoPlaylists(
    clubId: string,
    callback: (playlists: VideoPlaylist[]) => void
): Unsubscribe {
    const q = query(
        collection(db, "video_playlists"),
        where("clubId", "==", clubId),
        orderBy("createdAt", "desc")
    );

    return onSnapshot(q, (snapshot) => {
        const playlists = snapshot.docs.map((docSnapshot) => ({
            id: docSnapshot.id,
            ...docSnapshot.data(),
        } as VideoPlaylist));
        callback(playlists);
    });
}

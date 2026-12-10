export type Role = 'guest' | 'creator' | 'admin';

export type PackStatus = 'draft' | 'submitted' | 'approved' | 'rejected';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: Role;
}

export interface SharedProps {
    name: string;
    auth: { user: AuthUser | null };
    /** Packs waiting for the owner's review; only owners receive it. */
    review_queue?: number | null;
    /** Messages from the landing page still open; only owners receive it. */
    message_queue?: number | null;
    [key: string]: unknown;
}

/** A drawing as the server stores it. One that moves keeps its frames one after the other in `pixels`. */
export interface StoredArtwork {
    width: number;
    height: number;
    palette: string;
    pixels: string;
    frames: number;
    /** How long each frame is shown, in milliseconds separated by commas. */
    holds: string;
}

export interface PackSummary {
    id: number;
    name: string;
    description: string | null;
    status: PackStatus;
    review_note: string | null;
    sprites: number;
    author: string | null;
    updated_at: string;
    submitted_at: string | null;
    covers: StoredArtwork[];
}

export interface Sprite extends StoredArtwork {
    id: number;
    pack_id: number;
    name: string;
    slot: string | null;
    category: string;
}

export interface PackAbilities {
    update: boolean;
    delete: boolean;
    export: boolean;
    submit: boolean;
    withdraw: boolean;
}

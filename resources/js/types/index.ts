/** A visitor works in an open studio, the one without accounts, and has none of their own. */
export type Role = 'guest' | 'visitor' | 'creator' | 'admin';

export type PackStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'published';

export interface AuthUser {
    id: number;
    name: string;
    email: string;
    role: Role;
}

export interface SharedProps {
    name: string;
    auth: { user: AuthUser | null };
    /** Whether the studio has accounts. Without them it is open: no sign-in, no review, packs leave as files. */
    accounts: boolean;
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
    /** The look this drawing is for; none for every look. */
    look: string | null;
}

/** Names by language code; `en` is always there. */
export type Names = Record<string, string>;

export interface PackLook {
    id: number;
    key: string;
    names: Names;
    base: 'meadow' | 'snow';
    ground: Record<string, string>;
    wallpaper: string | null;
}

export type ItemKind = 'crop' | 'tree' | 'decor' | 'animal';

export interface PackItem {
    id: number;
    key: string;
    names: Names;
    kind: ItemKind;
    price: number;
    sell: number;
    xp: number;
    level: number;
    grow_minutes: number;
    regrow_minutes: number;
    turns: boolean;
}

export interface SceneLight {
    x: number;
    y: number;
    radius: number;
    rgb: string;
    upward: number;
    night: boolean;
}

export type SceneCue = 'always' | 'day' | 'night' | 'rain' | 'music' | 'charging' | 'lowBattery';

export interface SceneActor {
    sprite: string;
    x: number;
    y: number;
    when: SceneCue;
}

export interface SceneWindow {
    colours: string[];
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface PackScene {
    id: number;
    key: string;
    names: Names;
    backdrop: string | null;
    art_top: number;
    art_height: number | null;
    glow: string;
    window: SceneWindow | null;
    lights: SceneLight[];
    actors: SceneActor[];
    rain: boolean;
}

/** A place on a landscape's picture. */
export interface Spot {
    x: number;
    y: number;
}

export type MoonStyle = 'violet' | 'silver' | 'amber';

export interface LandscapeMoon {
    style: MoonStyle;
    /** Its middle over the whole page, and on the strip across the home screen. */
    high: Spot;
    low: Spot;
}

/** What hangs in a landscape at one time of day. */
export interface LandscapeAir {
    moon: LandscapeMoon | null;
    lamp: Spot | null;
    mist_rgb: string;
    mist_percent: number;
    leaves: number;
}

/** A place for the launcher's point of view scene; its pictures and maps have addresses of their own. */
export interface PackLandscape extends LandscapeAir {
    id: number;
    key: string;
    names: Names;
    /** What it suits, separated by commas. */
    moods: string;
    by_day: boolean;
    /** The same place by night where it is `by_day`, by day where it is not; null when it is the same at any hour. */
    other: (LandscapeAir & { updated_at: string }) | null;
    updated_at: string;
}

/** A phrase said before a landscape: one of the pack's, by its key, or any of its mood. */
export interface PackThought {
    id: number;
    mood: string;
    texts: Names;
    landscape: string | null;
}

export interface PackPicture {
    id: number;
    path: string;
    content_type: string;
    width: number;
    height: number;
}

/** What a pack holds besides its drawings. */
export interface PackContent {
    looks: PackLook[];
    items: PackItem[];
    scenes: PackScene[];
    landscapes: PackLandscape[];
    thoughts: PackThought[];
    pictures: PackPicture[];
    theme: string | null;
    glow_colours: string;
    credits: string | null;
    release_notes: string | null;
    published_at: string | null;
    catalog_version: number;
    current_catalog: number;
}

export interface PackAbilities {
    update: boolean;
    delete: boolean;
    export: boolean;
    /** Take the pack as one `.luma` file, to bring into LUMA without an app. */
    luma_file: boolean;
    submit: boolean;
    withdraw: boolean;
    publish: boolean;
}

/** The guided tours: what each one shows, where it runs, and what a person has already seen. */

/** The part of the studio a tour runs in. A tour's steps point at things that only exist there. */
export type TourArea = 'studio' | 'pack' | 'editor';

export type Side = 'top' | 'bottom' | 'left' | 'right';

export interface TourStep {
    /** The `data-tour` name of the element the step points at. Without one the step sits mid-screen. */
    target?: string;
    title: string;
    text: string;
    /** Where the card goes around the element, when there is room. */
    side?: Side;
}

export interface Tour {
    id: string;
    title: string;
    summary: string;
    area: TourArea;
    /** The first tour of its area, offered unasked on a first visit. */
    essential: boolean;
    steps: readonly TourStep[];
}

export const AREAS: Record<TourArea, { label: string; where: string; href: string; go: string }> = {
    studio: { label: 'The studio', where: 'on the home page', href: '/', go: 'Go home' },
    pack: { label: 'Packs', where: 'inside a pack', href: '/packs', go: 'Open my packs' },
    editor: { label: 'The editor', where: 'in the editor', href: '/packs', go: 'Open my packs' },
};

export const TOURS: readonly Tour[] = [
    {
        id: 'studio-essentials',
        title: 'Studio essentials',
        summary: 'Where things are and how a pack comes together.',
        area: 'studio',
        essential: true,
        steps: [
            {
                title: 'Welcome to the studio',
                text: "Here you redraw the launcher's sprites, or add your own, and send them to be included. This takes about a minute.",
            },
            {
                target: 'nav-packs',
                title: 'Packs',
                text: 'A pack is your set of sprites. Everything you draw lives in one, and a pack is what you export or send.',
            },
            {
                target: 'nav-catalog',
                title: 'Catalog',
                text: 'Every sprite the launcher ships with, and its size. Pick one there to redesign it.',
            },
            {
                target: 'new-pack',
                title: 'Start a pack',
                text: 'Give a pack a name and you can start drawing straight away.',
            },
            {
                target: 'nav-guide',
                title: 'Guide',
                text: 'The rules a pack follows and every editor shortcut, on one page.',
            },
            {
                target: 'theme',
                title: 'Light or dark',
                text: 'Switch whenever you like. The studio remembers your choice.',
            },
            {
                target: 'tours',
                title: 'Tours live here',
                text: 'Come back to any tour, or take the next one, from this button.',
            },
        ],
    },
    {
        id: 'pack-essentials',
        title: 'Working in a pack',
        summary: 'Adding sprites, checking the pack and sending it.',
        area: 'pack',
        essential: true,
        steps: [
            {
                title: 'Your pack',
                text: 'This page lists what the pack holds and what it still needs before it can leave the studio.',
            },
            {
                target: 'pack-sections',
                title: 'Three sections',
                text: "What is in the pack, the launcher's sprites you can redesign, and a form for an item of your own.",
            },
            {
                target: 'pack-checks',
                title: 'What is missing',
                text: 'A pack is ready once every sprite is drawn and no set is left half redone. Anything in the way is listed here.',
            },
            {
                target: 'page-actions',
                title: 'Export or send',
                text: 'Export downloads the pack. Sending it asks the owner to review it; you can take it back while it waits.',
                side: 'bottom',
            },
        ],
    },
    {
        id: 'editor-essentials',
        title: 'Editor essentials',
        summary: 'Tools, colour, moving around the canvas and saving.',
        area: 'editor',
        essential: true,
        steps: [
            {
                title: 'The editor',
                text: 'Tools on the left, the canvas in the middle, colour and panels on the right. Six stops and you are drawing.',
            },
            {
                target: 'editor-tools',
                title: 'Tools',
                text: 'Click a tool or press its letter: B for the pencil, E for the eraser, G to fill, I to pick a colour from the drawing.',
                side: 'right',
            },
            {
                target: 'editor-options',
                title: 'Options of the tool',
                text: 'This bar changes with the tool: brush size, filled shapes, mirrored drawing and more.',
                side: 'bottom',
            },
            {
                target: 'editor-colour',
                title: 'Colour',
                text: 'Choose the colour you paint with. The right mouse button paints with the second colour, and X swaps the two.',
                side: 'left',
            },
            {
                target: 'editor-stage',
                title: 'The canvas',
                text: 'Scroll to zoom and hold Space to drag the view. Press 0 to see the whole sprite again.',
            },
            {
                target: 'editor-undo',
                title: 'Nothing is final',
                text: 'Ctrl+Z undoes, Ctrl+Shift+Z redoes. The History panel lets you jump back many steps at once.',
                side: 'bottom',
            },
            {
                target: 'editor-save',
                title: 'Save',
                text: 'Ctrl+S saves the sprite to its pack. It keeps its size, so it drops straight into the launcher.',
                side: 'bottom',
            },
        ],
    },
    {
        id: 'editor-selections',
        title: 'Selecting and moving',
        summary: 'Marquee, magic wand, copy and paste.',
        area: 'editor',
        essential: false,
        steps: [
            {
                target: 'editor-tools',
                title: 'Two ways to select',
                text: 'The marquee (M) selects a rectangle you drag. The magic wand (W) selects an area of one colour with a click.',
                side: 'right',
            },
            {
                target: 'editor-stage',
                title: 'Move what you selected',
                text: 'Drag inside the selection, or nudge it with the arrow keys; Shift moves it eight pixels at a time.',
            },
            {
                target: 'editor-stage',
                title: 'Lay it down',
                text: 'A piece you move floats above the drawing. Enter lays it down and Esc puts it back where it was.',
            },
            {
                target: 'editor-menus',
                title: 'Copy and paste',
                text: 'Ctrl+C, Ctrl+X and Ctrl+V work as you expect. The Select menu selects everything or inverts the selection.',
                side: 'bottom',
            },
            {
                title: 'Tools stay inside',
                text: 'While something is selected, painting and the Image menu only touch the selection. Ctrl+D lets go of it.',
            },
        ],
    },
    {
        id: 'editor-precision',
        title: 'Symmetry and clean lines',
        summary: 'Mirrored drawing, pixel-perfect strokes, shapes and shading.',
        area: 'editor',
        essential: false,
        steps: [
            {
                target: 'editor-options',
                title: 'Mirror',
                text: 'With the pencil or eraser chosen, the mirror buttons repeat every stroke on the other side. Good for faces and icons.',
                side: 'bottom',
            },
            {
                target: 'editor-options',
                title: 'Pixel-perfect',
                text: 'Turn it on and a one-pixel stroke drops the doubled corners, so curves come out clean.',
                side: 'bottom',
            },
            {
                target: 'editor-stage',
                title: 'Straight lines',
                text: 'Shift+click joins the last point to the new one. With the line tool, Shift keeps it at a tidy angle.',
            },
            {
                target: 'editor-tools',
                title: 'Shapes and shading',
                text: 'Rectangles (U) and ellipses (O) can be filled from the options bar. Lighten/darken (D) shades what you paint over.',
                side: 'right',
            },
            {
                target: 'editor-menus',
                title: 'The Image menu',
                text: 'Flip, turn and centre the drawing, outline it with your colour, or swap one colour for another.',
                side: 'bottom',
            },
        ],
    },
    {
        id: 'editor-import',
        title: 'Starting from a picture',
        summary: 'Turn any picture into a sprite of the right size.',
        area: 'editor',
        essential: false,
        steps: [
            {
                target: 'editor-import',
                title: 'Import a picture',
                text: 'Open it here, then drop a picture, choose one, or paste one with Ctrl+V.',
                side: 'bottom',
            },
            {
                title: 'Frame it',
                text: 'Drag the picture and zoom until the part you want fills the sprite. It can be shown whole, cropped or stretched.',
            },
            {
                title: 'Fewer colours',
                text: "Bring it down to the launcher's palette, so it sits well next to the rest, or to a number of its own colours.",
            },
            {
                title: 'Cut out the background',
                text: 'A plain background around the subject can be removed, leaving it see-through.',
            },
            {
                title: 'Nothing is uploaded',
                text: 'The picture never leaves your browser. Only the finished sprite is saved, and you can keep drawing over it.',
            },
        ],
    },
    {
        id: 'editor-panels',
        title: 'Panels',
        summary: 'Swatches, preview, canvas helpers and history.',
        area: 'editor',
        essential: false,
        steps: [
            {
                target: 'editor-swatches',
                title: 'Swatches',
                text: "The launcher's palette, the colours already in your drawing, and the ones you used last.",
                side: 'left',
            },
            {
                target: 'editor-preview',
                title: 'Preview',
                text: "Your sprite at its real size next to the launcher's, on grass, light or dark. One that moves plays here while you draw.",
                side: 'left',
            },
            {
                target: 'editor-frames',
                title: 'Frames',
                text: 'A sprite that moves is a few frames. Pick the one to draw, play them, and turn on the onion skin to see the frame before through this one. An item of your own starts with one frame: add more with the plus.',
                side: 'top',
            },
            {
                target: 'editor-view',
                title: 'Canvas helpers',
                text: 'Show the pixel grid, repeat the sprite around itself to check tiling, or trace over the original.',
                side: 'left',
            },
            {
                target: 'editor-history',
                title: 'History',
                text: 'Every change, by name. Click one to go back to it.',
                side: 'left',
            },
        ],
    },
];

export function tourById(id: string | null | undefined): Tour | null {
    return TOURS.find((tour) => tour.id === id) ?? null;
}

/** The area a page belongs to, or null where no tour runs (signing in, error pages). */
export function areaOf(path: string): TourArea | null {
    const clean = path.split(/[?#]/)[0].replace(/\/+$/, '');

    if (/^\/packs\/\d+\/sprites\/\d+$/.test(clean)) return 'editor';
    if (/^\/packs\/\d+$/.test(clean)) return 'pack';
    if (clean === '/login') return null;

    return 'studio';
}

/** What a person has seen of the tours, as kept in their browser. */
export interface TourProgress {
    /** Tours taken to the end. */
    done: readonly string[];
    /** Essential tours already offered, whether or not they were taken. */
    offered: readonly string[];
    /** A tour chosen from another area, waiting to start once the person gets there. */
    queued: string | null;
}

export const NO_PROGRESS: TourProgress = { done: [], offered: [], queued: null };

const known = (ids: unknown): string[] =>
    Array.isArray(ids)
        ? [...new Set(ids.filter((id): id is string => typeof id === 'string' && tourById(id) !== null))]
        : [];

/** Reads stored progress, forgiving anything missing, damaged or about a tour that no longer exists. */
export function parseProgress(raw: string | null | undefined): TourProgress {
    if (!raw) return NO_PROGRESS;

    try {
        const stored = JSON.parse(raw) as Partial<Record<keyof TourProgress, unknown>> | null;
        if (stored === null || typeof stored !== 'object') return NO_PROGRESS;

        const queued = typeof stored.queued === 'string' && tourById(stored.queued) ? stored.queued : null;

        return { done: known(stored.done), offered: known(stored.offered), queued };
    } catch {
        return NO_PROGRESS;
    }
}

const adding = (ids: readonly string[], id: string) => (ids.includes(id) ? ids : [...ids, id]);

export function withDone(progress: TourProgress, id: string): TourProgress {
    return { ...progress, done: adding(progress.done, id), offered: adding(progress.offered, id) };
}

export function withOffered(progress: TourProgress, id: string): TourProgress {
    return { ...progress, offered: adding(progress.offered, id) };
}

export function withQueued(progress: TourProgress, id: string | null): TourProgress {
    return { ...progress, queued: id };
}

/** The tour to offer unasked in an area: its essential one, once, and only to someone who has not taken it. */
export function offerFor(area: TourArea | null, progress: TourProgress): Tour | null {
    const tour = TOURS.find((candidate) => candidate.essential && candidate.area === area);
    if (!tour || progress.offered.includes(tour.id) || progress.done.includes(tour.id)) return null;

    return tour;
}

/** The tours still to take, those that can start right here first, and essentials before the rest. */
export function suggestions(progress: TourProgress, area: TourArea | null): Tour[] {
    const rank = (tour: Tour) => (tour.area === area ? 0 : 2) + (tour.essential ? 0 : 1);

    return TOURS.filter((tour) => !progress.done.includes(tour.id)).sort((a, b) => rank(a) - rank(b));
}

export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface Placement {
    x: number;
    y: number;
    /** The side of the element the card ended on, or null when it sits mid-screen. */
    side: Side | null;
}

const OPPOSITE: Record<Side, Side> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

/**
 * Where a step's card goes: beside the element on the side asked for when it fits, otherwise on the side
 * with most room, and always wholly on screen. With no element, or no side with room, it sits mid-screen.
 */
export function placeCard(
    target: Box | null,
    card: { width: number; height: number },
    viewport: { width: number; height: number },
    preferred: Side = 'bottom',
    gap = 14,
    margin = 12,
): Placement {
    const clampX = (x: number) => Math.max(margin, Math.min(x, viewport.width - card.width - margin));
    const clampY = (y: number) => Math.max(margin, Math.min(y, viewport.height - card.height - margin));
    const centred: Placement = {
        x: clampX((viewport.width - card.width) / 2),
        y: clampY((viewport.height - card.height) / 2),
        side: null,
    };
    if (!target) return centred;

    const room: Record<Side, number> = {
        top: target.y - gap - margin - card.height,
        bottom: viewport.height - (target.y + target.height) - gap - margin - card.height,
        left: target.x - gap - margin - card.width,
        right: viewport.width - (target.x + target.width) - gap - margin - card.width,
    };
    const byRoom = (Object.keys(room) as Side[]).sort((a, b) => room[b] - room[a]);
    const side = [preferred, OPPOSITE[preferred], ...byRoom].find((candidate) => room[candidate] >= 0);
    if (!side) return centred;

    const alongX = clampX(target.x + target.width / 2 - card.width / 2);
    const alongY = clampY(target.y + target.height / 2 - card.height / 2);

    if (side === 'top') return { x: alongX, y: target.y - gap - card.height, side };
    if (side === 'bottom') return { x: alongX, y: target.y + target.height + gap, side };
    if (side === 'left') return { x: target.x - gap - card.width, y: alongY, side };

    return { x: target.x + target.width + gap, y: alongY, side };
}

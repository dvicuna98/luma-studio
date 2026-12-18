/** The guided tours: what each one shows, where it runs, and what a person has already seen. */

import { msg } from '@/lib/i18n';

/** The part of the studio a tour runs in. A tour's steps point at things that only exist there. */
export type TourArea = 'studio' | 'pack' | 'landscape' | 'editor';

/** The sections of a pack's page. */
export type PackSection =
    | 'pack'
    | 'launcher'
    | 'looks'
    | 'things'
    | 'scenes'
    | 'landscapes'
    | 'theme'
    | 'try'
    | 'publish';

export type Side = 'top' | 'bottom' | 'left' | 'right';

/** The two ways a studio runs: with accounts and review, or open to anyone, with neither. */
export type StudioKind = 'accounts' | 'open';

export interface TourStep {
    /** The `data-tour` name of the element the step points at. Without one the step sits mid-screen. */
    target?: string;
    title: string;
    text: string;
    /** The section of the pack's page the step shows, opened for it. */
    section?: PackSection;
    /** Where the card goes around the element, when there is room. */
    side?: Side;
    /** The kind of studio the step is for, when what it says holds in only one. */
    only?: StudioKind;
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
    studio: { label: msg('The studio'), where: msg('on the home page'), href: '/', go: msg('Go home') },
    pack: { label: msg('Packs'), where: msg('inside a pack'), href: '/packs', go: msg('Open my packs') },
    landscape: {
        label: msg('Landscapes'),
        where: msg('on the page of a landscape'),
        href: '/packs',
        go: msg('Open my packs'),
    },
    editor: { label: msg('The editor'), where: msg('in the editor'), href: '/packs', go: msg('Open my packs') },
};

/** Every tour, with the steps of both kinds of studio. `toursOf` gives the ones a studio shows. */
export const TOURS: readonly Tour[] = [
    {
        id: 'studio-essentials',
        title: msg('Studio essentials'),
        summary: msg('Where things are and how a pack comes together.'),
        area: 'studio',
        essential: true,
        steps: [
            {
                title: msg('Welcome to the studio'),
                text: msg(
                    "Here you redraw the launcher's sprites, or add your own, and send them to be included. This takes about a minute.",
                ),
                only: 'accounts',
            },
            {
                title: msg('Welcome to the studio'),
                text: msg(
                    "Here you redraw the launcher's sprites, or add your own, and take them to your phone as a pack. This takes about a minute.",
                ),
                only: 'open',
            },
            {
                title: msg('No account needed'),
                text: msg(
                    'This studio is open: there is nothing to sign in to. Your packs are kept for this browser, so download a pack as a .luma file to keep it safe or to carry it somewhere else.',
                ),
                only: 'open',
            },
            {
                target: 'nav-packs',
                title: msg('Packs'),
                text: msg(
                    'A pack is your set of sprites. Everything you draw lives in one, and a pack is what leaves the studio.',
                ),
            },
            {
                target: 'nav-catalog',
                title: msg('Catalog'),
                text: msg('Every sprite the launcher ships with, and its size. Pick one there to redesign it.'),
            },
            {
                target: 'new-pack',
                title: msg('Start a pack'),
                text: msg('Give a pack a name and you can start drawing straight away.'),
            },
            {
                target: 'nav-guide',
                title: msg('Guide'),
                text: msg(
                    'The rules a pack follows, every editor shortcut and how an AI assistant can help, on one page.',
                ),
            },
            {
                target: 'theme',
                title: msg('Light or dark'),
                text: msg('Switch whenever you like. The studio remembers your choice.'),
            },
            {
                target: 'tours',
                title: msg('Tours live here'),
                text: msg('Come back to any tour, or take the next one, from this button.'),
            },
        ],
    },
    {
        id: 'pack-essentials',
        title: msg('Working in a pack'),
        summary: msg('Adding sprites, checking the pack and getting it out of the studio.'),
        area: 'pack',
        essential: true,
        steps: [
            {
                title: msg('Your pack'),
                text: msg(
                    'This page lists what the pack holds and what it still needs before it can leave the studio.',
                ),
            },
            {
                target: 'pack-sections',
                title: msg('Its sections'),
                text: msg(
                    "What is in the pack, the launcher's sprites you can redesign, and the looks, things, scenes, landscapes and theme of your own.",
                ),
            },
            {
                target: 'pack-checks',
                title: msg('What is missing'),
                text: msg(
                    'A pack is ready once every sprite is drawn and no set is left half redone. Anything in the way is listed here.',
                ),
            },
            {
                target: 'page-actions',
                title: msg('Export or send'),
                text: msg(
                    'Export downloads the pack. Sending it asks the owner to review it; you can take it back while it waits.',
                ),
                side: 'bottom',
                only: 'accounts',
            },
            {
                target: 'pack-luma-file',
                title: msg('Or pass it along as a file'),
                text: msg(
                    'Download .luma gives you the whole pack as one file. Send it to anyone: they open it with LUMA, or bring it in from Settings, Content packs. No app, no store and no review. LUMA only reads text and pictures from it, never code.',
                ),
                side: 'bottom',
                only: 'accounts',
            },
            {
                target: 'pack-luma-file',
                title: msg('Take it out as a file'),
                text: msg(
                    'Download .luma gives you the whole pack as one file. Open it with LUMA on your phone, or send it to anyone: they bring it in from Settings, Content packs. LUMA only reads text and pictures from it, never code.',
                ),
                side: 'bottom',
                only: 'open',
            },
        ],
    },
    {
        id: 'pack-landscapes',
        title: msg('Landscapes and phrases'),
        summary: msg('Your own places and lines for the POV scene.'),
        area: 'pack',
        essential: false,
        steps: [
            {
                title: msg('What the POV scene is'),
                text: msg(
                    'On the home screen the cat or the robot looks out over a landscape and says one phrase a day. A pack can bring both.',
                ),
                section: 'landscapes',
            },
            {
                target: 'new-landscape',
                title: msg('Start a landscape'),
                text: msg(
                    'Choose, drop or paste any picture. It is framed, its colours are reduced and it gets a ledge to sit on. Then its own page opens.',
                ),
                section: 'landscapes',
            },
            {
                target: 'phrases',
                title: msg('Write the phrases'),
                text: msg(
                    'Each phrase has a mood. The day picks a phrase, and the launcher looks for a landscape that suits its mood.',
                ),
                section: 'landscapes',
                side: 'top',
            },
            {
                title: msg('Rotating or kept'),
                text: msg(
                    'By default the landscape changes with the phrase. Whoever picks one in the settings keeps it, and then reads the phrases written only for it.',
                ),
                section: 'landscapes',
            },
            {
                target: 'playground',
                title: msg('Try it'),
                text: msg('See the whole pack here as a phone would show it, at any hour and in any weather.'),
                section: 'try',
            },
        ],
    },
    {
        id: 'landscape-essentials',
        title: msg('Painting a landscape'),
        summary: msg('The map, its day and its night, the moods, the moon and the mist.'),
        area: 'landscape',
        essential: true,
        steps: [
            {
                title: msg('A picture with depth'),
                text: msg(
                    'The launcher puts the moon, the mist and the rain between the parts of your picture. This page tells it which part is near and which is far.',
                ),
            },
            {
                target: 'landscape-map',
                title: msg('The map'),
                text: msg(
                    'The colours over the picture are a first guess. The dashed figure is where the cat sits, and the dashed lines are what the home screen shows.',
                ),
                side: 'right',
            },
            {
                target: 'landscape-layers',
                title: msg('Correct it by painting'),
                text: msg(
                    'Choose how far a part is, or what it is, and paint over it: water, falling water, stars, small lights and leaves come alive.',
                ),
                side: 'left',
            },
            {
                target: 'landscape-hours',
                title: msg('By day and by night'),
                text: msg(
                    'Add a second picture of the same place and the launcher changes it as the sun comes and goes. A night can also be made from the day you have, and then corrected.',
                ),
                side: 'bottom',
            },
            {
                target: 'landscape-moods',
                title: msg('What it suits'),
                text: msg('Pick the moods that fit. The launcher shows this landscape with phrases about them.'),
                side: 'top',
            },
            {
                target: 'landscape-air',
                title: msg('Moon, lamp and air'),
                text: msg(
                    'Choose a moon and click where it hangs, light a lamp, and set the colour and thickness of the mist.',
                ),
                side: 'top',
            },
            {
                target: 'landscape-preview',
                title: msg('On a phone'),
                text: msg(
                    "The launcher's own engine draws this preview. Change who sits there, the weather and the hour.",
                ),
                side: 'left',
            },
            {
                target: 'phrases',
                title: msg('Its own phrases'),
                text: msg('Write lines that are only said here. With seven there is one for each day of the week.'),
                side: 'top',
            },
            {
                target: 'landscape-save',
                title: msg('Save'),
                text: msg('Nothing changes in the pack until you save.'),
                side: 'bottom',
            },
        ],
    },
    {
        id: 'editor-essentials',
        title: msg('Editor essentials'),
        summary: msg('Tools, colour, moving around the canvas and saving.'),
        area: 'editor',
        essential: true,
        steps: [
            {
                title: msg('The editor'),
                text: msg(
                    'Tools on the left, the canvas in the middle, colour and panels on the right. Six stops and you are drawing.',
                ),
            },
            {
                target: 'editor-tools',
                title: msg('Tools'),
                text: msg(
                    'Click a tool or press its letter: B for the pencil, E for the eraser, G to fill, I to pick a colour from the drawing.',
                ),
                side: 'right',
            },
            {
                target: 'editor-options',
                title: msg('Options of the tool'),
                text: msg('This bar changes with the tool: brush size, filled shapes, mirrored drawing and more.'),
                side: 'bottom',
            },
            {
                target: 'editor-colour',
                title: msg('Colour'),
                text: msg(
                    'Choose the colour you paint with. The right mouse button paints with the second colour, and X swaps the two.',
                ),
                side: 'left',
            },
            {
                target: 'editor-stage',
                title: msg('The canvas'),
                text: msg('Scroll to zoom and hold Space to drag the view. Press 0 to see the whole sprite again.'),
            },
            {
                target: 'editor-undo',
                title: msg('Nothing is final'),
                text: msg(
                    'Ctrl+Z undoes, Ctrl+Shift+Z redoes. The History panel lets you jump back many steps at once.',
                ),
                side: 'bottom',
            },
            {
                target: 'editor-save',
                title: msg('Save'),
                text: msg(
                    'Ctrl+S saves the sprite to its pack. It keeps its size, so it drops straight into the launcher.',
                ),
                side: 'bottom',
            },
        ],
    },
    {
        id: 'editor-selections',
        title: msg('Selecting and moving'),
        summary: msg('Marquee, magic wand, copy and paste.'),
        area: 'editor',
        essential: false,
        steps: [
            {
                target: 'editor-tools',
                title: msg('Two ways to select'),
                text: msg(
                    'The marquee (M) selects a rectangle you drag. The magic wand (W) selects an area of one colour with a click.',
                ),
                side: 'right',
            },
            {
                target: 'editor-stage',
                title: msg('Move what you selected'),
                text: msg(
                    'Drag inside the selection, or nudge it with the arrow keys; Shift moves it eight pixels at a time.',
                ),
            },
            {
                target: 'editor-stage',
                title: msg('Lay it down'),
                text: msg(
                    'A piece you move floats above the drawing. Enter lays it down and Esc puts it back where it was.',
                ),
            },
            {
                target: 'editor-menus',
                title: msg('Copy and paste'),
                text: msg(
                    'Ctrl+C, Ctrl+X and Ctrl+V work as you expect. The Select menu selects everything or inverts the selection.',
                ),
                side: 'bottom',
            },
            {
                title: msg('Tools stay inside'),
                text: msg(
                    'While something is selected, painting and the Image menu only touch the selection. Ctrl+D lets go of it.',
                ),
            },
        ],
    },
    {
        id: 'editor-precision',
        title: msg('Symmetry and clean lines'),
        summary: msg('Mirrored drawing, pixel-perfect strokes, shapes and shading.'),
        area: 'editor',
        essential: false,
        steps: [
            {
                target: 'editor-options',
                title: msg('Mirror'),
                text: msg(
                    'With the pencil or eraser chosen, the mirror buttons repeat every stroke on the other side. Good for faces and icons.',
                ),
                side: 'bottom',
            },
            {
                target: 'editor-options',
                title: msg('Pixel-perfect'),
                text: msg('Turn it on and a one-pixel stroke drops the doubled corners, so curves come out clean.'),
                side: 'bottom',
            },
            {
                target: 'editor-stage',
                title: msg('Straight lines'),
                text: msg(
                    'Shift+click joins the last point to the new one. With the line tool, Shift keeps it at a tidy angle.',
                ),
            },
            {
                target: 'editor-tools',
                title: msg('Shapes and shading'),
                text: msg(
                    'Rectangles (U) and ellipses (O) can be filled from the options bar. Lighten/darken (D) shades what you paint over.',
                ),
                side: 'right',
            },
            {
                target: 'editor-menus',
                title: msg('The Image menu'),
                text: msg(
                    'Flip, turn and centre the drawing, outline it with your colour, or swap one colour for another.',
                ),
                side: 'bottom',
            },
        ],
    },
    {
        id: 'editor-import',
        title: msg('Starting from a picture'),
        summary: msg('Turn any picture into a sprite of the right size.'),
        area: 'editor',
        essential: false,
        steps: [
            {
                target: 'editor-import',
                title: msg('Import a picture'),
                text: msg('Open it here, then drop a picture, choose one, or paste one with Ctrl+V.'),
                side: 'bottom',
            },
            {
                title: msg('Frame it'),
                text: msg(
                    'Drag the picture and zoom until the part you want fills the sprite. It can be shown whole, cropped or stretched.',
                ),
            },
            {
                title: msg('Fewer colours'),
                text: msg(
                    "Bring it down to the launcher's palette, so it sits well next to the rest, or to a number of its own colours.",
                ),
            },
            {
                title: msg('Cut out the background'),
                text: msg('A plain background around the subject can be removed, leaving it see-through.'),
            },
            {
                title: msg('Nothing is uploaded'),
                text: msg(
                    'The picture never leaves your browser. Only the finished sprite is saved, and you can keep drawing over it.',
                ),
            },
        ],
    },
    {
        id: 'editor-panels',
        title: msg('Panels'),
        summary: msg('Swatches, preview, canvas helpers and history.'),
        area: 'editor',
        essential: false,
        steps: [
            {
                target: 'editor-swatches',
                title: msg('Swatches'),
                text: msg("The launcher's palette, the colours already in your drawing, and the ones you used last."),
                side: 'left',
            },
            {
                target: 'editor-preview',
                title: msg('Preview'),
                text: msg(
                    "Your sprite at its real size next to the launcher's, on grass, light or dark. One that moves plays here while you draw.",
                ),
                side: 'left',
            },
            {
                target: 'editor-frames',
                title: msg('Frames'),
                text: msg(
                    'A sprite that moves is a few frames. Pick the one to draw, play them, and turn on the onion skin to see the frame before through this one. An item of your own starts with one frame: add more with the plus.',
                ),
                side: 'top',
            },
            {
                target: 'editor-view',
                title: msg('Canvas helpers'),
                text: msg(
                    'Show the pixel grid, repeat the sprite around itself to check tiling, or trace over the original.',
                ),
                side: 'left',
            },
            {
                target: 'editor-history',
                title: msg('History'),
                text: msg('Every change, by name. Click one to go back to it.'),
                side: 'left',
            },
        ],
    },
];

const shown = (kind: StudioKind): readonly Tour[] =>
    TOURS.map((tour) => ({
        ...tour,
        steps: tour.steps.filter((step) => step.only === undefined || step.only === kind),
    }));

const WITH_ACCOUNTS = shown('accounts');
const OPEN = shown('open');

/** The tours as a studio shows them: each with the steps that hold where it has accounts, or where it has none. */
export function toursOf(accounts: boolean): readonly Tour[] {
    return accounts ? WITH_ACCOUNTS : OPEN;
}

export function tourById(id: string | null | undefined, tours: readonly Tour[] = TOURS): Tour | null {
    return tours.find((tour) => tour.id === id) ?? null;
}

/** The area a page belongs to, or null where no tour runs (signing in, error pages). */
export function areaOf(path: string): TourArea | null {
    const clean = path.split(/[?#]/)[0].replace(/\/+$/, '');

    if (/^\/packs\/\d+\/sprites\/\d+$/.test(clean)) return 'editor';
    if (/^\/packs\/\d+\/landscapes\/\d+$/.test(clean)) return 'landscape';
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
export function offerFor(
    area: TourArea | null,
    progress: TourProgress,
    tours: readonly Tour[] = WITH_ACCOUNTS,
): Tour | null {
    const tour = tours.find((candidate) => candidate.essential && candidate.area === area);
    if (!tour || progress.offered.includes(tour.id) || progress.done.includes(tour.id)) return null;

    return tour;
}

/** The tours still to take, those that can start right here first, and essentials before the rest. */
export function suggestions(
    progress: TourProgress,
    area: TourArea | null,
    tours: readonly Tour[] = WITH_ACCOUNTS,
): Tour[] {
    const rank = (tour: Tour) => (tour.area === area ? 0 : 2) + (tour.essential ? 0 : 1);

    return tours.filter((tour) => !progress.done.includes(tour.id)).sort((a, b) => rank(a) - rank(b));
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

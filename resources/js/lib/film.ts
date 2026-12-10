/**
 * A drawing that moves: a few frames of one size and how long each is shown. A drawing that stands still
 * is a film of one frame.
 *
 * Like the drawing operations, everything here is pure.
 */
import { coloursOf, decode, encode, type Artwork } from './artwork';

export interface Film {
    frames: readonly Artwork[];
    /** How long each frame is shown, in milliseconds; a still holds nothing. */
    holds: readonly number[];
}

export const MAX_FRAMES = 8;
/** The most cells the frames of one sprite hold together. */
export const MAX_CELLS = 65_536;
export const MIN_HOLD = 40;
export const MAX_HOLD = 10_000;
/** How long each frame of a new animation is held until its creator says otherwise. */
export const DEFAULT_HOLD = 300;

/** A drawing as the server stores it; its frames follow one another in `pixels`. */
export interface StoredFilm {
    width: number;
    height: number;
    palette: string;
    pixels: string;
    frames?: number;
    holds?: string;
}

export function still(art: Artwork): Film {
    return { frames: [art], holds: [0] };
}

export function decodeFilm(stored: StoredFilm): Film {
    const count = Math.max(1, stored.frames ?? 1);
    const length = stored.width * stored.height * 2;
    const frames = Array.from({ length: count }, (_, index) =>
        decode(stored.width, stored.height, stored.palette, stored.pixels.slice(index * length, (index + 1) * length)),
    );

    return { frames, holds: parseHolds(count, stored.holds) };
}

/** Writes a film as the server stores it: one palette for all its frames. */
export function encodeFilm(film: Film): {
    palette: string;
    pixels: string;
    frames: number;
    holds: string;
} {
    const { width, height } = film.frames[0];
    const cells = film.frames.flatMap((frame) => frame.cells);

    return {
        ...encode({ width, height: height * film.frames.length, cells }),
        frames: film.frames.length,
        holds: film.holds.join(','),
    };
}

/** Reads the holds of `count` frames, falling back on an even pace where they are missing or broken. */
export function parseHolds(count: number, holds: string | undefined): number[] {
    if (count <= 1) return [0];

    const parsed = (holds ?? '').split(',').map((hold) => Number.parseInt(hold, 10));
    const valid = parsed.length === count && parsed.every((hold) => Number.isFinite(hold) && hold > 0);

    return valid ? parsed : Array.from({ length: count }, () => DEFAULT_HOLD);
}

/** How long the film takes to play once. */
export function duration(holds: readonly number[]): number {
    return holds.reduce((total, hold) => total + hold, 0);
}

/** The frame showing `elapsed` milliseconds in, the film playing round and round. */
export function frameAt(holds: readonly number[], elapsed: number): number {
    const total = duration(holds);
    if (holds.length <= 1 || total <= 0) return 0;

    let left = ((elapsed % total) + total) % total;

    for (let index = 0; index < holds.length; index++) {
        if (left < holds[index]) return index;
        left -= holds[index];
    }

    return holds.length - 1;
}

/** How long until the film shows another frame, `elapsed` milliseconds in. */
export function untilNextFrame(holds: readonly number[], elapsed: number): number {
    const total = duration(holds);
    if (holds.length <= 1 || total <= 0) return Number.POSITIVE_INFINITY;

    let left = ((elapsed % total) + total) % total;

    for (const hold of holds) {
        if (left < hold) return hold - left;
        left -= hold;
    }

    return holds[0];
}

/** Whether every frame is held the same time: an animation at one speed. */
export function evenPace(holds: readonly number[]): number | null {
    return holds.every((hold) => hold === holds[0]) ? holds[0] : null;
}

export function replaceFrame(film: Film, index: number, art: Artwork): Film {
    return {
        ...film,
        frames: film.frames.map((frame, at) => (at === index ? art : frame)),
    };
}

/** Whether the film has room for one more frame. */
export function canAddFrame(film: Film): boolean {
    const { width, height } = film.frames[0];

    return film.frames.length < MAX_FRAMES && width * height * (film.frames.length + 1) <= MAX_CELLS;
}

/** Puts `art` right after frame `index`, held as long as that frame is. */
export function insertFrame(film: Film, index: number, art: Artwork): Film {
    const hold = film.frames.length > 1 ? film.holds[index] : DEFAULT_HOLD;
    const holds = film.frames.length > 1 ? film.holds : [hold];

    return {
        frames: [...film.frames.slice(0, index + 1), art, ...film.frames.slice(index + 1)],
        holds: [...holds.slice(0, index + 1), hold, ...holds.slice(index + 1)],
    };
}

/** Drops frame `index`; the last frame left stands still. */
export function removeFrame(film: Film, index: number): Film {
    if (film.frames.length <= 1) return film;

    const frames = film.frames.filter((_, at) => at !== index);

    return {
        frames,
        holds: frames.length > 1 ? film.holds.filter((_, at) => at !== index) : [0],
    };
}

/** Swaps frame `from` with the one at `to`, each keeping its own hold. */
export function moveFrame(film: Film, from: number, to: number): Film {
    if (to < 0 || to >= film.frames.length || from === to) return film;

    const frames = [...film.frames];
    const holds = [...film.holds];
    [frames[from], frames[to]] = [frames[to], frames[from]];
    [holds[from], holds[to]] = [holds[to], holds[from]];

    return { frames, holds };
}

/** Holds every frame for `millis`, kept within what the launcher can show. */
export function withPace(film: Film, millis: number): Film {
    if (film.frames.length <= 1) return film;

    const hold = Math.min(MAX_HOLD, Math.max(MIN_HOLD, Math.round(millis)));

    return { ...film, holds: film.frames.map(() => hold) };
}

/** Every frame side by side in one drawing, first on the left. */
export function strip(film: Film): Artwork {
    const { width, height } = film.frames[0];
    const cells = [];

    for (let y = 0; y < height; y++) {
        for (const frame of film.frames) cells.push(...frame.cells.slice(y * width, (y + 1) * width));
    }

    return { width: width * film.frames.length, height, cells };
}

/** The colours of every frame together with how many cells each fills, most used first. */
export function coloursIn(film: Film): { colour: string; count: number }[] {
    const { width, height } = film.frames[0];

    return coloursOf({
        width,
        height: height * film.frames.length,
        cells: film.frames.flatMap((frame) => frame.cells),
    });
}

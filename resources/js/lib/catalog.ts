import raw from '../../catalog/luma.json';
import { decode, type Artwork } from './artwork';
import { decodeFilm, type Film } from './film';

export interface Category {
    key: string;
    label: string;
}

/** A sprite the launcher ships with, and the size a redesign of it must keep. */
export interface Slot {
    key: string;
    label: string;
    category: string;
    group: string | null;
    width: number;
    height: number;
    /** How many frames the launcher shows the sprite in; a redesign draws them all. */
    frames: number;
    /** How long the launcher holds each frame, in milliseconds. */
    holds: number[];
    /** Every frame, one after the other. */
    pixels: string;
}

const catalog = raw as { palette: string[]; categories: Category[]; slots: Slot[] };

export const categories: Category[] = catalog.categories;
export const slots: Slot[] = catalog.slots;

/** The colours the launcher's sprites are drawn with. */
export const colours: string[] = usedColours();

export function slotOf(key: string | null): Slot | undefined {
    return key === null ? undefined : slots.find((slot) => slot.key === key);
}

export function categoryLabel(key: string): string {
    return categories.find((category) => category.key === key)?.label ?? key;
}

/** The launcher's own drawing of a slot: the first frame of those that move. */
export function artworkOf(slot: Slot): Artwork {
    return decode(slot.width, slot.height, catalog.palette.join(','), slot.pixels);
}

/** The launcher's own drawing of a slot, in every frame. */
export function filmOf(slot: Slot): Film {
    return decodeFilm({
        width: slot.width,
        height: slot.height,
        palette: catalog.palette.join(','),
        pixels: slot.pixels,
        frames: slot.frames,
        holds: slot.holds.join(','),
    });
}

function usedColours(): string[] {
    const used = new Set<string>();

    for (const slot of slots) {
        for (let index = 0; index < slot.pixels.length; index += 2) {
            const value = Number.parseInt(slot.pixels.slice(index, index + 2), 16);
            if (value > 0) used.add(catalog.palette[value - 1]);
        }
    }

    return [...used];
}

/** The slots that must be redesigned together with `slot`, itself included. */
export function groupOf(slot: Slot): Slot[] {
    return slot.group === null ? [slot] : slots.filter((other) => other.group === slot.group);
}

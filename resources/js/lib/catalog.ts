import raw from '../../catalog/luma.json';
import { decode, type Artwork } from './artwork';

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

/** The launcher's own drawing of a slot. */
export function artworkOf(slot: Slot): Artwork {
    return decode(slot.width, slot.height, catalog.palette.join(','), slot.pixels);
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

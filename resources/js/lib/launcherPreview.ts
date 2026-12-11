/** How a drawing looks in the launcher: lit by the hour of the island's day, standing on its ground. */

import type { Artwork } from './artwork';

export type Moment = 'day' | 'dusk' | 'night';
export type Ground = 'meadow' | 'snow';

/** What the island's light does to a colour at each moment: a tint it drifts towards, and how far. */
const LIGHT: Record<Moment, { tint: [number, number, number]; amount: number }> = {
    day: { tint: [255, 255, 255], amount: 0 },
    dusk: { tint: [255, 150, 110], amount: 0.28 },
    night: { tint: [40, 46, 96], amount: 0.62 },
};

/** The tile a drawing stands on, as the island draws its ground. */
export const GROUND: Record<Ground, { top: string; edge: string }> = {
    meadow: { top: '#7fae42', edge: '#4e7b2f' },
    snow: { top: '#e6edf4', edge: '#9fb1c6' },
};

function channels(colour: string): [number, number, number] {
    const value = Number.parseInt(colour.slice(1), 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

/** `colour` under the light of `moment`; a colour that glows keeps its own brightness. */
export function lit(colour: string, moment: Moment, glows: boolean): [number, number, number] {
    const rgb = channels(colour);
    if (glows) return rgb;
    const { tint, amount } = LIGHT[moment];
    // Darkness is a multiply towards the tint, so dark colours stay dark and light ones dim the most.
    return rgb.map((channel, index) =>
        Math.round(channel * (1 - amount) + ((channel * tint[index]) / 255) * amount),
    ) as [number, number, number];
}

/**
 * The picture of `art` standing on a tile of `ground` at `moment`, `scale` screen pixels to one of the
 * drawing's, with room for the tile under it. Colours in `glow` stay bright at night.
 */
export function scenePixels(
    art: Artwork,
    moment: Moment,
    ground: Ground,
    glow: ReadonlySet<string>,
): { width: number; height: number; data: Uint8ClampedArray<ArrayBuffer> } {
    const tile = Math.max(16, art.width + 8);
    const tileHeight = Math.ceil(tile / 2);
    const width = tile;
    const height = art.height + Math.ceil(tileHeight / 2) + 2;
    const data = new Uint8ClampedArray(width * height * 4);
    const put = (x: number, y: number, rgb: [number, number, number]) => {
        if (x < 0 || y < 0 || x >= width || y >= height) return;
        const at = (y * width + x) * 4;
        data[at] = rgb[0];
        data[at + 1] = rgb[1];
        data[at + 2] = rgb[2];
        data[at + 3] = 255;
    };

    // A diamond of ground, its near edge shaded, under the foot of the drawing.
    const centreX = (width - 1) / 2;
    const top = height - tileHeight;
    const top_colour = lit(GROUND[ground].top, moment, false);
    const edge_colour = lit(GROUND[ground].edge, moment, false);
    for (let y = 0; y < tileHeight; y++) {
        const half = (y < tileHeight / 2 ? y + 1 : tileHeight - y) * (tile / tileHeight);
        for (let x = Math.ceil(centreX - half); x <= Math.floor(centreX + half); x++) {
            const edge = y >= tileHeight / 2 && Math.abs(x - centreX) > half - 2;
            put(x, top + y, edge ? edge_colour : top_colour);
        }
    }

    const left = Math.round((width - art.width) / 2);
    const foot = top + Math.floor(tileHeight / 2) + 1;
    art.cells.forEach((cell, index) => {
        if (cell === null) return;
        const x = index % art.width;
        const y = Math.floor(index / art.width);
        put(left + x, foot - art.height + y, lit(cell, moment, glow.has(cell.toLowerCase())));
    });

    return { width, height, data };
}

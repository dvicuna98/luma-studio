/**
 * Turning a picture into a sprite: where it sits in the sprite's frame, and how its colours are reduced.
 *
 * The functions here work on plain RGBA bytes, so they run the same in the browser and in tests. Reading
 * the file and scaling it down is left to a canvas, in the import dialog.
 */
import type { Artwork, Cell } from './artwork';
import { adjust, distance, nearest, parseHex, toHex, type Adjustment, type Rgb } from './colour';

/** `contain` shows the whole picture, `cover` fills the frame and crops, `stretch` ignores proportions. */
export type Fit = 'contain' | 'cover' | 'stretch';

export interface Framing {
    fit: Fit;
    /** 1 keeps the size `fit` gives; larger zooms in. */
    zoom: number;
    /** How far the picture is moved from the centre, in sprite pixels. */
    offsetX: number;
    offsetY: number;
}

export interface Placement {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface Reduction {
    /** Colours to snap to, or null to pick the picture's own. */
    palette: readonly string[] | null;
    /** How many colours to pick when there is no palette. */
    colours: number;
    /** Spreads the rounding error to neighbouring cells, which fakes more shades with dots. */
    dither: boolean;
    /** Cells less opaque than this, from 0 to 255, become see-through. */
    alphaThreshold: number;
    adjustment: Adjustment;
}

/** Where to draw a picture of `sourceWidth` by `sourceHeight` inside a frame, in frame pixels. */
export function place(
    sourceWidth: number,
    sourceHeight: number,
    frameWidth: number,
    frameHeight: number,
    { fit, zoom, offsetX, offsetY }: Framing,
): Placement {
    const scaleX = frameWidth / sourceWidth;
    const scaleY = frameHeight / sourceHeight;
    const uniform = fit === 'contain' ? Math.min(scaleX, scaleY) : Math.max(scaleX, scaleY);
    const width = sourceWidth * (fit === 'stretch' ? scaleX : uniform) * zoom;
    const height = sourceHeight * (fit === 'stretch' ? scaleY : uniform) * zoom;

    return {
        x: (frameWidth - width) / 2 + offsetX,
        y: (frameHeight - height) / 2 + offsetY,
        width,
        height,
    };
}

/**
 * Makes see-through the plain background around a picture's subject: everything reachable from the edges
 * that looks like the first colour met there. Cells that are already see-through, such as the bands a
 * picture shown whole leaves empty, are passed through. `tolerance` runs from 0 (exact colour) to 1.
 */
export function removeBackground(
    rgba: Uint8ClampedArray,
    width: number,
    height: number,
    tolerance: number,
): Uint8ClampedArray {
    const result = new Uint8ClampedArray(rgba);
    const limit = tolerance * tolerance * 195_075 * 3;
    const visited = new Uint8Array(width * height);
    const colourAt = (index: number): Rgb => [rgba[index * 4], rgba[index * 4 + 1], rgba[index * 4 + 2]];
    const isClear = (index: number) => rgba[index * 4 + 3] < 8;
    const pending: number[] = [];
    let background: Rgb | null = null;

    const visit = (index: number) => {
        if (visited[index] === 1) return;

        if (!isClear(index)) {
            background ??= colourAt(index);
            if (distance(colourAt(index), background) > limit) return;
        }

        visited[index] = 1;
        pending.push(index);
    };

    for (let x = 0; x < width; x++) {
        visit(x);
        visit((height - 1) * width + x);
    }
    for (let y = 0; y < height; y++) {
        visit(y * width);
        visit(y * width + width - 1);
    }

    while (pending.length > 0) {
        const index = pending.pop() as number;
        const column = index % width;
        result[index * 4 + 3] = 0;

        if (column > 0) visit(index - 1);
        if (column < width - 1) visit(index + 1);
        if (index >= width) visit(index - width);
        if (index < width * (height - 1)) visit(index + width);
    }

    return result;
}

/** Picks up to `count` colours that stand for a set of colours, by splitting it along its widest channel. */
export function medianCut(colours: readonly Rgb[], count: number): Rgb[] {
    if (colours.length === 0) return [];

    let boxes: Rgb[][] = [[...colours]];

    while (boxes.length < count) {
        const widest = boxes
            .map((box, index) => ({ index, ...spread(box) }))
            .filter(({ index }) => boxes[index].length > 1)
            .sort((a, b) => b.range - a.range)[0];
        if (widest === undefined || widest.range === 0) break;

        const box = [...boxes[widest.index]].sort((a, b) => a[widest.channel] - b[widest.channel]);
        const middle = Math.floor(box.length / 2);

        boxes = [
            ...boxes.slice(0, widest.index),
            box.slice(0, middle),
            box.slice(middle),
            ...boxes.slice(widest.index + 1),
        ];
    }

    return boxes.map(average);
}

/** Reduces RGBA bytes of a sprite's size to a drawing. */
export function reduce(rgba: Uint8ClampedArray, width: number, height: number, options: Reduction): Artwork {
    const total = width * height;
    const opaque = new Uint8Array(total);
    const colours = new Float32Array(total * 3);

    for (let index = 0; index < total; index++) {
        if (rgba[index * 4 + 3] < Math.max(1, options.alphaThreshold)) continue;

        const adjusted = parseHex(
            adjust(toHex(rgba[index * 4], rgba[index * 4 + 1], rgba[index * 4 + 2]), options.adjustment),
        );
        opaque[index] = 1;
        colours.set(adjusted, index * 3);
    }

    const palette = paletteFor(colours, opaque, options);
    const cells: Cell[] = Array.from<Cell>({ length: total }).fill(null);
    if (palette.length === 0) return { width, height, cells };

    const names = palette.map(([red, green, blue]) => toHex(red, green, blue));

    for (let index = 0; index < total; index++) {
        if (opaque[index] === 0) continue;

        const wanted: Rgb = [colours[index * 3], colours[index * 3 + 1], colours[index * 3 + 2]];
        const chosen = nearest(palette, wanted);
        cells[index] = names[chosen];

        if (options.dither) spreadError(colours, opaque, width, height, index, wanted, palette[chosen]);
    }

    return { width, height, cells };
}

function paletteFor(colours: Float32Array, opaque: Uint8Array, options: Reduction): Rgb[] {
    if (options.palette !== null) return options.palette.map(parseHex);

    const present: Rgb[] = [];
    opaque.forEach((value, index) => {
        if (value === 1) present.push([colours[index * 3], colours[index * 3 + 1], colours[index * 3 + 2]]);
    });

    return medianCut(present, options.colours);
}

/** Floyd–Steinberg: hands the difference between the wanted and the chosen colour to the cells still to come. */
function spreadError(
    colours: Float32Array,
    opaque: Uint8Array,
    width: number,
    height: number,
    index: number,
    wanted: Rgb,
    chosen: Rgb,
): void {
    const x = index % width;
    const y = Math.floor(index / width);
    const shares: [number, number, number][] = [
        [1, 0, 7 / 16],
        [-1, 1, 3 / 16],
        [0, 1, 5 / 16],
        [1, 1, 1 / 16],
    ];

    for (const [dx, dy, share] of shares) {
        const targetX = x + dx;
        const targetY = y + dy;
        if (targetX < 0 || targetX >= width || targetY >= height) continue;

        const target = targetY * width + targetX;
        if (opaque[target] === 0) continue;

        for (let channel = 0; channel < 3; channel++) {
            colours[target * 3 + channel] += (wanted[channel] - chosen[channel]) * share;
        }
    }
}

function spread(box: readonly Rgb[]): { channel: 0 | 1 | 2; range: number } {
    let best: { channel: 0 | 1 | 2; range: number } = { channel: 0, range: -1 };

    for (const channel of [0, 1, 2] as const) {
        let min = 255;
        let max = 0;
        for (const colour of box) {
            min = Math.min(min, colour[channel]);
            max = Math.max(max, colour[channel]);
        }
        if (max - min > best.range) best = { channel, range: max - min };
    }

    return best;
}

function average(box: readonly Rgb[]): Rgb {
    const sum = [0, 0, 0];

    for (const colour of box) {
        sum[0] += colour[0];
        sum[1] += colour[1];
        sum[2] += colour[2];
    }

    return [Math.round(sum[0] / box.length), Math.round(sum[1] / box.length), Math.round(sum[2] / box.length)];
}

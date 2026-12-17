/**
 * A landscape for the launcher's point of view scene: its size, the map that says how far each pixel is and what
 * it is (`docs/content-packs.md` in LUMA), and what the editor paints that map with.
 *
 * The functions here work on plain bytes, so they run the same in the browser and in tests.
 */
import type { Rgb } from './colour';
import { msg } from '@/lib/i18n';

export const WIDTH = 360;
export const HEIGHT = 540;
export const PIXELS = WIDTH * HEIGHT;

/** The row whoever sits there sits on, and the column of their middle. */
export const LEDGE = 400;
export const SEAT = 262;

/** The rows the strip across the home screen shows. */
export const STRIP = { from: 200, to: 440 } as const;

/** How far a pixel is, from the sky to the ledge, and the colour the editor tints it. */
export const PLANES: readonly { label: string; tint: Rgb }[] = [
    { label: msg('Sky'), tint: [72, 98, 220] },
    { label: msg('Clouds'), tint: [150, 200, 250] },
    { label: msg('Far away'), tint: [70, 190, 180] },
    { label: msg('In the middle'), tint: [120, 200, 70] },
    { label: msg('Near'), tint: [245, 190, 50] },
    { label: msg('The ledge'), tint: [235, 90, 70] },
];

export const SKY = 0;
export const CLOUDS = 1;
export const FAR = 2;
export const MIDDLE = 3;
export const NEAR = 4;
export const NEAREST = 5;

export const NOTHING = 0;
export const STAR = 1;
export const LIGHT = 2;

/** What a pixel is, by the mark the launcher reads, and the colour the editor tints it. */
export const MARKS: readonly { value: number; label: string; tint: Rgb | null }[] = [
    { value: NOTHING, label: msg('Nothing that moves'), tint: null },
    { value: STAR, label: msg('Star'), tint: [255, 255, 255] },
    { value: LIGHT, label: msg('Small light'), tint: [255, 190, 60] },
    { value: 7, label: msg('Still water'), tint: [70, 150, 255] },
    { value: 6, label: msg('Falling water'), tint: [130, 240, 255] },
    { value: 8, label: msg('Leaves'), tint: [110, 230, 90] },
];

const PLANE_STEP = 51;
const MARK_STEP = 28;

/** How far and what each pixel is, a byte of each per pixel. */
export interface LandscapeMap {
    planes: Uint8Array;
    marks: Uint8Array;
}

export function emptyMap(): LandscapeMap {
    return { planes: new Uint8Array(PIXELS), marks: new Uint8Array(PIXELS) };
}

/** The map as the picture the launcher reads. */
export function encodeMap({ planes, marks }: LandscapeMap): Uint8ClampedArray<ArrayBuffer> {
    const rgba = new Uint8ClampedArray(PIXELS * 4);
    for (let at = 0; at < PIXELS; at++) {
        rgba[at * 4] = planes[at] * PLANE_STEP;
        rgba[at * 4 + 1] = marks[at] * MARK_STEP;
        rgba[at * 4 + 3] = 255;
    }
    return rgba;
}

export function decodeMap(rgba: Uint8ClampedArray): LandscapeMap {
    const map = emptyMap();
    for (let at = 0; at < PIXELS; at++) {
        map.planes[at] = Math.min(NEAREST, Math.round(rgba[at * 4] / PLANE_STEP));
        map.marks[at] = Math.round(rgba[at * 4 + 1] / MARK_STEP);
    }
    return map;
}

/** How far apart two colours look. */
export function apart(a: Rgb, b: Rgb): number {
    return 2 * (a[0] - b[0]) ** 2 + 4 * (a[1] - b[1]) ** 2 + 3 * (a[2] - b[2]) ** 2;
}

/** Every pixel reached from `start` through neighbours that `joins` lets in, marked with a 1. */
export function reach(start: Iterable<number>, joins: (from: number, to: number) => boolean): Uint8Array {
    const reached = new Uint8Array(PIXELS);
    const pending: number[] = [];
    for (const at of start) {
        if (reached[at]) continue;
        reached[at] = 1;
        pending.push(at);
    }
    while (pending.length > 0) {
        const at = pending.pop() as number;
        const x = at % WIDTH;
        const visit = (to: number) => {
            if (reached[to] || !joins(at, to)) return;
            reached[to] = 1;
            pending.push(to);
        };
        if (x > 0) visit(at - 1);
        if (x < WIDTH - 1) visit(at + 1);
        if (at >= WIDTH) visit(at - WIDTH);
        if (at < PIXELS - WIDTH) visit(at + WIDTH);
    }
    return reached;
}

export function listOf(flags: Uint8Array): number[] {
    const found: number[] = [];
    flags.forEach((flag, at) => {
        if (flag) found.push(at);
    });
    return found;
}

/** The pixels of one area of the picture: those around `start` whose colour is within `tolerance`, 0 to 1, of it. */
export function areaAround(rgba: Uint8ClampedArray, start: number, tolerance: number): number[] {
    const colourAt = (at: number): Rgb => [rgba[at * 4], rgba[at * 4 + 1], rgba[at * 4 + 2]];
    const wanted = colourAt(start);
    const limit = tolerance ** 2 * apart([0, 0, 0], [255, 255, 255]);

    return listOf(reach([start], (_, to) => apart(colourAt(to), wanted) <= limit));
}

/** The pixels a round brush `size` across touches on its way between two places. */
export function brushStroke(from: readonly [number, number], to: readonly [number, number], size: number): number[] {
    const radius = size / 2;
    const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / Math.max(0.5, radius / 2)));
    const touched = new Set<number>();
    for (let step = 0; step <= steps; step++) {
        const centreX = from[0] + ((to[0] - from[0]) * step) / steps + 0.5;
        const centreY = from[1] + ((to[1] - from[1]) * step) / steps + 0.5;
        touched.add(placeAt(Math.floor(centreX), Math.floor(centreY)));
        if (size <= 1) continue;
        for (let y = Math.max(0, Math.floor(centreY - radius)); y <= Math.min(HEIGHT - 1, centreY + radius); y++) {
            for (let x = Math.max(0, Math.floor(centreX - radius)); x <= Math.min(WIDTH - 1, centreX + radius); x++) {
                if (Math.hypot(x + 0.5 - centreX, y + 0.5 - centreY) <= radius) touched.add(y * WIDTH + x);
            }
        }
    }
    return [...touched];
}

function placeAt(x: number, y: number): number {
    return Math.min(HEIGHT - 1, Math.max(0, y)) * WIDTH + Math.min(WIDTH - 1, Math.max(0, x));
}

/** The pixels of the box between two corners. */
export function boxBetween(a: readonly [number, number], b: readonly [number, number]): number[] {
    const [left, right] = [Math.max(0, Math.min(a[0], b[0])), Math.min(WIDTH - 1, Math.max(a[0], b[0]))];
    const [top, bottom] = [Math.max(0, Math.min(a[1], b[1])), Math.min(HEIGHT - 1, Math.max(a[1], b[1]))];
    const found: number[] = [];
    for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) found.push(y * WIDTH + x);

    return found;
}

/** The map laid over the picture as see-through colour: each pixel's distance, or what it is. */
export function tintOf(map: LandscapeMap, layer: 'planes' | 'marks'): Uint8ClampedArray<ArrayBuffer> {
    const rgba = new Uint8ClampedArray(PIXELS * 4);
    for (let at = 0; at < PIXELS; at++) {
        const tint =
            layer === 'planes'
                ? PLANES[map.planes[at]]?.tint
                : MARKS.find((mark) => mark.value === map.marks[at])?.tint;
        if (!tint) continue;
        rgba[at * 4] = tint[0];
        rgba[at * 4 + 1] = tint[1];
        rgba[at * 4 + 2] = tint[2];
        rgba[at * 4 + 3] = layer === 'planes' ? 120 : 210;
    }
    return rgba;
}

/** A key for a thing called `name` that none of `taken` has: its letters and numbers, joined by hyphens. */
export function keyFor(name: string, taken: readonly string[]): string {
    const plain = name
        .normalize('NFD')
        .replace(/\p{M}/gu, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .slice(0, 21)
        .replace(/^-+|-+$/g, '');
    const base = plain.length >= 2 ? plain : 'landscape';
    let key = base;
    for (let number = 2; taken.includes(key); number++) key = `${base}-${number}`;

    return key;
}

/**
 * Turning any picture into a landscape: its framing, its colours, a ledge to sit on, the dark it sinks into, and a
 * first guess of its map. The functions here work on plain bytes, so they run the same in the browser and in tests.
 */
import type { Rgb } from './colour';
import { medianCut } from './importImage';
import {
    apart,
    CLOUDS,
    emptyMap,
    FAR,
    HEIGHT,
    LEDGE,
    LIGHT,
    listOf,
    MIDDLE,
    NEAR,
    NEAREST,
    NOTHING,
    PIXELS,
    reach,
    SEAT,
    SKY,
    STAR,
    WIDTH,
    type LandscapeMap,
} from './landscape';
import { msg } from '@/lib/i18n';

/** Where a landscape starts to sink into the launcher's dark, over how many rows, and that dark. */
export const FOOT: { from: number; rows: number; colour: Rgb } = { from: 418, rows: 80, colour: [0x10, 0x0c, 0x26] };

/** The most colours the launcher keeps of a landscape. */
export const MAX_COLOURS = 160;

/** The colours a ledge and the dark under it take of those. */
const KEPT_FOR_LEDGE = 8;

export interface Picture {
    width: number;
    height: number;
    rgba: Uint8ClampedArray;
}

/** The part of a picture that is kept: `zoom` 1 takes as much as fits, and `x` and `y`, 0 to 1, slide over the rest. */
export interface Crop {
    zoom: number;
    x: number;
    y: number;
}

export function cropOf(width: number, height: number, { zoom, x, y }: Crop) {
    const scale = Math.min(width / WIDTH, height / HEIGHT) / Math.max(1, zoom);
    const kept = { width: WIDTH * scale, height: HEIGHT * scale };

    return { x: (width - kept.width) * x, y: (height - kept.height) * y, ...kept };
}

/**
 * The kept part of `source` at a landscape's size, in blocks of `block` pixels. A larger picture is averaged down;
 * a smaller one keeps its hard pixels.
 */
export function resample(source: Picture, crop: Crop, block = 1): Uint8ClampedArray<ArrayBuffer> {
    const kept = cropOf(source.width, source.height, crop);
    const step = (kept.width / WIDTH) * block;
    const out = new Uint8ClampedArray(PIXELS * 4);

    for (let y = 0; y < HEIGHT; y += block) {
        const top = Math.min(source.height - 1, Math.floor(kept.y + (y / block) * step));
        const bottom = Math.min(source.height, Math.max(top + 1, Math.floor(kept.y + (y / block + 1) * step)));
        for (let x = 0; x < WIDTH; x += block) {
            const left = Math.min(source.width - 1, Math.floor(kept.x + (x / block) * step));
            const right = Math.min(source.width, Math.max(left + 1, Math.floor(kept.x + (x / block + 1) * step)));
            const colour = meanOf(source, left, top, right, bottom);
            for (let row = y; row < Math.min(HEIGHT, y + block); row++) {
                for (let column = x; column < Math.min(WIDTH, x + block); column++) {
                    const at = (row * WIDTH + column) * 4;
                    out.set(colour, at);
                    out[at + 3] = 255;
                }
            }
        }
    }
    return out;
}

type Sum = [number, number, number];

/** The mean colour of a part of a picture. What is see-through shows the launcher's dark behind it. */
function meanOf({ width, rgba }: Picture, left: number, top: number, right: number, bottom: number): Rgb {
    const sum: Sum = [0, 0, 0];
    for (let y = top; y < bottom; y++) {
        for (let x = left; x < right; x++) {
            const at = (y * width + x) * 4;
            const alpha = rgba[at + 3] / 255;
            for (const channel of [0, 1, 2] as const)
                sum[channel] += rgba[at + channel] * alpha + FOOT.colour[channel] * (1 - alpha);
        }
    }
    const count = (bottom - top) * (right - left);

    return [sum[0] / count, sum[1] / count, sum[2] / count];
}

/** How far apart, in steps of a channel, two pixels of one shade are pushed to mix the colours around it. */
const DITHER = 14;

/**
 * The picture in at most `count` colours. One that has no more already is left as it is. With `dither` a shade
 * between two colours is mixed from dots of both, so a sky keeps its gradient instead of falling into bands.
 */
export function fewerColours(rgba: Uint8ClampedArray, count: number, dither = false): Uint8ClampedArray<ArrayBuffer> {
    const present = new Set<number>();
    for (let at = 0; at < rgba.length && present.size <= count; at += 4)
        present.add((rgba[at] << 16) | (rgba[at + 1] << 8) | rgba[at + 2]);
    if (present.size <= count) return new Uint8ClampedArray(rgba);

    // Colours closer than eight steps a channel count as one, which keeps this quick on a photo.
    const bucketOf = (at: number) => ((rgba[at] >> 3) << 10) | ((rgba[at + 1] >> 3) << 5) | (rgba[at + 2] >> 3);
    const sums = new Map<number, { colour: Sum; pixels: number }>();
    for (let at = 0; at < rgba.length; at += 4) {
        const bucket = bucketOf(at);
        const sum = sums.get(bucket) ?? { colour: [0, 0, 0] as Sum, pixels: 0 };
        for (const channel of [0, 1, 2] as const) sum.colour[channel] += rgba[at + channel];
        sum.pixels++;
        sums.set(bucket, sum);
    }
    const means = [...sums].map(([bucket, { colour, pixels }]) => ({
        bucket,
        colour: [colour[0] / pixels, colour[1] / pixels, colour[2] / pixels] as Rgb,
    }));
    const palette = medianCut(
        means.map((mean) => mean.colour),
        count,
    );
    const chosen = new Map(means.map(({ bucket, colour }) => [bucket, closest(palette, colour)]));

    const out = new Uint8ClampedArray(rgba.length);
    for (let at = 0; at < rgba.length; at += 4) {
        let bucket = bucketOf(at);
        if (dither) {
            const pixel = at / 4;
            const push = Math.round((threshold(pixel % WIDTH, Math.floor(pixel / WIDTH)) - 0.5) * DITHER);
            const pushed: Rgb = [rgba[at] + push, rgba[at + 1] + push, rgba[at + 2] + push];
            const [red, green, blue] = pushed.map((value) => Math.min(255, Math.max(0, value)) >> 3);
            bucket = (red << 10) | (green << 5) | blue;
            if (!chosen.has(bucket)) chosen.set(bucket, closest(palette, pushed));
        }
        out.set(chosen.get(bucket) ?? palette[0], at);
        out[at + 3] = 255;
    }
    return out;
}

function closest(palette: readonly Rgb[], colour: Rgb): Rgb {
    return palette.reduce((best, each) => (apart(each, colour) < apart(best, colour) ? each : best), palette[0]);
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** From which share of the second of two colours on the pixel at (`x`, `y`) takes it. */
function threshold(x: number, y: number): number {
    return (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
}

/** Whether the pixel at (`x`, `y`) takes the second of two colours mixed by `share`, 0 to 1. */
function dithered(x: number, y: number, share: number): boolean {
    return share > threshold(x, y);
}

/** A number from 0 to 1 that is always the same for the same place. */
export function hash(x: number, y: number, seed = 0): number {
    let value = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 974711);
    value = Math.imul(value ^ (value >>> 13), 1274126177);

    return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

function noise(x: number, y: number, seed: number): number {
    const [column, row] = [Math.floor(x), Math.floor(y)];
    const smooth = (t: number) => t * t * (3 - 2 * t);
    const [across, down] = [smooth(x - column), smooth(y - row)];
    const top = hash(column, row, seed) * (1 - across) + hash(column + 1, row, seed) * across;
    const low = hash(column, row + 1, seed) * (1 - across) + hash(column + 1, row + 1, seed) * across;

    return top * (1 - down) + low * down;
}

export type Ledge = 'none' | 'stone' | 'wood' | 'grass';

export const LEDGES: readonly { value: Ledge; label: string }[] = [
    { value: 'stone', label: msg('Stone wall') },
    { value: 'wood', label: msg('Wooden planks') },
    { value: 'grass', label: msg('Grassy ground') },
    { value: 'none', label: msg('The picture as it is') },
];

const OWN_COLOUR: Record<Ledge, Rgb> = {
    none: [0, 0, 0],
    stone: [86, 78, 112],
    wood: [112, 74, 52],
    grass: [58, 96, 58],
};

/** The steps from dark to light a ledge is painted in, tinged with the colours of the picture just above it. */
function ledgeRamp(rgba: Uint8ClampedArray, ledge: Ledge): Rgb[] {
    const above = meanOf({ width: WIDTH, height: HEIGHT, rgba }, 0, LEDGE - 60, WIDTH, LEDGE);
    const bright = Math.min(1.5, 0.55 + Math.max(40, (above[0] + above[1] + above[2]) / 3) / 160);
    const body = OWN_COLOUR[ledge].map((value, channel) => value * 0.6 + above[channel] * 0.4);

    return [0.18, 0.34, 0.52, 0.74, 1, 1.32].map((step) => {
        const [red, green, blue] = body.map((value) => Math.round(Math.min(245, value * step * bright + 6)));
        return [red, green, blue];
    });
}

/** How light each kind of ledge is at (`x`, `y`), counted from its top: 0 its darkest step, 1 its lightest. */
const LIGHT_ON: Record<Ledge, (x: number, y: number) => number> = {
    none: () => 0,
    stone: (x, y) => {
        const course = Math.floor(y / 17);
        const along = x + course * 23;
        const [u, v] = [along % 46, y % 17];
        const joint = u === 0 || (v === 0 && course > 0);
        const rough = noise(x / 5, y / 4, 73) * 0.6 + noise(x / 2, y / 2, 74) * 0.4;
        const own = (hash(Math.floor(along / 46), course, 72) - 0.5) * 0.18;

        return (y < 3 ? 0.78 : 0.46) + own + (rough - 0.5) * 0.34 + (u === 1 || v === 1 ? 0.1 : 0) - (joint ? 0.4 : 0);
    },
    wood: (x, y) => {
        const plank = Math.floor(y / 14);
        const v = y % 14;
        const grain = noise(x / 26 + plank * 9, y / 1.6, 81) * 0.7 + noise(x / 7, y, 82) * 0.3;
        const nail = v === 4 && (x + plank * 60) % 120 < 2;
        const own = (hash(plank, 1, 83) - 0.5) * 0.16;

        return (v === 0 ? 0.86 : 0.5) + own + (grain - 0.5) * 0.44 - (v >= 12 ? 0.42 : 0) - (nail ? 0.4 : 0);
    },
    grass: (x, y) => {
        const turf = 6 + noise(x / 7, 1, 91) * 8;
        const lumps = noise(x / 9, y / 6, 92) * 0.6 + noise(x / 3, y / 3, 93) * 0.4;

        return y < turf ? 0.8 - (y / turf) * 0.3 + (lumps - 0.5) * 0.3 : 0.28 + (lumps - 0.5) * 0.36;
    },
};

/** Paints a ledge from the row whoever sits there sits on down. */
export function paintLedge(rgba: Uint8ClampedArray, ledge: Ledge): void {
    if (ledge === 'none') return;
    const ramp = ledgeRamp(rgba, ledge);
    const put = (x: number, y: number, light: number) => {
        if (x < 0 || x >= WIDTH) return;
        const at = Math.max(0, Math.min(0.999, light)) * (ramp.length - 1);
        rgba.set(ramp[Math.floor(at) + (dithered(x, y, at % 1) ? 1 : 0)], (y * WIDTH + x) * 4);
    };
    for (let y = LEDGE; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) put(x, y, LIGHT_ON[ledge](x, y - LEDGE));
    }
    if (ledge !== 'grass') return;

    for (let blade = 0; blade < 260; blade++) {
        const x = Math.floor(hash(blade, 1) * WIDTH);
        // Short where somebody sits.
        const seat = Math.abs(x - SEAT) < 40;
        const tall = Math.round((seat ? 2 : 4) + hash(blade, 2) * (seat ? 2 : 7));
        const lean = hash(blade, 3) * 4 - 2;
        for (let up = 0; up < tall; up++)
            put(Math.round(x + (up / tall) * lean), LEDGE - 1 - up, 0.35 + (up / tall) * 0.6);
    }
}

/** Lets the foot of the picture sink into the launcher's dark, as the launcher itself would. */
export function sinkFoot(rgba: Uint8ClampedArray): void {
    for (let y = FOOT.from; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
            if (dithered(x, y, (y - FOOT.from) / FOOT.rows)) rgba.set(FOOT.colour, (y * WIDTH + x) * 4);
        }
    }
}

export interface Preparation {
    crop: Crop;
    /** How many pixels a side each block of the picture is. */
    block: number;
    colours: number;
    /** Whether shades between two colours are mixed from dots of both. */
    dither: boolean;
    ledge: Ledge;
}

export const PREPARATION: Preparation = {
    crop: { zoom: 1, x: 0.5, y: 0.5 },
    block: 1,
    colours: 96,
    dither: true,
    ledge: 'stone',
};

/** `source` as a landscape's picture. */
export function prepare(
    source: Picture,
    { crop, block, colours, dither, ledge }: Preparation,
): Uint8ClampedArray<ArrayBuffer> {
    const own = Math.min(colours, MAX_COLOURS - KEPT_FOR_LEDGE);
    // Larger blocks stay whole: dots would break them up.
    const rgba = fewerColours(resample(source, crop, block), own, dither && block === 1);
    paintLedge(rgba, ledge);
    sinkFoot(rgba);

    return rgba;
}

/** The picture blurred a little, so dots of dithering count as the shade they make. */
function softened(rgba: Uint8ClampedArray): Float32Array {
    const soft = new Float32Array(PIXELS * 3);
    const picture = { width: WIDTH, height: HEIGHT, rgba };
    for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
            const [left, top] = [Math.max(0, x - 2), Math.max(0, y - 2)];
            soft.set(meanOf(picture, left, top, Math.min(WIDTH, x + 3), Math.min(HEIGHT, y + 3)), (y * WIDTH + x) * 3);
        }
    }
    return soft;
}

/** How much the softened picture may change over four pixels and still be the same sky. */
const SKY_CHANGE = 26;

/** How far from the colour of the sky beside it a pixel by its edge may be and still be sky. */
const SKY_EDGE = 20;

/** How far from the sky's own colour at its height a pixel may be and still be sky: a glow passes, a hill does not. */
const SKY_RANGE = 34;

/** How many rows in a row a column may be something else, as a cloud, before what is under it is no longer sky. */
const SKY_GAP = 45;

/** How near the sky's own colour it has to be to be sky after more than those, as it is under a branch. */
const SKY_AGAIN = 12;

/** How far from the sky's trend a pixel's own change from row to row may be and still follow it. */
const SKY_TREND = 0.35;

/** How far the colour of a hill may wander on its way up to its top. */
const HILL_RANGE = 9;

/**
 * Takes out of `sky` what only looked like it where it met it. The sky's colour is followed from row to row along
 * its gradient, so a hill of the colour the sky has at its top parts from it further down; under a hill there is no
 * more sky, and the hill reaches up as far as its colour does.
 */
function withoutHills(sky: Uint8Array, soft: Float32Array): void {
    const off = (a: readonly number[], b: readonly number[]) =>
        Math.max(...a.map((value, i) => Math.abs(value - b[i])));
    const colourAt = (x: number, y: number) => {
        const at = (Math.min(LEDGE, Math.max(0, y)) * WIDTH + x) * 3;
        return [soft[at], soft[at + 1], soft[at + 2]];
    };
    const changeAt = (x: number, y: number) => {
        const [above, below] = [colourAt(x, y - 6), colourAt(x, y + 6)];
        return below.map((value, i) => (value - above[i]) / (Math.min(y, 6) + 6));
    };
    const middle = (rows: number[][]) =>
        [0, 1, 2].map((i) => rows.map((row) => row[i]).sort((a, b) => a - b)[rows.length >> 1]);

    const columns = Array.from({ length: WIDTH }, (_, x) => x);
    const lastSeen = new Int16Array(WIDTH);
    const start = columns.filter((x) => sky[x]);
    if (start.length === 0) return;
    let own = middle(start.map((x) => colourAt(x, 0)));
    let trend = middle(start.map((x) => changeAt(x, 0)));

    for (let y = 0; y < LEDGE; y++) {
        const alike = columns.filter((x) => {
            const range = y - lastSeen[x] <= SKY_GAP ? SKY_RANGE : SKY_AGAIN;

            return sky[y * WIDTH + x] && off(colourAt(x, y), own) <= range;
        });
        // Those that change as the sky has been changing say where it goes on to.
        const following = alike.filter((x) => off(changeAt(x, y), trend) <= SKY_TREND);
        if (following.length >= 8) {
            own = middle(following.map((x) => colourAt(x, y)));
            const change = middle(following.map((x) => changeAt(x, y)));
            trend = trend.map((value, i) => value * 0.9 + change[i] * 0.1);
        }
        own = own.map((value, i) => value + trend[i]);

        const kept = new Set(alike);
        for (const x of columns) {
            if (kept.has(x)) lastSeen[x] = y;
            else sky[y * WIDTH + x] = 0;
        }
    }

    for (const x of columns) {
        const top = lastSeen[x] + 1;
        if (top >= LEDGE) continue;
        const hill = colourAt(x, top + 4);
        for (let y = top; y > 0 && off(colourAt(x, y), hill) <= HILL_RANGE; y--) sky[y * WIDTH + x] = 0;
    }
}

/** The sky: what is reached from the top without crossing an edge, and then up to the edges themselves. */
function skyOf(rgba: Uint8ClampedArray, soft: Float32Array): Uint8Array {
    const lowest = (LEDGE - 30) * WIDTH;
    const change = (a: number, b: number) =>
        Math.max(...[0, 1, 2].map((channel) => Math.abs(soft[a * 3 + channel] - soft[b * 3 + channel])));
    const calm = (at: number) => {
        const [x, y] = [at % WIDTH, Math.floor(at / WIDTH)];
        const across = change(y * WIDTH + Math.max(0, x - 2), y * WIDTH + Math.min(WIDTH - 1, x + 2));

        return across <= SKY_CHANGE && change(Math.max(0, y - 2) * WIDTH + x, (y + 2) * WIDTH + x) <= SKY_CHANGE;
    };
    const top = Array.from({ length: WIDTH }, (_, x) => x).filter(calm);
    const sky = reach(top, (_, to) => to < lowest && calm(to));
    withoutHills(sky, soft);

    let edge = listOf(sky);
    for (let round = 0; round < 5; round++) {
        const next: number[] = [];
        for (const at of edge) {
            const x = at % WIDTH;
            for (const to of [x > 0 ? at - 1 : at, x < WIDTH - 1 ? at + 1 : at, at - WIDTH, at + WIDTH]) {
                if (to < 0 || to >= lowest || sky[to]) continue;
                const off = [0, 1, 2].map((channel) => Math.abs(rgba[to * 4 + channel] - rgba[at * 4 + channel]));
                if (Math.max(...off) > SKY_EDGE) continue;
                sky[to] = 1;
                next.push(to);
            }
        }
        edge = next;
    }
    return sky;
}

/** The largest speck in the sky that is taken for a star, the smallest shape for a cloud, the largest glow for a window. */
const STAR_SIZE = 12;
const CLOUD_SIZE = 96;
const LIGHT_SIZE = 90;

/** How light a colour is to the eye, 0 to 255. */
export const lightOf = ([red, green, blue]: readonly number[]): number => red * 0.3 + green * 0.59 + blue * 0.11;

/** How light the sky of a day is at least. */
const DAYLIGHT = 105;

/** Whether a picture looks painted by day: its sky is light, or all that is not foot where none of it is sky. */
export function looksByDay(rgba: Uint8ClampedArray, planes: Uint8Array): boolean {
    const anySky = planes.includes(SKY);
    let [light, pixels] = [0, 0];
    for (let at = 0; at < FOOT.from * WIDTH; at++) {
        if (anySky && planes[at] !== SKY) continue;
        light += lightOf([rgba[at * 4], rgba[at * 4 + 1], rgba[at * 4 + 2]]);
        pixels++;
    }
    return light / pixels >= DAYLIGHT;
}

/**
 * A first guess of a picture's map, for its creator to correct: what is reached from the top without a sudden
 * change is sky, specks in it are stars unless it is by day, and what floats in it clouds; the rest is nearer the lower it stands, down to
 * the ledge; small warm glows are windows.
 */
export function guessMap(rgba: Uint8ClampedArray): LandscapeMap {
    const map = emptyMap();
    const soft = softened(rgba);
    const sky = skyOf(rgba, soft);
    const ground = reach(
        Array.from({ length: WIDTH }, (_, x) => LEDGE * WIDTH + x),
        (_, to) => !sky[to],
    );
    const skyline = Math.floor(ground.indexOf(1) / WIDTH);

    const afloat = new Uint8Array(PIXELS);
    for (let at = 0; at < PIXELS; at++) {
        const y = Math.floor(at / WIDTH);
        if (y >= LEDGE) map.planes[at] = NEAREST;
        else if (ground[at]) {
            const down = (y - skyline) / Math.max(1, LEDGE - skyline);
            map.planes[at] = down < 0.45 ? FAR : down < 0.8 ? MIDDLE : NEAR;
        } else if (!sky[at] && !afloat[at]) {
            const piece = listOf(reach([at], (_, to) => !sky[to] && !ground[to]));
            for (const each of piece) {
                afloat[each] = 1;
                if (piece.length >= CLOUD_SIZE) map.planes[each] = CLOUDS;
            }
        }
    }

    const light = (at: number) => rgba[at * 4] + rgba[at * 4 + 1] + rgba[at * 4 + 2];
    const lastStar = looksByDay(rgba, map.planes) ? 0 : (LEDGE - 1) * WIDTH;
    for (let at = 0; at < lastStar; at++) {
        if (map.planes[at] !== SKY || map.marks[at] !== NOTHING) continue;
        const around = soft[at * 3] + soft[at * 3 + 1] + soft[at * 3 + 2];
        const shines = (to: number) => map.planes[to] === SKY && light(to) > around + 120;
        if (shines(at)) for (const each of pieceOf(at, STAR_SIZE, shines)) map.marks[each] = STAR;
    }

    const glows = (at: number) => {
        const [red, green, blue] = [rgba[at * 4], rgba[at * 4 + 1], rgba[at * 4 + 2]];
        return map.planes[at] >= FAR && red > 200 && green > 120 && red - blue > 70 && red >= green;
    };
    for (let at = 0; at < LEDGE * WIDTH; at++) {
        if (map.marks[at] === NOTHING && glows(at))
            for (const each of pieceOf(at, LIGHT_SIZE, glows)) map.marks[each] = LIGHT;
    }
    return map;
}

/** The pixels joined to `start` that `belongs` takes; none once they are more than `limit`. */
function pieceOf(start: number, limit: number, belongs: (at: number) => boolean): number[] {
    const found = [start];
    const seen = new Set(found);
    for (let next = 0; next < found.length; next++) {
        if (found.length > limit) return [];
        const at = found[next];
        const x = at % WIDTH;
        for (const to of [x > 0 ? at - 1 : -1, x < WIDTH - 1 ? at + 1 : -1, at - WIDTH, at + WIDTH]) {
            if (to < 0 || to >= PIXELS || seen.has(to) || !belongs(to)) continue;
            seen.add(to);
            found.push(to);
        }
    }
    return found;
}

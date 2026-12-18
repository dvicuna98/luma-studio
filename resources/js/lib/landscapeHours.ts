/**
 * A landscape at its two hours, by day and by night: what each of them holds, and what the second one starts from.
 * Everything stands where it does in the first, so its map, and even its picture, need not be made from nothing.
 */
import type { Rgb } from './colour';
import { CLOUDS, FAR, HEIGHT, LIGHT, NEAREST, NOTHING, PIXELS, SKY, STAR, WIDTH, type LandscapeMap } from './landscape';
import { fewerColours, FOOT, hash, lightOf, MAX_COLOURS } from './landscapeArt';
import type { LandscapeAir, LandscapeMoon } from '@/types';

export interface LandscapeArt {
    picture: Uint8ClampedArray<ArrayBuffer>;
    map: LandscapeMap;
}

/** A landscape as it is at one time of day. */
export interface LandscapeHour {
    air: LandscapeAir;
    art: LandscapeArt;
}

/** Where a moon hangs before it is moved: clear of whoever sits there, on the page and on the strip. */
export const NEW_MOON: Omit<LandscapeMoon, 'style'> = { high: { x: 110, y: 90 }, low: { x: 110, y: 250 } };

/** What is in the air of a new hour: a moon by night, a thin light mist by day, and as much wind as in `beside`. */
export function newAir(byDay: boolean, beside: LandscapeAir): LandscapeAir {
    return byDay
        ? { moon: null, lamp: null, mist_rgb: '#c4d8e4', mist_percent: 70, leaves: beside.leaves }
        : {
              moon: { style: 'silver', ...NEW_MOON },
              lamp: beside.lamp,
              mist_rgb: '#6a76a8',
              mist_percent: 100,
              leaves: beside.leaves,
          };
}

/** What only its creator can have painted on a map: no guess finds water or leaves. */
const isPainted = (mark: number) => mark !== NOTHING && mark !== STAR && mark !== LIGHT;

/**
 * The map of a picture where everything stands as in another, whose map is `beside`: how far each part is, the water
 * and the leaves are as there, while the stars and the small lights are as `guessed` from the new picture.
 */
export function sameShapes(beside: LandscapeMap, guessed: LandscapeMap): LandscapeMap {
    return {
        planes: beside.planes.slice(),
        marks: guessed.marks.map((mark, at) => {
            if (isPainted(beside.marks[at])) return beside.marks[at];
            if (isPainted(mark)) return NOTHING;
            return mark === STAR && beside.planes[at] !== SKY ? NOTHING : mark;
        }),
    };
}

const eachChannel = (of: (channel: 0 | 1 | 2) => number): Rgb => [of(0), of(1), of(2)];

const mixed = (from: Rgb, to: Rgb, share: number): Rgb =>
    eachChannel((i) => from[i] + (to[i] - from[i]) * Math.min(1, Math.max(0, share)));

/** The sky and the clouds by night, from their darkest to their lightest. */
const NIGHT_SKY: [Rgb, Rgb] = [
    [8, 10, 32],
    [52, 62, 112],
];
const NIGHT_CLOUDS: [Rgb, Rgb] = [
    [24, 28, 60],
    [104, 112, 156],
];

/** What the moon leaves of a colour, and how much of the sky's own hazes it, from what is far to what is nearest. */
const MOONLIGHT: Rgb = [0.34, 0.42, 0.66];
const LEFT = [
    { light: 0.8, haze: 0.4 },
    { light: 0.76, haze: 0.16 },
    { light: 0.66, haze: 0.06 },
    { light: 0.72, haze: 0.02 },
];
const HAZE: Rgb = [34, 42, 84];

/** How much of its colour a thing keeps in the dark. */
const COLOURED = 0.5;

const LAMPLIGHT: [Rgb, Rgb] = [
    [214, 138, 62],
    [255, 222, 146],
];

/** Stars: the lowest row they come down to, how many of a hundred pixels at the top are one, and their colours. */
const STARS = { to: 300, share: 0.5, colours: [0xe2e8ff, 0x98a4d8] };

/** Over how many rows up and down the ground goes from one distance to the next, so a lake has no bands. */
const BLEND = 24;

/** How near each pixel of the ground is, from FAR up to NEAR and all between; the ledge, and what is no ground, as it is. */
function nearness(planes: Uint8Array): Float32Array {
    const near = Float32Array.from(planes);
    const isGround = (plane: number) => plane >= FAR && plane < NEAREST;
    for (let x = 0; x < WIDTH; x++) {
        let [sum, pixels] = [0, 0];
        const count = (y: number, times: 1 | -1) => {
            const plane = y >= 0 && y < HEIGHT ? planes[y * WIDTH + x] : SKY;
            if (!isGround(plane)) return;
            sum += plane * times;
            pixels += times;
        };
        for (let y = -BLEND; y < HEIGHT; y++) {
            count(y + BLEND, 1);
            count(y - BLEND - 1, -1);
            if (y >= 0 && isGround(planes[y * WIDTH + x])) near[y * WIDTH + x] = sum / pixels;
        }
    }

    return near;
}

/** The colour by night of something so near, as `nearness` has it. */
function byNight(colour: Rgb, near: number, isLight: boolean): Rgb {
    const grey = lightOf(colour);
    const light = grey / 255;
    if (isLight) return mixed(...LAMPLIGHT, light);
    if (near === SKY) return mixed(...NIGHT_SKY, light ** 2);
    if (near === CLOUDS) return mixed(...NIGHT_CLOUDS, light ** 2);

    const [from, to] = [LEFT[Math.floor(near) - FAR], LEFT[Math.ceil(near) - FAR]];
    const between = (of: 'light' | 'haze') => from[of] + (to[of] - from[of]) * (near % 1);
    const lit = eachChannel((i) => (grey + (colour[i] - grey) * COLOURED) * MOONLIGHT[i] * between('light'));

    return mixed(lit, HAZE, between('haze'));
}

/**
 * A landscape by day as it would be under the moon, to start its night from: every part darker and bluer, what is far
 * lost in haze, its small lights lit and stars in its sky.
 */
export function nightOf({ picture, map }: LandscapeArt): LandscapeArt {
    const night = new Uint8ClampedArray(PIXELS * 4);
    // The dark the launcher's apps stand on is the same at any hour.
    const isFoot = (at: number) =>
        at >= FOOT.from * WIDTH && FOOT.colour.every((value, channel) => picture[at * 4 + channel] === value);
    const near = nearness(map.planes);
    for (let at = 0; at < PIXELS; at++) {
        const colour: Rgb = [picture[at * 4], picture[at * 4 + 1], picture[at * 4 + 2]];
        night.set(isFoot(at) ? FOOT.colour : byNight(colour, near[at], map.marks[at] === LIGHT), at * 4);
        night[at * 4 + 3] = 255;
    }

    const rgba = fewerColours(night, MAX_COLOURS - STARS.colours.length - 1);
    const marks = map.marks.map((mark) => (mark === STAR ? NOTHING : mark));
    for (let at = 0; at < STARS.to * WIDTH; at++) {
        const [x, y] = [at % WIDTH, Math.floor(at / WIDTH)];
        const alone = [at, at - 1, at + 1, at - WIDTH, at + WIDTH].every(
            (beside) => (map.planes[beside] ?? SKY) === SKY,
        );
        if (!alone || hash(x, y, 7) * 100 > STARS.share * (1 - y / STARS.to)) continue;
        const colour = STARS.colours[hash(x, y, 8) > 0.35 ? 1 : 0];
        rgba.set([colour >> 16, (colour >> 8) & 255, colour & 255], at * 4);
        marks[at] = STAR;
    }
    for (let at = FOOT.from * WIDTH; at < HEIGHT * WIDTH; at++) if (isFoot(at)) rgba.set(FOOT.colour, at * 4);

    return { picture: rgba, map: { planes: map.planes.slice(), marks } };
}

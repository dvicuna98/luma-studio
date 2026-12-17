import { describe, expect, test } from 'vite-plus/test';
import {
    areaAround,
    boxBetween,
    brushStroke,
    CLOUDS,
    decodeMap,
    encodeMap,
    HEIGHT,
    keyFor,
    LEDGE,
    NEAREST,
    SKY,
    tintOf,
    WIDTH,
} from './landscape';
import {
    cropOf,
    fewerColours,
    FOOT,
    guessMap,
    LEDGES,
    MAX_COLOURS,
    prepare,
    PREPARATION,
    resample,
    type Picture,
} from './landscapeArt';
import { moodsOf } from './moods';

const at = (x: number, y: number) => y * WIDTH + x;

/** A picture of `width` by `height` whose colours `paint` gives. */
function painted(width: number, height: number, paint: (x: number, y: number) => readonly number[]): Picture {
    const rgba = new Uint8ClampedArray(width * height * 4);
    for (let y = 0; y < height; y++)
        for (let x = 0; x < width; x++) rgba.set([...paint(x, y), 255], (y * width + x) * 4);

    return { width, height, rgba };
}

function coloursOf(rgba: Uint8ClampedArray): number {
    const found = new Set<number>();
    for (let i = 0; i < rgba.length; i += 4) found.add((rgba[i] << 16) | (rgba[i + 1] << 8) | rgba[i + 2]);

    return found.size;
}

/** Night over hills: a sky that lightens downwards, a star, a cloud, a hill with a window and ground. */
const night = painted(WIDTH, HEIGHT, (x, y) => {
    if (x === 50 && y === 60) return [255, 250, 240];
    if (x >= 150 && x < 230 && y >= 100 && y < 120) return [190, 150, 190];
    if (x >= 100 && x < 106 && y >= 300 && y < 308) return [255, 200, 90];
    if (y >= 260 - 40 * Math.sin(x / 60)) return [20, 40, 30];
    return [20 + y / 8, 24 + y / 8, 70 + y / 4];
});

const rainbow = painted(WIDTH, HEIGHT, (x, y) => [x % 256, y % 256, (x * y) % 256]);

describe('the map', () => {
    test('goes into the picture the launcher reads and back', () => {
        const planes = new Uint8Array(WIDTH * HEIGHT).map((_, i) => i % 6);
        const marks = new Uint8Array(WIDTH * HEIGHT).map((_, i) => [0, 1, 2, 6, 7, 8][i % 6]);
        const picture = encodeMap({ planes, marks });

        expect(Array.from(picture.slice(5 * 4, 6 * 4))).toEqual([255, 224, 0, 255]);
        expect(decodeMap(picture)).toEqual({ planes, marks });
        expect(tintOf({ planes, marks }, 'marks')[3]).toBe(0);
        expect(tintOf({ planes, marks }, 'planes')[3]).toBeGreaterThan(0);
    });
});

describe('framing', () => {
    test('a picture is cropped to the shape of a landscape', () => {
        expect(cropOf(720, 540, { zoom: 1, x: 0.5, y: 0 })).toEqual({ x: 180, y: 0, width: 360, height: 540 });
        expect(cropOf(360, 540, { zoom: 2, x: 1, y: 1 })).toEqual({ x: 180, y: 270, width: 180, height: 270 });
    });

    test('a larger one is averaged and one of the same size kept', () => {
        const checks = painted(WIDTH * 2, HEIGHT * 2, (x, y) => ((x + y) % 2 ? [200, 0, 0] : [0, 0, 0]));

        expect(Array.from(resample(checks, PREPARATION.crop).slice(0, 3))).toEqual([100, 0, 0]);
        expect(resample(night, PREPARATION.crop)).toEqual(night.rgba);
    });

    test('larger blocks are one colour each', () => {
        const blocks = resample(rainbow, PREPARATION.crop, 3);

        expect(blocks.slice(0, 3)).toEqual(blocks.slice(at(2, 2) * 4, at(2, 2) * 4 + 3));
        expect(blocks.slice(0, 3)).not.toEqual(blocks.slice(at(3, 3) * 4, at(3, 3) * 4 + 3));
    });
});

describe('colours', () => {
    test('a picture with few keeps them and one with many loses some', () => {
        expect(fewerColours(night.rgba, 2000)).toEqual(night.rgba);
        expect(coloursOf(fewerColours(rainbow.rgba, 40))).toBeLessThanOrEqual(40);
        expect(coloursOf(fewerColours(rainbow.rgba, 40, true))).toBeLessThanOrEqual(40);
    });

    test('dots of two colours stand for the shade between them', () => {
        const fade = painted(WIDTH, HEIGHT, (_, y) => [y / 4, y / 4, 60 + y / 4]);
        const changes = (rgba: Uint8ClampedArray) =>
            Array.from({ length: WIDTH - 1 }, (_, x) => x).filter(
                (x) => rgba[at(x, 270) * 4] !== rgba[at(x + 1, 270) * 4],
            ).length;

        expect(changes(fewerColours(fade.rgba, 8))).toBe(0);
        expect(
            Array.from({ length: HEIGHT }, (_, y) => y).some((y) => {
                const row = fewerColours(fade.rgba, 8, true).slice(at(0, y) * 4, at(0, y + 1) * 4);
                return coloursOf(row) === 2;
            }),
        ).toBe(true);
    });

    test('a prepared picture is within what the launcher keeps and ends in its dark, whatever the ledge', () => {
        for (const { value: ledge } of LEDGES) {
            const rgba = prepare(rainbow, { ...PREPARATION, colours: MAX_COLOURS, ledge });

            expect(coloursOf(rgba)).toBeLessThanOrEqual(MAX_COLOURS);
            expect(Array.from(rgba.slice(-4, -1))).toEqual(FOOT.colour);
        }
    });
});

describe('the first guess', () => {
    const map = guessMap(night.rgba);

    test('tells the sky, what floats in it and what stands on the ground apart', () => {
        expect(map.planes[at(10, 10)]).toBe(SKY);
        expect(map.planes[at(190, 110)]).toBe(CLOUDS);
        expect(map.planes[at(180, 330)]).toBeGreaterThan(CLOUDS);
        expect(map.planes[at(180, 395)]).toBeGreaterThan(map.planes[at(180, 290)]);
        expect(map.planes[at(180, LEDGE)]).toBe(NEAREST);
    });

    test('a hill of the colour the sky has at its top is no sky', () => {
        const dusk = painted(WIDTH, HEIGHT, (x, y) => {
            if (y >= 180 + Math.abs(x - 180) * 0.6) return [75, 47, 110];
            return [20 + y / 2, 15 + y / 4, 70 + y / 6];
        });
        const guessed = guessMap(dusk.rgba);

        expect(guessed.planes[at(10, 60)]).toBe(SKY);
        expect(guessed.planes[at(180, 320)]).toBeGreaterThan(CLOUDS);
        expect(guessed.planes[at(20, 230)]).toBe(SKY);
    });

    test('finds the star and the window', () => {
        expect(map.marks[at(50, 60)]).toBe(1);
        expect(map.marks[at(102, 303)]).toBe(2);
        expect(map.marks.filter((mark) => mark !== 0)).toHaveLength(1 + 6 * 8);
    });
});

describe('painting on the map', () => {
    test('a brush touches the pixels under it, all along its way', () => {
        expect(brushStroke([5, 5], [5, 5], 1)).toEqual([at(5, 5)]);
        expect(brushStroke([5, 5], [9, 5], 1)).toHaveLength(5);
        expect(brushStroke([0, 0], [0, 0], 9).length).toBeLessThan(40);
        expect(brushStroke([100, 100], [100, 100], 9).length).toBeGreaterThan(55);
        expect(brushStroke([-9, -9], [-9, -9], 1)).toEqual([0]);
    });

    test('an area is what looks alike around a pixel, and a box all there is between its corners', () => {
        expect(areaAround(night.rgba, at(102, 303), 0.02)).toHaveLength(6 * 8);
        expect(boxBetween([3, 3], [1, 2])).toEqual([at(1, 2), at(2, 2), at(3, 2), at(1, 3), at(2, 3), at(3, 3)]);
    });
});

test('a landscape gets a key from its name that no other has', () => {
    expect(keyFor('Muelle de año nuevo', [])).toBe('muelle-de-ano-nuevo');
    expect(keyFor('¡Faro!', ['faro'])).toBe('faro-2');
    expect(keyFor('夜', ['landscape'])).toBe('landscape-2');
    expect(keyFor('A very long name for a place', []).length).toBeLessThanOrEqual(21);
});

test('moods are read in their order, without what is not one', () => {
    expect(moodsOf('time,longing,nothing')).toEqual(['longing', 'time']);
    expect(moodsOf('')).toEqual([]);
});

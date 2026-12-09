import { describe, expect, test } from 'vite-plus/test';
import { NO_ADJUSTMENT } from './colour';
import { medianCut, place, reduce, removeBackground, type Reduction } from './importImage';

const CENTRED = { zoom: 1, offsetX: 0, offsetY: 0 };
const PLAIN: Reduction = { palette: null, colours: 8, dither: false, alphaThreshold: 128, adjustment: NO_ADJUSTMENT };

function image(...pixels: [number, number, number, number][]): Uint8ClampedArray {
    return Uint8ClampedArray.from(pixels.flat());
}

describe('framing', () => {
    test('contain shows the whole picture', () => {
        expect(place(200, 100, 20, 20, { fit: 'contain', ...CENTRED })).toEqual({ x: 0, y: 5, width: 20, height: 10 });
    });

    test('cover fills the frame and crops', () => {
        expect(place(200, 100, 20, 20, { fit: 'cover', ...CENTRED })).toEqual({ x: -10, y: 0, width: 40, height: 20 });
    });

    test('stretch ignores proportions', () => {
        expect(place(200, 100, 20, 20, { fit: 'stretch', ...CENTRED })).toEqual({ x: 0, y: 0, width: 20, height: 20 });
    });

    test('zoom grows from the centre and the offset moves it', () => {
        expect(place(10, 10, 10, 10, { fit: 'contain', zoom: 2, offsetX: 3, offsetY: -1 })).toEqual({
            x: -2,
            y: -6,
            width: 20,
            height: 20,
        });
    });
});

describe('reducing colours', () => {
    test('cells snap to the nearest palette colour', () => {
        const art = reduce(image([250, 10, 10, 255], [5, 5, 20, 255]), 2, 1, {
            ...PLAIN,
            palette: ['#ff0000', '#000000'],
        });

        expect(art.cells).toEqual(['#ff0000', '#000000']);
    });

    test('faint cells become see-through', () => {
        const art = reduce(image([255, 0, 0, 100], [255, 0, 0, 200]), 2, 1, PLAIN);

        expect(art.cells).toEqual([null, '#ff0000']);
    });

    test('a picture keeps its own colours up to the limit', () => {
        const pixels = image([255, 0, 0, 255], [250, 0, 0, 255], [0, 0, 255, 255], [0, 0, 250, 255]);
        const art = reduce(pixels, 4, 1, { ...PLAIN, colours: 2 });

        expect(new Set(art.cells).size).toBe(2);
        expect(art.cells[0]).toBe(art.cells[1]);
        expect(art.cells[2]).toBe(art.cells[3]);
    });

    test('an empty picture gives an empty drawing', () => {
        expect(reduce(image([0, 0, 0, 0]), 1, 1, PLAIN).cells).toEqual([null]);
    });

    test('dithering mixes two colours to fake a third', () => {
        const grey = Array.from({ length: 16 }, (): [number, number, number, number] => [128, 128, 128, 255]);
        const art = reduce(image(...grey), 4, 4, { ...PLAIN, palette: ['#000000', '#ffffff'], dither: true });

        expect(new Set(art.cells).size).toBe(2);
    });

    test('median cut splits along the widest channel', () => {
        expect(
            medianCut(
                [
                    [0, 0, 0],
                    [10, 0, 0],
                    [250, 0, 0],
                    [240, 0, 0],
                ],
                2,
            ),
        ).toEqual([
            [5, 0, 0],
            [245, 0, 0],
        ]);
        expect(medianCut([], 4)).toEqual([]);
        expect(medianCut([[1, 2, 3]], 4)).toEqual([[1, 2, 3]]);
    });
});

describe('removing the background', () => {
    test('what matches the corners and touches them goes', () => {
        const white: [number, number, number, number] = [255, 255, 255, 255];
        const red: [number, number, number, number] = [255, 0, 0, 255];
        const result = removeBackground(image(white, white, white, white, red, white, white, white, white), 3, 3, 0.1);
        const alpha = Array.from({ length: 9 }, (_, index) => result[index * 4 + 3]);

        expect(alpha).toEqual([0, 0, 0, 0, 255, 0, 0, 0, 0]);
    });

    test('an enclosed area of the same colour stays', () => {
        const w: [number, number, number, number] = [255, 255, 255, 255];
        const k: [number, number, number, number] = [0, 0, 0, 255];
        const pixels = image(w, w, w, w, w, w, k, k, k, w, w, k, w, k, w, w, k, k, k, w, w, w, w, w, w);
        const result = removeBackground(pixels, 5, 5, 0.1);

        expect(result[12 * 4 + 3]).toBe(255);
        expect(result[3]).toBe(0);
    });

    test('empty bands around the picture do not shield its background', () => {
        const clear: [number, number, number, number] = [0, 0, 0, 0];
        const white: [number, number, number, number] = [255, 255, 255, 255];
        const red: [number, number, number, number] = [255, 0, 0, 255];
        const result = removeBackground(image(clear, clear, clear, white, red, white, clear, clear, clear), 3, 3, 0.1);
        const alpha = Array.from({ length: 9 }, (_, index) => result[index * 4 + 3]);

        expect(alpha).toEqual([0, 0, 0, 0, 255, 0, 0, 0, 0]);
    });
});

import { describe, expect, it } from 'vitest';
import { blank, paint, type Artwork } from './artwork';
import {
    canAddFrame,
    decodeFilm,
    DEFAULT_HOLD,
    encodeFilm,
    evenPace,
    frameAt,
    insertFrame,
    MAX_HOLD,
    MIN_HOLD,
    moveFrame,
    parseHolds,
    removeFrame,
    replaceFrame,
    still,
    strip,
    untilNextFrame,
    withPace,
    type Film,
} from './film';

const dot = (colour: string, x = 0): Artwork => paint(blank(2, 1), [[x, 0]], colour);
const red = dot('#ff0000');
const blue = dot('#0000ff', 1);
const film: Film = { frames: [red, blue], holds: [200, 400] };

describe('storing a film', () => {
    it('writes its frames one after the other with one palette', () => {
        const stored = encodeFilm(film);

        expect(stored).toEqual({
            palette: '#ff0000,#0000ff',
            pixels: '01000002',
            frames: 2,
            holds: '200,400',
        });
        expect(decodeFilm({ width: 2, height: 1, ...stored })).toEqual(film);
    });

    it('reads a drawing saved before there were frames as a still', () => {
        expect(decodeFilm({ width: 2, height: 1, palette: '#ff0000', pixels: '0100' })).toEqual(still(red));
    });

    it('falls back on an even pace when the holds are missing or broken', () => {
        expect(parseHolds(1, 'whatever')).toEqual([0]);
        expect(parseHolds(2, '320,500')).toEqual([320, 500]);
        expect(parseHolds(2, '320')).toEqual([DEFAULT_HOLD, DEFAULT_HOLD]);
        expect(parseHolds(2, undefined)).toEqual([DEFAULT_HOLD, DEFAULT_HOLD]);
        expect(parseHolds(2, '0,soon')).toEqual([DEFAULT_HOLD, DEFAULT_HOLD]);
    });
});

describe('playing a film', () => {
    it('shows each frame for its own hold, round and round', () => {
        expect([0, 199, 200, 599, 600, 800].map((elapsed) => frameAt(film.holds, elapsed))).toEqual([0, 0, 1, 1, 0, 1]);
        expect(frameAt([0], 5000)).toBe(0);
    });

    it('knows how long the frame on screen has left', () => {
        expect(untilNextFrame(film.holds, 0)).toBe(200);
        expect(untilNextFrame(film.holds, 250)).toBe(350);
        expect(untilNextFrame(film.holds, 650)).toBe(150);
        expect(untilNextFrame([0], 10)).toBe(Number.POSITIVE_INFINITY);
    });

    it('tells an even pace from an uneven one', () => {
        expect(evenPace([320, 320])).toBe(320);
        expect(evenPace(film.holds)).toBeNull();
    });
});

describe('changing the frames of a film', () => {
    it('replaces one frame and leaves the rest alone', () => {
        const next = replaceFrame(film, 1, red);

        expect(next.frames).toEqual([red, red]);
        expect(film.frames[1]).toBe(blue);
    });

    it('gives a still a pace when it gains a second frame', () => {
        expect(insertFrame(still(red), 0, blue)).toEqual({
            frames: [red, blue],
            holds: [DEFAULT_HOLD, DEFAULT_HOLD],
        });
    });

    it('holds a new frame as long as the one it follows', () => {
        const next = insertFrame(film, 0, red);

        expect(next.frames).toEqual([red, red, blue]);
        expect(next.holds).toEqual([200, 200, 400]);
    });

    it('stands still again when only one frame is left', () => {
        expect(removeFrame(film, 0)).toEqual(still(blue));
        expect(removeFrame(still(red), 0)).toEqual(still(red));
    });

    it('moves a frame together with its hold', () => {
        expect(moveFrame(film, 0, 1)).toEqual({
            frames: [blue, red],
            holds: [400, 200],
        });
        expect(moveFrame(film, 0, -1)).toBe(film);
        expect(moveFrame(film, 1, 2)).toBe(film);
    });

    it('keeps the pace within what the launcher can show', () => {
        expect(withPace(film, 120).holds).toEqual([120, 120]);
        expect(withPace(film, 1).holds).toEqual([MIN_HOLD, MIN_HOLD]);
        expect(withPace(film, 99_999).holds).toEqual([MAX_HOLD, MAX_HOLD]);
        expect(withPace(still(red), 120)).toEqual(still(red));
    });

    it('stops taking frames when it is full', () => {
        const full: Film = {
            frames: Array.from({ length: 8 }, () => red),
            holds: Array.from({ length: 8 }, () => 100),
        };
        const large = still(blank(128, 128));

        expect(canAddFrame(film)).toBe(true);
        expect(canAddFrame(full)).toBe(false);
        expect(
            canAddFrame({
                frames: [large.frames[0], large.frames[0], large.frames[0], large.frames[0]],
                holds: [1, 1, 1, 1],
            }),
        ).toBe(false);
    });

    it('lays its frames side by side', () => {
        const laid = strip({
            frames: [paint(blank(1, 2), [[0, 0]], '#ff0000'), paint(blank(1, 2), [[0, 1]], '#0000ff')],
            holds: [1, 1],
        });

        expect(laid).toEqual({
            width: 2,
            height: 2,
            cells: ['#ff0000', null, null, '#0000ff'],
        });
    });
});

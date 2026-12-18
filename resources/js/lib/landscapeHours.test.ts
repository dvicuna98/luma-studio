import { describe, expect, test } from 'vite-plus/test';
import { FAR, HEIGHT, LIGHT, NEAR, NEAREST, NOTHING, PIXELS, SKY, STAR, WIDTH } from './landscape';
import { FOOT, guessMap, looksByDay, MAX_COLOURS } from './landscapeArt';
import { newAir, nightOf, sameShapes, type LandscapeArt } from './landscapeHours';
import { packWith } from './landscapePreview';
import type { LandscapeAir } from '@/types';

/** Marks only its creator paints: still water and leaves. */
const [WATER, LEAF] = [7, 8];

const BREEZE: LandscapeAir = { moon: null, lamp: { x: 60, y: 340 }, mist_rgb: '#8a94b8', mist_percent: 90, leaves: 4 };

const at = (x: number, y: number) => y * WIDTH + x;

/** A pale sky over far green hills, with a window in them, a pond and a tree; the foot sinks into the dark. */
function noon(): LandscapeArt {
    const picture = new Uint8ClampedArray(PIXELS * 4);
    const planes = new Uint8Array(PIXELS).fill(SKY);
    const marks = new Uint8Array(PIXELS).fill(NOTHING);
    for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
            const pixel = at(x, y);
            const isFoot = y >= FOOT.from + FOOT.rows;
            const colour = isFoot ? FOOT.colour : y < 260 ? [150 + (y >> 4), 200, 240] : [90, 150 + (x >> 4), 80];
            picture.set([...colour, 255], pixel * 4);
            if (y >= 260) planes[pixel] = y < 400 ? FAR : NEAREST;
        }
    }
    picture.set([60, 60, 70, 255], at(50, 300) * 4);
    marks[at(50, 300)] = LIGHT;
    marks[at(80, 350)] = WATER;
    marks[at(90, 350)] = LEAF;

    return { picture, map: { planes, marks } };
}

const lightOf = (picture: Uint8ClampedArray, pixel: number) =>
    picture[pixel * 4] + picture[pixel * 4 + 1] + picture[pixel * 4 + 2];

describe('a night made from a day', () => {
    const day = noon();
    const night = nightOf(day);

    test('is darker and bluer, with its small lights lit', () => {
        for (const pixel of [at(100, 200), at(100, 300), at(100, 410)]) {
            expect(lightOf(night.picture, pixel)).toBeLessThan(lightOf(day.picture, pixel) / 2);
            expect(night.picture[pixel * 4 + 2]).toBeGreaterThan(night.picture[pixel * 4]);
        }
        expect(night.picture[at(50, 300) * 4]).toBeGreaterThan(200);
    });

    test('has no band where the ground goes from far to near', () => {
        const lake = noon();
        for (let pixel = at(0, 260); pixel < at(0, 400); pixel++) {
            lake.picture.set([80, 140, 170, 255], pixel * 4);
            lake.map.planes[pixel] = pixel < at(0, 330) ? FAR : NEAR;
        }
        lake.map.marks.fill(NOTHING);
        const { picture } = nightOf(lake);

        for (let y = 262; y < 398; y++)
            expect(Math.abs(lightOf(picture, at(200, y + 1)) - lightOf(picture, at(200, y)))).toBeLessThan(12);
    });

    test('has stars in its sky and nowhere else, and all the rest where it was', () => {
        const stars = [...night.map.marks.keys()].filter((pixel) => night.map.marks[pixel] === STAR);

        expect(stars.length).toBeGreaterThan(50);
        expect(stars.length).toBeLessThan(600);
        expect(stars.every((pixel) => day.map.planes[pixel] === SKY)).toBe(true);
        expect(night.map.planes).toEqual(day.map.planes);
        expect(night.map.marks[at(80, 350)]).toBe(WATER);
        expect(night.map.marks[at(90, 350)]).toBe(LEAF);
    });

    test('stays within what the launcher keeps, ends in its dark and leaves the day as it was', () => {
        const colours = new Set<string>();
        for (let pixel = 0; pixel < PIXELS; pixel++)
            colours.add(night.picture.subarray(pixel * 4, pixel * 4 + 3).join());

        expect(colours.size).toBeLessThanOrEqual(MAX_COLOURS);
        expect([...night.picture.subarray(at(10, HEIGHT - 1) * 4, at(10, HEIGHT - 1) * 4 + 3)]).toEqual(FOOT.colour);
        expect(day).toEqual(noon());
    });
});

test('a light sky is a day and a dark one a night, whatever the ground is like', () => {
    const day = noon();
    const snow = nightOf(day);
    for (let pixel = at(0, 260); pixel < at(0, 400); pixel++) snow.picture.set([240, 240, 250], pixel * 4);

    expect(looksByDay(day.picture, day.map.planes)).toBe(true);
    expect(looksByDay(nightOf(day).picture, day.map.planes)).toBe(false);
    expect(looksByDay(snow.picture, snow.map.planes)).toBe(false);
});

test('specks in the sky are stars by night and not by day, and under a branch there is sky again', () => {
    const day = noon().picture;
    for (let pixel = 0; pixel < PIXELS; pixel++) {
        const [x, y] = [pixel % WIDTH, Math.floor(pixel / WIDTH)];
        if (x > 250 && y >= 40 && y < 120) day.set([40, 90, 30, 255], pixel * 4);
    }
    day.set([255, 255, 255, 255], at(50, 60) * 4);
    const night = nightOf(noon()).picture;
    const guessed = guessMap(day);

    expect(guessed.marks.includes(STAR)).toBe(false);
    expect(guessMap(night).marks.includes(STAR)).toBe(true);
    expect(guessed.planes[at(300, 80)]).not.toBe(SKY);
    expect(guessed.planes[at(300, 200)]).toBe(SKY);
    expect(guessed.planes[at(300, 300)]).not.toBe(SKY);
});

test('a picture of the same place starts from the shapes of the other and from its own lights', () => {
    const beside = noon().map;
    const guessed = { planes: new Uint8Array(PIXELS).fill(FAR), marks: new Uint8Array(PIXELS).fill(NOTHING) };
    guessed.marks[at(20, 20)] = STAR;
    guessed.marks[at(20, 300)] = STAR;
    guessed.marks[at(200, 300)] = LIGHT;

    const map = sameShapes(beside, guessed);

    expect(map.planes).toEqual(beside.planes);
    expect(map.marks[at(20, 20)]).toBe(STAR);
    expect(map.marks[at(20, 300)]).toBe(NOTHING);
    expect(map.marks[at(200, 300)]).toBe(LIGHT);
    expect(map.marks[at(50, 300)]).toBe(NOTHING);
    expect(map.marks[at(80, 350)]).toBe(WATER);
    expect(map.marks[at(90, 350)]).toBe(LEAF);
});

test('a new night has a moon and the lamp of its day, a new day neither, and the wind is the same', () => {
    expect(newAir(false, BREEZE)).toMatchObject({ moon: { style: 'silver' }, lamp: BREEZE.lamp, leaves: 4 });
    expect(newAir(true, BREEZE)).toMatchObject({ moon: null, lamp: null, leaves: 4 });
});

test('the preview reads both hours, each with its files and its air', () => {
    const art = noon();
    const draft = {
        names: { en: 'Hills' },
        moods: ['wonder'],
        by_day: true,
        painted: { air: BREEZE, art },
        other: null,
    };
    const landscapeIn = (pack: string) => JSON.parse(pack).landscapes[0];

    expect(landscapeIn(packWith(draft))).not.toHaveProperty('otherHour');
    expect(landscapeIn(packWith({ ...draft, other: { air: newAir(false, BREEZE), art: nightOf(art) } }))).toMatchObject(
        {
            byDay: true,
            picture: 'landscapes/preview.png',
            leaves: 4,
            otherHour: {
                picture: 'landscapes/preview/other.png',
                map: 'landscapes/preview/other-map.png',
                moon: { style: 'silver' },
                mist: { rgb: '#6a76a8', percent: 100 },
            },
        },
    );
});

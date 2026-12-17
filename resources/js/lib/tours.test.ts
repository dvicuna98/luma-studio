import { describe, expect, test } from 'vite-plus/test';
import {
    areaOf,
    NO_PROGRESS,
    offerFor,
    parseProgress,
    placeCard,
    suggestions,
    TOURS,
    tourById,
    withDone,
    withOffered,
    withQueued,
} from './tours';

describe('the tours themselves', () => {
    test('each has a name of its own and something to show', () => {
        const ids = TOURS.map((tour) => tour.id);

        expect(new Set(ids).size).toBe(ids.length);
        for (const tour of TOURS) {
            expect(tour.steps.length).toBeGreaterThan(1);
            for (const step of tour.steps) expect(step.title.length * step.text.length).toBeGreaterThan(0);
        }
    });

    test('every area has exactly one essential tour', () => {
        for (const area of ['studio', 'pack', 'landscape', 'editor'] as const)
            expect(TOURS.filter((tour) => tour.essential && tour.area === area)).toHaveLength(1);
    });
});

describe('areas', () => {
    test('a page is placed by its address', () => {
        expect(areaOf('/')).toBe('studio');
        expect(areaOf('/catalog?order=size')).toBe('studio');
        expect(areaOf('/packs')).toBe('studio');
        expect(areaOf('/packs/12')).toBe('pack');
        expect(areaOf('/packs/12/')).toBe('pack');
        expect(areaOf('/packs/12/sprites/7')).toBe('editor');
        expect(areaOf('/packs/12/landscapes/3')).toBe('landscape');
        expect(areaOf('/login')).toBeNull();
    });
});

describe('progress', () => {
    test('damaged or foreign storage reads as nothing seen', () => {
        expect(parseProgress(null)).toEqual(NO_PROGRESS);
        expect(parseProgress('{not json')).toEqual(NO_PROGRESS);
        expect(parseProgress('"text"')).toEqual(NO_PROGRESS);
        expect(parseProgress('{"done":"all","queued":4}')).toEqual(NO_PROGRESS);
    });

    test('tours that no longer exist are forgotten', () => {
        const stored = JSON.stringify({
            done: ['studio-essentials', 'gone', 'studio-essentials', 3],
            offered: ['gone'],
            queued: 'gone',
        });

        expect(parseProgress(stored)).toEqual({ done: ['studio-essentials'], offered: [], queued: null });
    });

    test('it survives being written and read back', () => {
        const progress = withQueued(
            withDone(withOffered(NO_PROGRESS, 'pack-essentials'), 'studio-essentials'),
            'editor-import',
        );

        expect(parseProgress(JSON.stringify(progress))).toEqual(progress);
        expect(progress.offered).toEqual(['pack-essentials', 'studio-essentials']);
        expect(withDone(progress, 'studio-essentials')).toEqual(progress);
    });
});

describe('what is offered', () => {
    test("an area's essential tour is offered once", () => {
        expect(offerFor('editor', NO_PROGRESS)?.id).toBe('editor-essentials');
        expect(offerFor('editor', withOffered(NO_PROGRESS, 'editor-essentials'))).toBeNull();
        expect(offerFor('editor', withDone(NO_PROGRESS, 'editor-essentials'))).toBeNull();
        expect(offerFor('studio', withOffered(NO_PROGRESS, 'editor-essentials'))?.id).toBe('studio-essentials');
        expect(offerFor(null, NO_PROGRESS)).toBeNull();
    });

    test('suggestions leave out what was taken and start with what can run here', () => {
        const progress = withDone(NO_PROGRESS, 'editor-essentials');
        const here = suggestions(progress, 'editor');

        expect(here.map((tour) => tour.id)).not.toContain('editor-essentials');
        expect(here.slice(0, 4).every((tour) => tour.area === 'editor')).toBe(true);
        expect(here[4].essential).toBe(true);
        expect(suggestions(NO_PROGRESS, 'studio')[0].id).toBe('studio-essentials');
    });

    test('nothing is left to suggest once every tour is taken', () => {
        const all = TOURS.reduce((progress, tour) => withDone(progress, tour.id), NO_PROGRESS);

        expect(suggestions(all, 'studio')).toEqual([]);
        expect(tourById('nope')).toBeNull();
    });
});

describe('placing a card', () => {
    const viewport = { width: 1000, height: 700 };
    const card = { width: 300, height: 160 };

    test('it sits mid-screen with nothing to point at', () => {
        expect(placeCard(null, card, viewport)).toEqual({ x: 350, y: 270, side: null });
    });

    test('it goes on the side asked for when there is room', () => {
        const target = { x: 400, y: 100, width: 100, height: 40 };

        expect(placeCard(target, card, viewport, 'bottom')).toEqual({ x: 300, y: 154, side: 'bottom' });
        expect(placeCard(target, card, viewport, 'right')).toEqual({ x: 514, y: 40, side: 'right' });
    });

    test('it flips when the side asked for has no room', () => {
        const top = { x: 450, y: 10, width: 100, height: 40 };
        const left = { x: 0, y: 300, width: 58, height: 300 };

        expect(placeCard(top, card, viewport, 'top').side).toBe('bottom');
        expect(placeCard(left, card, viewport, 'left').side).toBe('right');
    });

    test('it never leaves the screen', () => {
        const corner = { x: 960, y: 20, width: 30, height: 30 };
        const placed = placeCard(corner, card, viewport, 'bottom');

        expect(placed.x).toBe(1000 - 300 - 12);
        expect(placed.y).toBe(64);
    });

    test('an element that fills the screen gets the card mid-screen', () => {
        const stage = { x: 20, y: 20, width: 960, height: 660 };

        expect(placeCard(stage, card, viewport, 'bottom').side).toBeNull();
    });
});

import { describe, expect, test } from 'vite-plus/test';
import { RESIDENTS, ISLAND_WIDTH } from '@/components/landing/IslandScene';
import { asIssue } from '@/pages/Admin/Messages';
import { slotOf } from './catalog';
import { crestPath, fromRows, islandArt, onGrass, panelPath, RIBBONS, ribbonPaths } from './scenery';

/** The points a path passes through: the last pair of numbers of each of its segments. */
function knots(path: string): [number, number][] {
    return path
        .split(/(?=[MCLZ])/)
        .map((segment) => segment.slice(1).trim().split(/\s+/).map(Number))
        .filter((numbers) => numbers.length >= 2)
        .map((numbers) => [numbers.at(-2) as number, numbers.at(-1) as number]);
}

describe('the wave', () => {
    test('one period ends at the height and slope it began with, so it repeats without a seam', () => {
        const path = crestPath(1000, 40, 1);
        const points = knots(path);

        expect(points[0]).toEqual([0, 24]);
        expect(points.at(-1)).toEqual([1000, 24]);
        // The control points next to the seam sit level with it.
        expect(path).toMatch(/^M0 24 C50 24 /);
        expect(path).toMatch(/ 950 24 1000 24$/);
    });

    test('it rises to the top and falls to its full height in every period', () => {
        const heights = knots(crestPath(1000, 40, 2)).map(([, y]) => y);

        expect(Math.min(...heights)).toBe(0);
        expect(Math.max(...heights)).toBe(40);
        expect(knots(crestPath(1000, 40, 2)).at(-1)).toEqual([2000, 24]);
    });

    test('the pane below it is closed down to its depth', () => {
        expect(panelPath(1000, 40, 100, 1)).toMatch(/ L1000 100 L0 100 Z$/);
    });
});

describe('ribbons of light', () => {
    test('each runs the whole width of its panel', () => {
        for (const ribbon of RIBBONS) {
            const { edge, band } = ribbonPaths(ribbon, 1000, 500);

            expect(knots(edge)[0]).toEqual([0, 500 * ribbon.startY]);
            expect(knots(edge).at(-1)).toEqual([1000, 500 * ribbon.endY]);
            expect(band.startsWith(edge)).toBe(true);
            expect(band.endsWith('Z')).toBe(true);
        }
    });
});

describe('drawings from rows', () => {
    test('characters become colours and the rest stays see-through', () => {
        const art = fromRows(['a.', 'bab'], { a: '#ff0000', b: '#00ff00' });

        expect(art.width).toBe(3);
        expect(art.height).toBe(2);
        expect(art.cells).toEqual(['#ff0000', null, null, '#00ff00', '#ff0000', '#00ff00']);
    });
});

describe('the island', () => {
    const island = islandArt(200);
    const at = (x: number, y: number) => island.cells[y * island.width + x];
    const bottomOf = (x: number) => {
        for (let y = island.height - 1; y >= 0; y--) if (at(x, y) !== null) return y;

        return -1;
    };

    test('it is the same every time', () => {
        expect(islandArt(200).cells).toEqual(island.cells);
    });

    test('grass covers a diamond twice as wide as it is deep', () => {
        expect(at(100, 50)).toMatch(/^#(7fae42|9cc656|5f8f36)$/);
        expect(at(100, 2)).not.toBeNull();
        expect(at(2, 49)).not.toBeNull();
        expect(at(197, 49)).not.toBeNull();
        expect(at(0, 0)).toBeNull();
        expect(at(199, 0)).toBeNull();
        expect(at(20, 20)).toBeNull();
    });

    test('its underside hangs deepest in the middle and thins out to the tips', () => {
        expect(bottomOf(100)).toBeGreaterThan(bottomOf(40));
        expect(bottomOf(40)).toBeGreaterThan(bottomOf(3));
        expect(bottomOf(100)).toBeLessThan(island.height);
        expect(at(0, island.height - 1)).toBeNull();
    });

    test('it keeps to a handful of colours', () => {
        expect(new Set(island.cells.filter((cell) => cell !== null)).size).toBeLessThanOrEqual(12);
    });

    test('everything on it is a launcher sprite standing on the grass, drawn back to front', () => {
        for (const resident of RESIDENTS) {
            for (const key of [resident.sprite].flat()) expect(slotOf(key), key).toBeDefined();
            expect(onGrass(resident, ISLAND_WIDTH), String(resident.sprite)).toBe(true);
        }
        expect(RESIDENTS.map((resident) => resident.y)).toEqual(
            RESIDENTS.map((resident) => resident.y).sort((a, b) => a - b),
        );
        expect(onGrass({ x: 5, y: 5 }, ISLAND_WIDTH)).toBe(false);
    });
});

describe('a bug report as an issue', () => {
    test('it carries the title, what happened and the steps', () => {
        const issue = asIssue({
            subject: 'The cat walks on water',
            body: 'It leaves the grass.',
            steps: '1. Resize the island',
            created_at: '2026-12-09T10:00:00Z',
        });

        expect(issue).toContain('# The cat walks on water');
        expect(issue).toContain('## Steps to reproduce\n\n1. Resize the island');
        expect(issue).toContain('2026-12-09');
        expect(asIssue({ subject: 'A', body: 'B', steps: null, created_at: '2026-12-09' })).not.toContain('Steps');
    });
});

import { describe, expect, test } from 'vite-plus/test';
import { at, blank, rectMask, type Artwork, type Point } from '@/lib/artwork';
import { applyGesture, snapLine, snapSquare, type Gesture } from './stroke';
import { DEFAULT_OPTIONS, type ToolId, type ToolOptions } from './tools';

const INK = '#303648';

function gesture(
    tool: ToolId,
    path: Point[],
    overrides: Omit<Partial<Gesture>, 'options'> & { options?: Partial<ToolOptions> } = {},
): Gesture {
    return {
        tool,
        path,
        colour: INK,
        constrain: false,
        mask: null,
        ...overrides,
        options: { ...DEFAULT_OPTIONS, ...overrides.options },
    };
}

function rows(art: Artwork): string[] {
    return Array.from({ length: art.height }, (_, y) =>
        Array.from({ length: art.width }, (_, x) => (at(art, x, y) === null ? '.' : '#')).join(''),
    );
}

describe('gestures', () => {
    test('the pencil joins the cells the pointer skipped', () => {
        expect(
            rows(
                applyGesture(
                    blank(5, 1),
                    gesture('pencil', [
                        [0, 0],
                        [4, 0],
                    ]),
                ),
            ),
        ).toEqual(['#####']);
    });

    test('the brush size widens the stroke', () => {
        const art = applyGesture(blank(4, 4), gesture('pencil', [[1, 1]], { options: { size: 2 } }));

        expect(rows(art)).toEqual(['##..', '##..', '....', '....']);
    });

    test('mirroring paints both halves', () => {
        const art = applyGesture(
            blank(4, 2),
            gesture('pencil', [[0, 0]], { options: { mirrorX: true, mirrorY: true } }),
        );

        expect(rows(art)).toEqual(['#..#', '#..#']);
    });

    test('the eraser clears whatever the colour is', () => {
        const drawn = applyGesture(
            blank(3, 1),
            gesture('pencil', [
                [0, 0],
                [2, 0],
            ]),
        );

        expect(rows(applyGesture(drawn, gesture('eraser', [[1, 0]])))).toEqual(['#.#']);
    });

    test('nothing outside the selection changes', () => {
        const mask = rectMask({ width: 4, height: 1 }, { x: 1, y: 0, width: 2, height: 1 });

        expect(
            rows(
                applyGesture(
                    blank(4, 1),
                    gesture(
                        'pencil',
                        [
                            [0, 0],
                            [3, 0],
                        ],
                        { mask },
                    ),
                ),
            ),
        ).toEqual(['.##.']);
    });

    test('shapes span from where the pointer went down to where it is', () => {
        expect(
            rows(
                applyGesture(
                    blank(3, 3),
                    gesture('rect', [
                        [0, 0],
                        [2, 2],
                    ]),
                ),
            ),
        ).toEqual(['###', '#.#', '###']);
        expect(
            rows(
                applyGesture(
                    blank(3, 3),
                    gesture(
                        'rect',
                        [
                            [0, 0],
                            [2, 2],
                        ],
                        { options: { filled: true } },
                    ),
                ),
            ),
        ).toEqual(['###', '###', '###']);
        expect(
            rows(
                applyGesture(
                    blank(3, 3),
                    gesture('line', [
                        [0, 0],
                        [2, 2],
                    ]),
                ),
            ),
        ).toEqual(['#..', '.#.', '..#']);
    });

    test('shift keeps lines straight and shapes square', () => {
        expect(snapLine([0, 0], [9, 1])).toEqual([9, 0]);
        expect(snapLine([0, 0], [1, 9])).toEqual([0, 9]);
        expect(snapLine([0, 0], [5, 4])).toEqual([5, 5]);
        expect(snapSquare([2, 2], [6, 3])).toEqual([6, 6]);
        expect(snapSquare([2, 2], [0, 1])).toEqual([0, 0]);
    });

    test('fill stops at other colours unless told to take them all', () => {
        const walled = applyGesture(blank(5, 1), gesture('pencil', [[2, 0]]));

        expect(rows(applyGesture(walled, gesture('fill', [[0, 0]])))).toEqual(['###..']);
        expect(rows(applyGesture(walled, gesture('fill', [[0, 0]], { options: { contiguous: false } })))).toEqual([
            '#####',
        ]);
    });

    test('shading changes only what is drawn', () => {
        const drawn = applyGesture(blank(2, 1), gesture('pencil', [[0, 0]]));
        const lighter = applyGesture(
            drawn,
            gesture('shade', [
                [0, 0],
                [1, 0],
            ]),
        );

        expect(at(lighter, 0, 0)).not.toBe(INK);
        expect(at(lighter, 1, 0)).toBeNull();
    });

    test('tools that do not paint leave the drawing as it is', () => {
        const art = blank(2, 2);

        expect(applyGesture(art, gesture('hand', [[0, 0]]))).toBe(art);
        expect(applyGesture(art, gesture('pencil', []))).toBe(art);
    });
});

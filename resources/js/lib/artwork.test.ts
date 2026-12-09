import { describe, expect, test } from 'vite-plus/test';
import {
    at,
    blank,
    brushPoints,
    coloursOf,
    contentBounds,
    copyPiece,
    decode,
    ellipsePoints,
    encode,
    flip,
    invertMask,
    linePoints,
    mirrorPoints,
    outline,
    paint,
    pixelPerfect,
    rectMask,
    rectPoints,
    region,
    replaceColour,
    rotateQuarter,
    shapeMask,
    shift,
    stamp,
    type Artwork,
} from './artwork';

const RED = '#ff0000';
const BLUE = '#0000ff';

/** Builds a drawing from rows of letters: `r` red, `b` blue, anything else see-through. */
function draw(...rows: string[]): Artwork {
    const cells = rows
        .join('')
        .split('')
        .map((letter) => (letter === 'r' ? RED : letter === 'b' ? BLUE : null));

    return { width: rows[0].length, height: rows.length, cells };
}

function rows(art: Artwork): string[] {
    return Array.from({ length: art.height }, (_, y) =>
        Array.from({ length: art.width }, (_, x) => {
            const cell = at(art, x, y);

            return cell === RED ? 'r' : cell === BLUE ? 'b' : '.';
        }).join(''),
    );
}

describe('storage', () => {
    test('a drawing survives being written and read back', () => {
        const art = draw('r.b', '.r.');
        const { palette, pixels } = encode(art);

        expect(palette).toBe(`${RED},${BLUE}`);
        expect(pixels).toBe('010002000100');
        expect(decode(3, 2, palette, pixels)).toEqual(art);
    });

    test('only the colours in use are stored', () => {
        const art = decode(2, 1, '#111111,#222222,#333333', '0300');

        expect(encode(art)).toEqual({ palette: '#333333', pixels: '0100' });
    });

    test('an empty drawing has an empty palette', () => {
        expect(encode(blank(2, 2))).toEqual({ palette: '', pixels: '00000000' });
        expect(decode(2, 2, '', '00000000')).toEqual(blank(2, 2));
    });

    test('more colours than a byte can name are refused', () => {
        const cells = Array.from({ length: 256 }, (_, index) => `#0000${index.toString(16).padStart(2, '0')}`);

        expect(() => encode({ width: 16, height: 16, cells })).toThrow(RangeError);
    });

    test('colours are counted, most used first', () => {
        expect(coloursOf(draw('rbb', 'b..'))).toEqual([
            { colour: BLUE, count: 3 },
            { colour: RED, count: 1 },
        ]);
    });
});

describe('painting', () => {
    test('points outside the drawing are ignored', () => {
        const art = paint(
            blank(2, 2),
            [
                [0, 0],
                [5, 5],
                [-1, 0],
            ],
            RED,
        );

        expect(rows(art)).toEqual(['r.', '..']);
    });

    test('a mask limits what is painted', () => {
        const mask = rectMask({ width: 3, height: 1 }, { x: 1, y: 0, width: 1, height: 1 });
        const art = paint(
            blank(3, 1),
            [
                [0, 0],
                [1, 0],
                [2, 0],
            ],
            RED,
            mask,
        );

        expect(rows(art)).toEqual(['.r.']);
    });

    test('the original drawing is left untouched', () => {
        const art = blank(1, 1);
        paint(art, [[0, 0]], RED);

        expect(at(art, 0, 0)).toBeNull();
    });
});

describe('shapes', () => {
    test('a line joins its ends without gaps', () => {
        expect(linePoints([0, 0], [3, 1])).toEqual([
            [0, 0],
            [1, 0],
            [2, 1],
            [3, 1],
        ]);
        expect(linePoints([2, 2], [2, 2])).toEqual([[2, 2]]);
    });

    test('a rectangle is an outline unless filled', () => {
        expect(rows(paint(blank(3, 3), rectPoints([2, 2], [0, 0], false), RED))).toEqual(['rrr', 'r.r', 'rrr']);
        expect(rectPoints([0, 0], [2, 2], true)).toHaveLength(9);
    });

    test('an ellipse fits its box', () => {
        expect(rows(paint(blank(5, 5), ellipsePoints([0, 0], [4, 4], false), RED))).toEqual([
            '.rrr.',
            'r...r',
            'r...r',
            'r...r',
            '.rrr.',
        ]);
    });

    test('a brush widens each point without repeating cells', () => {
        expect(
            brushPoints(
                [
                    [1, 1],
                    [2, 1],
                ],
                2,
            ),
        ).toHaveLength(6);
        expect(brushPoints([[1, 1]], 1)).toEqual([[1, 1]]);
    });

    test('points are mirrored across the chosen axes', () => {
        const size = { width: 4, height: 4 };

        expect(mirrorPoints([[0, 1]], size, { x: true, y: false })).toEqual([
            [0, 1],
            [3, 1],
        ]);
        expect(mirrorPoints([[0, 1]], size, { x: true, y: true })).toHaveLength(4);
        expect(mirrorPoints([[0, 1]], size, { x: false, y: false })).toEqual([[0, 1]]);
    });

    test('pixel-perfect strokes lose their corners', () => {
        expect(
            pixelPerfect([
                [0, 0],
                [1, 0],
                [1, 1],
                [2, 1],
            ]),
        ).toEqual([
            [0, 0],
            [1, 1],
            [2, 1],
        ]);
        expect(
            pixelPerfect([
                [0, 0],
                [1, 0],
                [2, 0],
            ]),
        ).toEqual([
            [0, 0],
            [1, 0],
            [2, 0],
        ]);
    });
});

describe('regions', () => {
    const art = draw('rr.r', '....', 'r...');

    test('a contiguous region stops at other colours', () => {
        expect([...region(art, 0, 0, true)]).toEqual([1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
    });

    test('a global region takes the colour wherever it is', () => {
        expect([...region(art, 0, 0, false)]).toEqual([1, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0]);
    });

    test('a region does not wrap around the edges', () => {
        const wrapped = draw('.r', 'r.');

        expect([...region(wrapped, 1, 0, true)]).toEqual([0, 1, 0, 0]);
    });

    test('a mask is inverted', () => {
        expect([...invertMask(Uint8Array.from([1, 0, 1]))]).toEqual([0, 1, 0]);
    });
});

describe('transforms', () => {
    test('flipping mirrors the drawing', () => {
        expect(rows(flip(draw('rb.', '...'), 'horizontal'))).toEqual(['.br', '...']);
        expect(rows(flip(draw('rb.', '...'), 'vertical'))).toEqual(['...', 'rb.']);
    });

    test('a quarter turn swaps the sides', () => {
        const turned = rotateQuarter(draw('rb.', '...'));

        expect([turned.width, turned.height]).toEqual([2, 3]);
        expect(rows(turned)).toEqual(['.r', '.b', '..']);
    });

    test('shifting drops or wraps what leaves the drawing', () => {
        expect(rows(shift(draw('r.b'), 1, 0, false))).toEqual(['.r.']);
        expect(rows(shift(draw('r.b'), 1, 0, true))).toEqual(['br.']);
    });

    test('one colour is replaced by another', () => {
        expect(rows(replaceColour(draw('rbr'), RED, BLUE))).toEqual(['bbb']);
        expect(rows(replaceColour(draw('rbr'), RED, null))).toEqual(['.b.']);
    });

    test('an outline surrounds what is drawn', () => {
        expect(rows(outline(draw('...', '.r.', '...'), BLUE))).toEqual(['.b.', 'brb', '.b.']);
    });

    test('the bounds of the content are found', () => {
        expect(contentBounds(draw('....', '.rr.', '....'))).toEqual({ x: 1, y: 1, width: 2, height: 1 });
        expect(contentBounds(blank(2, 2))).toBeNull();
    });
});

describe('pieces', () => {
    test('a piece is lifted and laid down elsewhere', () => {
        const art = draw('rb..', '....');
        const bounds = { x: 0, y: 0, width: 2, height: 1 };
        const piece = copyPiece(art, rectMask(art, bounds), bounds);

        expect(rows(piece.art)).toEqual(['rb']);
        expect(rows(stamp(blank(4, 2), piece.art, 2, 1))).toEqual(['....', '..rb']);
    });

    test('what hangs over the edge is cut off', () => {
        const piece = copyPiece(draw('rb'), rectMask({ width: 2, height: 1 }, { x: 0, y: 0, width: 2, height: 1 }), {
            x: 0,
            y: 0,
            width: 2,
            height: 1,
        });

        expect(rows(stamp(blank(2, 1), piece.art, 1, 0))).toEqual(['.r']);
        expect([...shapeMask({ width: 2, height: 1 }, piece, 1, 0)]).toEqual([0, 1]);
    });

    test('see-through cells of a piece keep what is below', () => {
        expect(rows(stamp(draw('bbb'), draw('r.r'), 0, 0))).toEqual(['rbr']);
    });
});

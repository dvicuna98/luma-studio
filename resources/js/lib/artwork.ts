/**
 * A drawing while it is being edited, and every operation the editor performs on one.
 *
 * Everything here is pure: operations return a new drawing and never touch the one they are given, which
 * is what lets the history keep earlier states cheaply.
 */

/** A colour as `#rrggbb`, or null where the drawing is see-through. */
export type Cell = string | null;

export type Point = readonly [number, number];

export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface Artwork {
    width: number;
    height: number;
    /** Row by row, `width * height` cells. */
    cells: readonly Cell[];
}

/** One byte per cell, 1 where the cell belongs to the mask. */
export type Mask = Uint8Array;

/** The most colours a stored drawing can hold: one byte per cell, with 0 kept for see-through. */
export const MAX_COLOURS = 255;

export function blank(width: number, height: number): Artwork {
    return { width, height, cells: Array.from<Cell>({ length: width * height }).fill(null) };
}

/** Reads a drawing as the server stores it: a comma-separated palette and two hex digits per cell. */
export function decode(width: number, height: number, palette: string, pixels: string): Artwork {
    const colours = palette === '' ? [] : palette.split(',');
    const cells: Cell[] = [];

    for (let index = 0; index < width * height; index++) {
        const value = Number.parseInt(pixels.slice(index * 2, index * 2 + 2), 16);
        cells.push(value > 0 ? (colours[value - 1] ?? null) : null);
    }

    return { width, height, cells };
}

/** Writes a drawing as the server stores it, listing only the colours it uses. */
export function encode(art: Artwork): { palette: string; pixels: string } {
    const indexes = new Map<string, number>();
    let pixels = '';

    for (const cell of art.cells) {
        if (cell === null) {
            pixels += '00';
            continue;
        }

        let index = indexes.get(cell);
        if (index === undefined) {
            index = indexes.size + 1;
            indexes.set(cell, index);
        }
        if (index > MAX_COLOURS) throw new RangeError(`A drawing holds at most ${MAX_COLOURS} colours.`);

        pixels += index.toString(16).padStart(2, '0');
    }

    return { palette: [...indexes.keys()].join(','), pixels };
}

/** The colours of a drawing with how many cells each fills, most used first. */
export function coloursOf(art: Artwork): { colour: string; count: number }[] {
    const counts = new Map<string, number>();

    for (const cell of art.cells) {
        if (cell !== null) counts.set(cell, (counts.get(cell) ?? 0) + 1);
    }

    return [...counts].map(([colour, count]) => ({ colour, count })).sort((a, b) => b.count - a.count);
}

export function isBlank(art: Artwork): boolean {
    return art.cells.every((cell) => cell === null);
}

export function sameArtwork(a: Artwork, b: Artwork): boolean {
    return a.width === b.width && a.height === b.height && a.cells.every((cell, index) => cell === b.cells[index]);
}

export function inside(art: { width: number; height: number }, x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < art.width && y < art.height;
}

export function at(art: Artwork, x: number, y: number): Cell {
    return inside(art, x, y) ? art.cells[y * art.width + x] : null;
}

/** Sets every point to `colour`, leaving alone what falls outside the drawing or outside `mask`. */
export function paint(art: Artwork, points: Iterable<Point>, colour: Cell, mask: Mask | null = null): Artwork {
    const cells = [...art.cells];

    for (const [x, y] of points) {
        const index = y * art.width + x;
        if (inside(art, x, y) && (mask === null || mask[index] === 1)) cells[index] = colour;
    }

    return { ...art, cells };
}

/** Replaces each cell by what `change` returns for it. */
export function mapCells(art: Artwork, change: (cell: Cell, index: number) => Cell): Artwork {
    return { ...art, cells: art.cells.map(change) };
}

/** The cells a straight line passes through. */
export function linePoints([x0, y0]: Point, [x1, y1]: Point): Point[] {
    const points: Point[] = [];
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const stepX = x0 < x1 ? 1 : -1;
    const stepY = y0 < y1 ? 1 : -1;
    let error = dx + dy;
    let x = x0;
    let y = y0;

    for (;;) {
        points.push([x, y]);
        if (x === x1 && y === y1) break;

        const doubled = error * 2;
        if (doubled >= dy) {
            error += dy;
            x += stepX;
        }
        if (doubled <= dx) {
            error += dx;
            y += stepY;
        }
    }

    return points;
}

/** The rectangle two corners span, whichever way round they are given. */
export function rectBetween([x0, y0]: Point, [x1, y1]: Point): Rect {
    return {
        x: Math.min(x0, x1),
        y: Math.min(y0, y1),
        width: Math.abs(x1 - x0) + 1,
        height: Math.abs(y1 - y0) + 1,
    };
}

export function rectPoints(from: Point, to: Point, filled: boolean): Point[] {
    const { x, y, width, height } = rectBetween(from, to);
    const points: Point[] = [];

    for (let row = y; row < y + height; row++) {
        for (let column = x; column < x + width; column++) {
            const onEdge = row === y || row === y + height - 1 || column === x || column === x + width - 1;
            if (filled || onEdge) points.push([column, row]);
        }
    }

    return points;
}

/** The ellipse that fits the rectangle two corners span. */
export function ellipsePoints(from: Point, to: Point, filled: boolean): Point[] {
    const { x, y, width, height } = rectBetween(from, to);
    const radiusX = width / 2;
    const radiusY = height / 2;
    const isInside = (column: number, row: number) => {
        const offsetX = (column + 0.5 - radiusX) / radiusX;
        const offsetY = (row + 0.5 - radiusY) / radiusY;

        return offsetX * offsetX + offsetY * offsetY <= 1;
    };
    const points: Point[] = [];

    for (let row = 0; row < height; row++) {
        for (let column = 0; column < width; column++) {
            if (!isInside(column, row)) continue;

            const onEdge =
                !isInside(column - 1, row) ||
                !isInside(column + 1, row) ||
                !isInside(column, row - 1) ||
                !isInside(column, row + 1);
            if (filled || onEdge) points.push([x + column, y + row]);
        }
    }

    return points;
}

/** Widens every point into a square brush of `size` cells. */
export function brushPoints(points: readonly Point[], size: number): Point[] {
    if (size <= 1) return [...points];

    const reach = Math.floor(size / 2);
    const seen = new Set<string>();
    const widened: Point[] = [];

    for (const [x, y] of points) {
        for (let dy = -reach; dy < size - reach; dy++) {
            for (let dx = -reach; dx < size - reach; dx++) {
                const key = `${x + dx},${y + dy}`;
                if (!seen.has(key)) {
                    seen.add(key);
                    widened.push([x + dx, y + dy]);
                }
            }
        }
    }

    return widened;
}

/** Adds the reflections of every point across the drawing's vertical and horizontal axes. */
export function mirrorPoints(
    points: readonly Point[],
    art: { width: number; height: number },
    axes: { x: boolean; y: boolean },
): Point[] {
    if (!axes.x && !axes.y) return [...points];

    const mirrored: Point[] = [];

    for (const [x, y] of points) {
        mirrored.push([x, y]);
        if (axes.x) mirrored.push([art.width - 1 - x, y]);
        if (axes.y) mirrored.push([x, art.height - 1 - y]);
        if (axes.x && axes.y) mirrored.push([art.width - 1 - x, art.height - 1 - y]);
    }

    return mirrored;
}

/** Drops the corner cells of a freehand stroke, so one-pixel lines come out without doubled corners. */
export function pixelPerfect(points: readonly Point[]): Point[] {
    const kept: Point[] = [];

    for (let index = 0; index < points.length; index++) {
        const previous = kept[kept.length - 1];
        const next = points[index + 1];
        const [x, y] = points[index];
        const isCorner =
            previous !== undefined &&
            next !== undefined &&
            (previous[0] === x || previous[1] === y) &&
            (next[0] === x || next[1] === y) &&
            previous[0] !== next[0] &&
            previous[1] !== next[1];

        if (!isCorner) kept.push([x, y]);
    }

    return kept;
}

/**
 * The cells that share the colour of the one at `x, y`: only those connected to it when `contiguous`,
 * otherwise all of them.
 */
export function region(art: Artwork, x: number, y: number, contiguous: boolean): Mask {
    const mask = new Uint8Array(art.cells.length);
    if (!inside(art, x, y)) return mask;

    const target = at(art, x, y);

    if (!contiguous) {
        art.cells.forEach((cell, index) => {
            if (cell === target) mask[index] = 1;
        });

        return mask;
    }

    const pending = [y * art.width + x];
    mask[pending[0]] = 1;

    while (pending.length > 0) {
        const index = pending.pop() as number;
        const column = index % art.width;
        const neighbours = [
            column > 0 ? index - 1 : -1,
            column < art.width - 1 ? index + 1 : -1,
            index - art.width,
            index + art.width,
        ];

        for (const neighbour of neighbours) {
            if (neighbour < 0 || neighbour >= art.cells.length || mask[neighbour] === 1) continue;
            if (art.cells[neighbour] !== target) continue;

            mask[neighbour] = 1;
            pending.push(neighbour);
        }
    }

    return mask;
}

/** Sets every cell of `mask` to `colour`. */
export function fillMask(art: Artwork, mask: Mask, colour: Cell): Artwork {
    return mapCells(art, (cell, index) => (mask[index] === 1 ? colour : cell));
}

export function replaceColour(art: Artwork, from: Cell, to: Cell, mask: Mask | null = null): Artwork {
    return mapCells(art, (cell, index) => (cell === from && (mask === null || mask[index] === 1) ? to : cell));
}

export function flip(art: Artwork, direction: 'horizontal' | 'vertical'): Artwork {
    const cells: Cell[] = [];

    for (let y = 0; y < art.height; y++) {
        for (let x = 0; x < art.width; x++) {
            cells.push(direction === 'horizontal' ? at(art, art.width - 1 - x, y) : at(art, x, art.height - 1 - y));
        }
    }

    return { ...art, cells };
}

/** Turns the drawing a quarter turn clockwise; its width and height swap. */
export function rotateQuarter(art: Artwork): Artwork {
    const cells: Cell[] = [];

    for (let y = 0; y < art.width; y++) {
        for (let x = 0; x < art.height; x++) {
            cells.push(at(art, y, art.height - 1 - x));
        }
    }

    return { width: art.height, height: art.width, cells };
}

export function rotateHalf(art: Artwork): Artwork {
    return { ...art, cells: [...art.cells].reverse() };
}

/** Moves the whole drawing; what leaves one side comes back on the other when `wrap`. */
export function shift(art: Artwork, dx: number, dy: number, wrap: boolean): Artwork {
    const cells: Cell[] = [];

    for (let y = 0; y < art.height; y++) {
        for (let x = 0; x < art.width; x++) {
            const sourceX = x - dx;
            const sourceY = y - dy;

            cells.push(
                wrap ? at(art, modulo(sourceX, art.width), modulo(sourceY, art.height)) : at(art, sourceX, sourceY),
            );
        }
    }

    return { ...art, cells };
}

/** Paints `colour` on the see-through cells that touch the drawing, giving it a one-pixel outline. */
export function outline(art: Artwork, colour: string): Artwork {
    return mapCells(art, (cell, index) => {
        if (cell !== null) return cell;

        const x = index % art.width;
        const y = Math.floor(index / art.width);
        const touches =
            at(art, x - 1, y) !== null ||
            at(art, x + 1, y) !== null ||
            at(art, x, y - 1) !== null ||
            at(art, x, y + 1) !== null;

        return touches ? colour : null;
    });
}

/** The smallest rectangle holding everything drawn, or null for an empty drawing. */
export function contentBounds(art: Artwork): Rect | null {
    return maskBounds(
        Uint8Array.from(art.cells, (cell) => (cell === null ? 0 : 1)),
        art.width,
    );
}

export function rectMask(art: { width: number; height: number }, rect: Rect): Mask {
    const mask = new Uint8Array(art.width * art.height);

    for (let y = Math.max(0, rect.y); y < Math.min(art.height, rect.y + rect.height); y++) {
        for (let x = Math.max(0, rect.x); x < Math.min(art.width, rect.x + rect.width); x++) {
            mask[y * art.width + x] = 1;
        }
    }

    return mask;
}

export function invertMask(mask: Mask): Mask {
    return mask.map((value) => (value === 1 ? 0 : 1));
}

export function maskBounds(mask: Mask, width: number): Rect | null {
    let left = Number.POSITIVE_INFINITY;
    let top = Number.POSITIVE_INFINITY;
    let right = -1;
    let bottom = -1;

    mask.forEach((value, index) => {
        if (value !== 1) return;

        const x = index % width;
        const y = Math.floor(index / width);
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
    });

    return right < 0 ? null : { x: left, y: top, width: right - left + 1, height: bottom - top + 1 };
}

/** A piece of a drawing lifted off it: its cells and which of them belong to it. */
export interface Piece {
    art: Artwork;
    shape: Mask;
}

/** Copies the cells of `mask` within `bounds` into a piece of their own. */
export function copyPiece(art: Artwork, mask: Mask, bounds: Rect): Piece {
    const cells: Cell[] = [];
    const shape = new Uint8Array(bounds.width * bounds.height);

    for (let y = 0; y < bounds.height; y++) {
        for (let x = 0; x < bounds.width; x++) {
            const index = (bounds.y + y) * art.width + bounds.x + x;
            const selected = inside(art, bounds.x + x, bounds.y + y) && mask[index] === 1;

            cells.push(selected ? art.cells[index] : null);
            shape[y * bounds.width + x] = selected ? 1 : 0;
        }
    }

    return { art: { width: bounds.width, height: bounds.height, cells }, shape };
}

/** Lays a piece on the drawing with its corner at `x, y`; its see-through cells leave the drawing alone. */
export function stamp(art: Artwork, piece: Artwork, x: number, y: number): Artwork {
    const cells = [...art.cells];

    piece.cells.forEach((cell, index) => {
        const targetX = x + (index % piece.width);
        const targetY = y + Math.floor(index / piece.width);
        if (cell !== null && inside(art, targetX, targetY)) cells[targetY * art.width + targetX] = cell;
    });

    return { ...art, cells };
}

/** Where a piece's shape lands on the drawing when its corner is at `x, y`. */
export function shapeMask(art: { width: number; height: number }, piece: Piece, x: number, y: number): Mask {
    const mask = new Uint8Array(art.width * art.height);

    piece.shape.forEach((value, index) => {
        const targetX = x + (index % piece.art.width);
        const targetY = y + Math.floor(index / piece.art.width);
        if (value === 1 && inside(art, targetX, targetY)) mask[targetY * art.width + targetX] = 1;
    });

    return mask;
}

/** The drawing as RGBA bytes, ready for a canvas. */
export function toRgba(art: Artwork): Uint8ClampedArray<ArrayBuffer> {
    const data = new Uint8ClampedArray(art.cells.length * 4);

    art.cells.forEach((cell, index) => {
        if (cell === null) return;

        const value = Number.parseInt(cell.slice(1), 16);
        data[index * 4] = (value >> 16) & 255;
        data[index * 4 + 1] = (value >> 8) & 255;
        data[index * 4 + 2] = value & 255;
        data[index * 4 + 3] = 255;
    });

    return data;
}

function modulo(value: number, by: number): number {
    return ((value % by) + by) % by;
}

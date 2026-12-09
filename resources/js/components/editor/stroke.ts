/** What a drag of the pointer does to a drawing, for each tool. Pure, so it is tested without a canvas. */
import {
    at,
    brushPoints,
    ellipsePoints,
    fillMask,
    inside,
    linePoints,
    mirrorPoints,
    paint,
    pixelPerfect,
    rectPoints,
    region,
    type Artwork,
    type Cell,
    type Mask,
    type Point,
} from '@/lib/artwork';
import { shade } from '@/lib/colour';
import type { ToolId, ToolOptions } from './tools';

export interface Gesture {
    tool: ToolId;
    /** The cells the pointer went through; for shapes, where it went down and where it is now. */
    path: readonly Point[];
    /** The colour to paint, or null to erase. For the shade tool, null darkens. */
    colour: Cell;
    options: ToolOptions;
    /** Whether Shift is held, which keeps lines at 45° and shapes square. */
    constrain: boolean;
    /** The selection: nothing outside it changes. */
    mask: Mask | null;
}

/** The drawing `base` becomes when the gesture is applied to it. */
export function applyGesture(base: Artwork, gesture: Gesture): Artwork {
    const { tool, path, colour, options, mask } = gesture;
    const first = path[0];
    const last = path[path.length - 1];
    if (first === undefined) return base;

    const spread = (points: readonly Point[], size = options.size) =>
        mirrorPoints(brushPoints(points, size), base, { x: options.mirrorX, y: options.mirrorY });

    switch (tool) {
        case 'pencil':
        case 'eraser': {
            const joined = join(path);
            const points = options.pixelPerfect && options.size === 1 ? pixelPerfect(joined) : joined;

            return paint(base, spread(points), tool === 'eraser' ? null : colour, mask);
        }
        case 'shade': {
            const cells = [...base.cells];

            for (const [x, y] of unique(spread(join(path)))) {
                const index = y * base.width + x;
                const cell = at(base, x, y);
                if (cell !== null && inside(base, x, y) && (mask === null || mask[index] === 1)) {
                    cells[index] = shade(cell, colour === null ? -1 : 1);
                }
            }

            return { ...base, cells };
        }
        case 'line':
            return paint(
                base,
                spread(linePoints(first, gesture.constrain ? snapLine(first, last) : last)),
                colour,
                mask,
            );
        case 'rect':
            return paint(
                base,
                spread(rectPoints(first, gesture.constrain ? snapSquare(first, last) : last, options.filled)),
                colour,
                mask,
            );
        case 'ellipse':
            return paint(
                base,
                spread(ellipsePoints(first, gesture.constrain ? snapSquare(first, last) : last, options.filled), 1),
                colour,
                mask,
            );
        case 'fill': {
            if (!inside(base, last[0], last[1])) return base;

            const area = region(base, last[0], last[1], options.contiguous);
            const allowed =
                mask === null ? area : area.map((value, index) => (value === 1 && mask[index] === 1 ? 1 : 0));

            return fillMask(base, allowed, colour);
        }
        default:
            return base;
    }
}

/** Moves the end of a line onto the nearest horizontal, vertical or diagonal through its start. */
export function snapLine([x0, y0]: Point, [x1, y1]: Point): Point {
    const dx = x1 - x0;
    const dy = y1 - y0;

    if (Math.abs(dx) > Math.abs(dy) * 2) return [x1, y0];
    if (Math.abs(dy) > Math.abs(dx) * 2) return [x0, y1];

    const side = Math.max(Math.abs(dx), Math.abs(dy));

    return [x0 + Math.sign(dx) * side, y0 + Math.sign(dy) * side];
}

/** Moves a corner so that the box it spans with `from` is square. */
export function snapSquare([x0, y0]: Point, [x1, y1]: Point): Point {
    const side = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));

    return [x0 + (x1 < x0 ? -side : side), y0 + (y1 < y0 ? -side : side)];
}

/** Fills the gaps a fast pointer leaves between the cells it reported. */
function join(path: readonly Point[]): Point[] {
    const joined: Point[] = [path[0]];

    for (let index = 1; index < path.length; index++) {
        joined.push(...linePoints(path[index - 1], path[index]).slice(1));
    }

    return joined;
}

function unique(points: readonly Point[]): Point[] {
    const seen = new Set<string>();

    return points.filter(([x, y]) => {
        const key = `${x},${y}`;
        if (seen.has(key)) return false;
        seen.add(key);

        return true;
    });
}

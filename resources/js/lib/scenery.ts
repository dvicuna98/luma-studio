/** Shapes the landing page draws: the launcher's wave, its ribbons of light, and a little island of pixels. */

import type { Artwork, Cell } from './artwork';

const round = (value: number) => Math.round(value * 100) / 100;

/**
 * The launcher's wave, as the top edge of its glass panel, made to repeat: one period is the launcher's
 * crest followed by its mirror image, so the line can slide sideways for ever without a seam.
 * It runs left to right from `x = 0`; `amplitude` is the distance from crest to trough.
 */
export function crestPath(period: number, amplitude: number, periods = 2): string {
    const w = period / 2;
    const a = amplitude;
    let path = `M0 ${round(a * 0.6)}`;

    for (let index = 0; index < periods; index++) {
        const x = (share: number) => round(index * period + w * share);

        path +=
            ` C${x(0.1)} ${round(a * 0.6)} ${x(0.2)} 0 ${x(0.3)} 0` +
            ` C${x(0.42)} 0 ${x(0.46)} ${a} ${x(0.58)} ${a}` +
            ` C${x(0.72)} ${a} ${x(0.86)} ${round(a * 0.15)} ${x(1)} ${round(a * 0.15)}` +
            ` C${x(1.14)} ${round(a * 0.15)} ${x(1.28)} ${a} ${x(1.42)} ${a}` +
            ` C${x(1.54)} ${a} ${x(1.58)} 0 ${x(1.7)} 0` +
            ` C${x(1.8)} 0 ${x(1.9)} ${round(a * 0.6)} ${x(2)} ${round(a * 0.6)}`;
    }

    return path;
}

/** The glass below the wave: the crest closed down to `depth`. */
export function panelPath(period: number, amplitude: number, depth: number, periods = 2): string {
    return `${crestPath(period, amplitude, periods)} L${round(period * periods)} ${depth} L0 ${depth} Z`;
}

/**
 * A band of light across a panel, as the launcher draws it: its upper edge runs from `startY` on the left
 * to `endY` on the right, bowing by `bend`, and the light fades out over `thickness` below that edge.
 * Every measure is a share of the panel's size.
 */
export interface Ribbon {
    startY: number;
    endY: number;
    bend: number;
    thickness: number;
    /** How bright the band is, 0 to 1. */
    light: number;
}

/** The three ribbons of the launcher's big panel. */
export const RIBBONS: readonly Ribbon[] = [
    { startY: 0.25, endY: 0, bend: 0.15, thickness: 0.16, light: 0.65 },
    { startY: 0.33, endY: 0.6, bend: -0.16, thickness: 0.2, light: 0.5 },
    { startY: 0.93, endY: 0.7, bend: 0.14, thickness: 0.18, light: 0.45 },
];

/** A ribbon's lit edge and the band below it, for a panel `width` by `height`. */
export function ribbonPaths(ribbon: Ribbon, width: number, height: number): { edge: string; band: string } {
    const startY = height * ribbon.startY;
    const endY = height * ribbon.endY;
    const bend = height * ribbon.bend;
    const thick = height * ribbon.thickness;
    const x1 = round(width * 0.36);
    const x2 = round(width * 0.64);
    const edge = `M0 ${round(startY)} C${x1} ${round(startY - bend)} ${x2} ${round(endY + bend)} ${width} ${round(endY)}`;
    const band =
        `${edge} L${width} ${round(endY + thick * 0.7)}` +
        ` C${x2} ${round(endY + bend + thick)} ${x1} ${round(startY - bend + thick * 1.5)} 0 ${round(startY + thick)} Z`;

    return { edge, band };
}

/** Builds a drawing from rows of characters, each standing for a colour; a space or dot is see-through. */
export function fromRows(rows: readonly string[], colours: Record<string, string>): Artwork {
    const width = Math.max(...rows.map((row) => row.length));
    const cells = rows.flatMap((row) => Array.from({ length: width }, (_, x): Cell => colours[row[x] ?? ' '] ?? null));

    return { width, height: rows.length, cells };
}

/** A number from 0 to 99 that is always the same for the same cell, to scatter detail without chance. */
function grain(x: number, y: number): number {
    let value = Math.imul(x + 11, 374_761_393) ^ Math.imul(y + 7, 668_265_263);
    value = Math.imul(value ^ (value >>> 13), 1_274_126_177);

    return ((value ^ (value >>> 16)) >>> 0) % 100;
}

const GRASS = { base: '#7fae42', light: '#9cc656', dark: '#5f8f36', lip: '#3f7430' };
const EARTH = { lit: '#9f6a39', shade: '#653a20', fleck: '#c58848' };
const ROCK = { lit: '#827973', shade: '#5c5450', fleck: '#a89f98' };

/**
 * A floating island seen from the launcher's angle: a diamond of grass twice as wide as it is deep, with
 * earth below its front edges and rock tapering to a point underneath. Light comes from the left.
 * The grass is `width` wide and `width / 2` deep, starting at the top of the drawing.
 */
export function islandArt(width = 200, cliff = 12, depth = 44): Artwork {
    const half = width / 2;
    const centreY = width / 4;
    const height = Math.round(width / 2 + cliff + depth);
    const cells: Cell[] = Array.from<Cell>({ length: width * height }).fill(null);

    for (let x = 0; x < width; x++) {
        const dx = x + 0.5 - half;
        const reach = centreY - Math.abs(dx) / 2;
        const top = Math.round(centreY - reach);
        const front = Math.round(centreY + reach);
        const lit = dx < 0;

        for (let y = top; y < front; y++) {
            const speck = grain(x, y);
            const nearFront = front - y <= 1;

            cells[y * width + x] = nearFront
                ? GRASS.light
                : speck < 7
                  ? GRASS.light
                  : speck < 13
                    ? GRASS.dark
                    : GRASS.base;
        }

        // The underside hangs deepest in the middle and breaks into uneven steps towards the tips.
        const taper = 1 - Math.pow(Math.abs(dx) / half, 1.7);
        const step = 0.72 + (grain(Math.floor(x / 5), 0) % 28) / 100;
        const hang = Math.max(2, Math.round(cliff * Math.min(1, taper * 3) + depth * taper * taper * step));

        for (let y = front; y < Math.min(height, front + hang); y++) {
            const below = y - front;
            const speck = grain(x, y);
            const material = below < cliff ? EARTH : ROCK;

            cells[y * width + x] =
                below < 2
                    ? GRASS.lip
                    : y === front + hang - 1
                      ? ROCK.shade
                      : speck < 8
                        ? material.fleck
                        : lit
                          ? material.lit
                          : material.shade;
        }
    }

    return { width, height, cells };
}

/** Where something stands on the island's grass: across and towards the viewer, in the island's pixels. */
export interface Standing {
    x: number;
    y: number;
}

/** Whether a spot lies on the grass of an island `width` wide, a little way in from its edge. */
export function onGrass(spot: Standing, width: number, margin = 2): boolean {
    return Math.abs(spot.x - width / 2) / 2 + Math.abs(spot.y - width / 4) <= width / 4 - margin;
}

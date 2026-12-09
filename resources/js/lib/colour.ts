/** Colours are written `#rrggbb`, lowercase, everywhere in the editor. */
export type Rgb = readonly [number, number, number];

/** Hue in degrees, saturation and value from 0 to 1. */
export interface Hsv {
    h: number;
    s: number;
    v: number;
}

export interface Adjustment {
    /** Each from -1 to 1; 0 leaves the colour alone. */
    brightness: number;
    contrast: number;
    saturation: number;
}

export const NO_ADJUSTMENT: Adjustment = { brightness: 0, contrast: 0, saturation: 0 };

export function parseHex(hex: string): Rgb {
    const value = Number.parseInt(hex.slice(1), 16);

    return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

export function toHex(red: number, green: number, blue: number): string {
    const channel = (value: number) => clampByte(value).toString(16).padStart(2, '0');

    return `#${channel(red)}${channel(green)}${channel(blue)}`;
}

/** Reads what a person types: `#abc`, `abc`, `#aabbcc` or `AABBCC`. Returns null for anything else. */
export function normaliseHex(text: string): string | null {
    const digits = text.trim().replace(/^#/, '').toLowerCase();

    if (/^[0-9a-f]{6}$/.test(digits)) return `#${digits}`;
    if (/^[0-9a-f]{3}$/.test(digits)) return `#${digits.replace(/./g, '$&$&')}`;

    return null;
}

export function toHsv(hex: string): Hsv {
    const [red, green, blue] = parseHex(hex).map((channel) => channel / 255);
    const max = Math.max(red, green, blue);
    const delta = max - Math.min(red, green, blue);
    let hue = 0;

    if (delta > 0) {
        if (max === red) hue = ((green - blue) / delta) % 6;
        else if (max === green) hue = (blue - red) / delta + 2;
        else hue = (red - green) / delta + 4;
    }

    return { h: (hue * 60 + 360) % 360, s: max === 0 ? 0 : delta / max, v: max };
}

export function fromHsv({ h, s, v }: Hsv): string {
    const chroma = v * s;
    const sector = (((h % 360) + 360) % 360) / 60;
    const second = chroma * (1 - Math.abs((sector % 2) - 1));
    const [red, green, blue] = [
        [chroma, second, 0],
        [second, chroma, 0],
        [0, chroma, second],
        [0, second, chroma],
        [second, 0, chroma],
        [chroma, 0, second],
    ][Math.min(5, Math.floor(sector))];
    const lift = v - chroma;

    return toHex((red + lift) * 255, (green + lift) * 255, (blue + lift) * 255);
}

/**
 * A lighter (positive `steps`) or darker shade of a colour, the way pixel artists build a ramp: lighter
 * shades lose a little saturation, darker ones gain it.
 */
export function shade(hex: string, steps: number): string {
    const { h, s, v } = toHsv(hex);

    return fromHsv({ h, s: clamp(s - steps * 0.05, 0, 1), v: clamp(v + steps * 0.09, 0, 1) });
}

export function adjust(hex: string, { brightness, contrast, saturation }: Adjustment): string {
    const factor = contrast >= 0 ? 1 + contrast * 2 : 1 + contrast;
    const [red, green, blue] = parseHex(hex).map((channel) => (channel - 128) * factor + 128 + brightness * 255);
    const grey = red * 0.299 + green * 0.587 + blue * 0.114;
    const keep = 1 + saturation;

    return toHex(grey + (red - grey) * keep, grey + (green - grey) * keep, grey + (blue - grey) * keep);
}

/** How far apart two colours look; weighted so that it follows the eye better than plain distance. */
export function distance(a: Rgb, b: Rgb): number {
    const mean = (a[0] + b[0]) / 2;
    const red = a[0] - b[0];
    const green = a[1] - b[1];
    const blue = a[2] - b[2];

    return (2 + mean / 256) * red * red + 4 * green * green + (2 + (255 - mean) / 256) * blue * blue;
}

/** The index of the palette colour closest to `colour`. */
export function nearest(palette: readonly Rgb[], colour: Rgb): number {
    let best = 0;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (let index = 0; index < palette.length; index++) {
        const candidate = distance(palette[index], colour);
        if (candidate < bestDistance) {
            best = index;
            bestDistance = candidate;
        }
    }

    return best;
}

/** Whether text on this colour should be light. */
export function isDark(hex: string): boolean {
    const [red, green, blue] = parseHex(hex);

    return red * 0.299 + green * 0.587 + blue * 0.114 < 140;
}

export function clamp(value: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, value));
}

function clampByte(value: number): number {
    return clamp(Math.round(value), 0, 255);
}

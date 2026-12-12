// What the pack page's playground needs around the launcher's engine: loading it, moving its
// pictures in and out of the browser's colour order, and placing a pointer on its pixels.

/** The launcher's engine and island rules, loaded the first time a page asks: about 900 kB. */
export function loadPlayground() {
    return import('@/vendor/luma-playground/luma-playground.mjs');
}

export type PlaygroundModule = Awaited<ReturnType<typeof loadPlayground>>;

/** What the server hands the playground: the pack as an export would carry it, and what still keeps it from one. */
export interface PlaygroundPack {
    export: { pack: unknown; files: Record<string, string> };
    problems: string[];
}

/**
 * The phone the playground stands in for: 1080 by 2400 pixels at 420 dpi, as most are. One of
 * its density-independent pixels is drawn as one CSS pixel, so a scene shows at its size on a phone.
 */
export const PHONE = { width: 1080, height: 2400, density: 2.625 } as const;

/** The screen of that phone in CSS pixels. */
export const PHONE_SCREEN = {
    width: Math.round(PHONE.width / PHONE.density),
    height: Math.round(PHONE.height / PHONE.density),
};

/** How large a frame of [width] by [height] engine pixels, each [pixelSize] phone pixels across, shows. */
export function frameCssSize(width: number, height: number, pixelSize: number): { width: number; height: number } {
    return {
        width: Math.min(PHONE_SCREEN.width, (width * pixelSize) / PHONE.density),
        height: (height * pixelSize) / PHONE.density,
    };
}

/** Paints the engine's ARGB pixels into a canvas's RGBA bytes. */
export function paintArgb(argb: Int32Array, rgba: Uint8ClampedArray): void {
    for (let i = 0, j = 0; i < argb.length; i++, j += 4) {
        const pixel = argb[i];
        rgba[j] = (pixel >>> 16) & 0xff;
        rgba[j + 1] = (pixel >>> 8) & 0xff;
        rgba[j + 2] = pixel & 0xff;
        rgba[j + 3] = pixel >>> 24;
    }
}

/** A canvas's RGBA bytes as the engine's ARGB pixels. */
export function argbOf(rgba: Uint8ClampedArray | Uint8Array): Int32Array {
    const argb = new Int32Array(rgba.length / 4);
    for (let i = 0, j = 0; i < argb.length; i++, j += 4) {
        argb[i] = (rgba[j + 3] << 24) | (rgba[j] << 16) | (rgba[j + 1] << 8) | rgba[j + 2];
    }
    return argb;
}

export function bytesOfBase64(text: string): Uint8Array {
    const binary = atob(text);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
}

/** Where a pointer at ([x], [y]) in the page falls on a frame of [width] by [height] engine pixels drawn in [box]. */
export function pointOnFrame(
    x: number,
    y: number,
    box: { left: number; top: number; width: number; height: number },
    width: number,
    height: number,
): [number, number] {
    const column = Math.floor(((x - box.left) / box.width) * width);
    const row = Math.floor(((y - box.top) / box.height) * height);
    return [Math.min(width - 1, Math.max(0, column)), Math.min(height - 1, Math.max(0, row))];
}

/** 13.5 as "13:30". */
export function clockOf(hour: number): string {
    const minutes = Math.round(hour * 60);
    return `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** 90 minutes as "1 h 30 min". */
export function durationOf(minutes: number): string {
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}

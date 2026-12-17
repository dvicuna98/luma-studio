// Pictures in and out of the browser: read into plain bytes, and written back as PNG files or URLs.

import { paintArgb } from './playground';

export interface RgbaPicture {
    width: number;
    height: number;
    rgba: Uint8ClampedArray<ArrayBuffer>;
}

/** The pixels of a picture file, scaled down when one of its sides is longer than `longest`. */
export async function readPicture(file: Blob, longest = Infinity): Promise<RgbaPicture> {
    const bitmap = await createImageBitmap(file, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
    const scale = Math.min(1, longest / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);

    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser cannot read pictures');
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const { width, height } = canvas;
    return { width, height, rgba: context.getImageData(0, 0, width, height).data as Uint8ClampedArray<ArrayBuffer> };
}

export async function fetchPicture(url: string): Promise<RgbaPicture> {
    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) throw new Error(`${url}: ${response.status}`);

    return readPicture(await response.blob());
}

function canvasOf({ width, height, rgba }: RgbaPicture): HTMLCanvasElement {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')?.putImageData(new ImageData(rgba, width, height), 0, 0);

    return canvas;
}

export function pngFile(picture: RgbaPicture, name: string): Promise<File> {
    return new Promise((resolve, reject) => {
        canvasOf(picture).toBlob((blob) => {
            if (blob) resolve(new File([blob], name, { type: 'image/png' }));
            else reject(new Error('This browser cannot write pictures'));
        }, 'image/png');
    });
}

/** A small picture of the engine's as a URL for an <img>. */
export function urlOfArgb(picture: { width: number; height: number; argb: Int32Array }): string {
    const rgba = new Uint8ClampedArray(picture.argb.length * 4);
    paintArgb(picture.argb, rgba);

    return canvasOf({ width: picture.width, height: picture.height, rgba }).toDataURL();
}

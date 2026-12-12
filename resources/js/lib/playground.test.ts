import { describe, expect, it } from 'vitest';
import {
    argbOf,
    bytesOfBase64,
    clockOf,
    durationOf,
    frameCssSize,
    paintArgb,
    PHONE_SCREEN,
    pointOnFrame,
} from './playground';

describe('the playground', () => {
    it('turns the engine pixels into canvas bytes and back', () => {
        const argb = new Int32Array([0xff102030 | 0, 0x80ffeedd | 0, 0]);
        const rgba = new Uint8ClampedArray(argb.length * 4);
        paintArgb(argb, rgba);
        expect(Array.from(rgba)).toEqual([0x10, 0x20, 0x30, 0xff, 0xff, 0xee, 0xdd, 0x80, 0, 0, 0, 0]);
        expect(Array.from(argbOf(rgba))).toEqual(Array.from(argb));
    });

    it('reads base64', () => {
        expect(Array.from(bytesOfBase64('AAEC/w=='))).toEqual([0, 1, 2, 255]);
    });

    it('shows a frame at its size on the phone', () => {
        // The island across the top: 360 engine pixels, three phone pixels each.
        expect(frameCssSize(360, 240, 3)).toEqual({ width: PHONE_SCREEN.width, height: (240 * 3) / 2.625 });
        expect(PHONE_SCREEN).toEqual({ width: 411, height: 914 });
    });

    it('places a pointer on the engine pixels under it', () => {
        const box = { left: 100, top: 50, width: 400, height: 200 };
        expect(pointOnFrame(100, 50, box, 200, 100)).toEqual([0, 0]);
        expect(pointOnFrame(301, 151, box, 200, 100)).toEqual([100, 50]);
        expect(pointOnFrame(900, -5, box, 200, 100)).toEqual([199, 0]);
    });

    it('writes hours and durations', () => {
        expect(clockOf(13.5)).toBe('13:30');
        expect(clockOf(0)).toBe('00:00');
        expect(clockOf(23.99)).toBe('23:59');
        expect(durationOf(45)).toBe('45 min');
        expect(durationOf(120)).toBe('2 h');
        expect(durationOf(90)).toBe('1 h 30 min');
    });
});

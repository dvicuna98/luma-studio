import { describe, expect, test } from 'vite-plus/test';
import { adjust, fromHsv, isDark, nearest, normaliseHex, parseHex, shade, toHex, toHsv, NO_ADJUSTMENT } from './colour';

describe('colours', () => {
    test('hex is read and written', () => {
        expect(parseHex('#7b6bc4')).toEqual([123, 107, 196]);
        expect(toHex(123, 107, 196)).toBe('#7b6bc4');
        expect(toHex(300, -5, 12.4)).toBe('#ff000c');
    });

    test('what a person types is tidied or refused', () => {
        expect(normaliseHex(' ABC ')).toBe('#aabbcc');
        expect(normaliseHex('#7B6BC4')).toBe('#7b6bc4');
        expect(normaliseHex('#12345')).toBeNull();
        expect(normaliseHex('<script>')).toBeNull();
    });

    test('hue, saturation and value round-trip', () => {
        for (const hex of ['#000000', '#ffffff', '#7b6bc4', '#ff8a2a', '#3f7430']) {
            expect(fromHsv(toHsv(hex))).toBe(hex);
        }
        expect(toHsv('#ff0000')).toEqual({ h: 0, s: 1, v: 1 });
    });

    test('shades get lighter or darker', () => {
        const value = (hex: string) => toHsv(hex).v;

        expect(value(shade('#808080', 1))).toBeGreaterThan(value('#808080'));
        expect(value(shade('#808080', -1))).toBeLessThan(value('#808080'));
    });

    test('no adjustment changes nothing', () => {
        expect(adjust('#7b6bc4', NO_ADJUSTMENT)).toBe('#7b6bc4');
        expect(adjust('#7b6bc4', { ...NO_ADJUSTMENT, saturation: -1 })).toBe('#7a7a7a');
    });

    test('the closest palette colour wins', () => {
        const palette = ['#000000', '#ffffff', '#ff0000'].map(parseHex);

        expect(nearest(palette, parseHex('#ee1111'))).toBe(2);
        expect(nearest(palette, parseHex('#101010'))).toBe(0);
    });

    test('dark colours are told from light ones', () => {
        expect(isDark('#202020')).toBe(true);
        expect(isDark('#f0f0f0')).toBe(false);
    });
});

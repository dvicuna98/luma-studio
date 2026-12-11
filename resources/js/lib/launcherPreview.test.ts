import { describe, expect, it } from 'vitest';
import { lit, scenePixels } from './launcherPreview';

describe('the island light', () => {
    it('leaves colours as they are by day', () => {
        expect(lit('#7fae42', 'day', false)).toEqual([0x7f, 0xae, 0x42]);
    });

    it('dims and cools them at night, except colours that glow', () => {
        const [r, , b] = lit('#ffd27a', 'night', false);
        expect(r).toBeLessThan(0xff);
        expect(b / r).toBeGreaterThan(0x7a / 0xff);
        expect(lit('#ffd27a', 'night', true)).toEqual([0xff, 0xd2, 0x7a]);
    });

    it('warms them at dusk', () => {
        const [r, , b] = lit('#808080', 'dusk', false);
        expect(r).toBeGreaterThan(b);
    });
});

describe('a drawing standing on its tile', () => {
    const art = { width: 2, height: 2, cells: ['#ff0000', null, null, '#00ff00'] };

    it('leaves room for the tile under the drawing and keeps transparency', () => {
        const picture = scenePixels(art, 'day', 'meadow', new Set());
        expect(picture.width).toBeGreaterThanOrEqual(16);
        expect(picture.height).toBeGreaterThan(art.height);
        expect(picture.data[3]).toBe(0);
    });

    it('draws the red pixel of the drawing somewhere above the tile', () => {
        const { data } = scenePixels(art, 'day', 'snow', new Set());
        let red = false;
        for (let at = 0; at < data.length; at += 4)
            if (data[at] === 255 && data[at + 1] === 0 && data[at + 3] === 255) red = true;
        expect(red).toBe(true);
    });
});

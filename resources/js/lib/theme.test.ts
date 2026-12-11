import { describe, expect, it } from 'vitest';
import { BLANK_THEME, readTheme, writeTheme } from './theme';

describe('theme files', () => {
    it('go there and back', () => {
        const theme = {
            ...BLANK_THEME,
            name: 'Dusk',
            surface: 'glass' as const,
            light: { accent: '#7A5CF0' },
            dark: { ink: '#F2EEFF' },
            settings: { immersiveScene: 'true', columns: '4', scene: 'island' },
            wallpaper: 'pictures/dusk.webp',
            lookWallpapers: { snow: 'pictures/dusk-snow.webp' },
        };
        expect(readTheme(writeTheme(theme))).toEqual(theme);
    });

    it('write settings as the launcher reads them', () => {
        const file = JSON.parse(
            writeTheme({
                ...BLANK_THEME,
                name: 'X',
                settings: { immersiveScene: 'true', columns: '5', scene: 'room' },
            }),
        );
        expect(file.settings).toEqual({ immersiveScene: true, columns: 5, scene: 'room' });
        expect(file.format).toBe(1);
    });

    it('leave out what is not a colour or a setting the editor knows, and keep values in range', () => {
        const theme = readTheme(
            JSON.stringify({
                name: 'X',
                light: { accent: 'red', ink: '#112233' },
                settings: { columns: 99, lockCode: '1' },
                iconCorner: 9,
            }),
        );
        expect(theme.light).toEqual({ ink: '#112233' });
        expect(theme.settings).toEqual({});
        expect(JSON.parse(writeTheme(theme)).iconCorner).toBe(0.5);
    });

    it('read nothing from what is not JSON', () => {
        expect(readTheme('{nope')).toEqual(BLANK_THEME);
        expect(readTheme(null)).toEqual(BLANK_THEME);
    });
});

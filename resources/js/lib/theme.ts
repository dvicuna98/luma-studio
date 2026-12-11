/** A LUMA theme file (LUMA's docs/themes.md): what the theme editor shows, and the file it writes. */

export const COLOUR_TOKENS = [
    'surface',
    'card',
    'groove',
    'ceramic',
    'frost',
    'ice',
    'accent',
    'accentSoft',
    'ink',
    'inkSoft',
    'glass',
    'reliefLight',
    'reliefDark',
    'backdropLens',
    'backdropUpper',
    'backdropSolid',
    'backdropMiddle',
    'backdropLower',
    'poolTop',
    'poolSide',
    'poolFoot',
] as const;

export type ColourToken = (typeof COLOUR_TOKENS)[number];

/** Launcher settings a theme may ask for that the editor offers, with the values each takes. */
export const PRESETS = {
    scene: ['island', 'room'],
    immersiveScene: ['true', 'false'],
    appDrawer: ['true', 'false'],
    dock: ['true', 'false'],
    spacesPage: ['true', 'false'],
    glassPanel: ['true', 'false'],
    searchBar: ['true', 'false'],
    themedIcons: ['true', 'false'],
    labels: ['true', 'false'],
    columns: ['3', '4', '5', '6'],
    rows: ['4', '5', '6', '7'],
    pageEffect: ['slide', 'fade', 'depth', 'cube'],
} as const;

export type PresetKey = keyof typeof PRESETS;

export interface Theme {
    name: string;
    surface: 'soft' | 'glass';
    icons: 'duotone' | 'original';
    iconCorner: number;
    cornerScale: number;
    ribbons: boolean;
    light: Partial<Record<ColourToken, string>>;
    dark: Partial<Record<ColourToken, string>>;
    settings: Partial<Record<PresetKey, string>>;
    wallpaper: string | null;
    lookWallpapers: Record<string, string>;
}

export const BLANK_THEME: Theme = {
    name: '',
    surface: 'soft',
    icons: 'duotone',
    iconCorner: 0.3,
    cornerScale: 1,
    ribbons: true,
    light: {},
    dark: {},
    settings: {},
    wallpaper: null,
    lookWallpapers: {},
};

const COLOUR = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i;

function colours(value: unknown): Partial<Record<ColourToken, string>> {
    if (typeof value !== 'object' || value === null) return {};
    const result: Partial<Record<ColourToken, string>> = {};
    for (const token of COLOUR_TOKENS) {
        const colour = (value as Record<string, unknown>)[token];
        if (typeof colour === 'string' && COLOUR.test(colour)) result[token] = colour.toUpperCase();
    }
    return result;
}

/** The theme in a theme file's text; anything it cannot read takes the blank theme's value. */
export function readTheme(text: string | null): Theme {
    if (!text) return BLANK_THEME;
    let json: Record<string, unknown>;
    try {
        json = JSON.parse(text);
    } catch {
        return BLANK_THEME;
    }
    const settings: Partial<Record<PresetKey, string>> = {};
    const wishes = (json.settings ?? {}) as Record<string, unknown>;
    for (const key of Object.keys(PRESETS) as PresetKey[]) {
        const value = wishes[key];
        const text =
            typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? `${value}` : null;
        if (text !== null && (PRESETS[key] as readonly string[]).includes(text)) settings[key] = text;
    }
    const lookWallpapers: Record<string, string> = {};
    for (const [look, path] of Object.entries((json.lookWallpapers ?? {}) as Record<string, unknown>)) {
        if (typeof path === 'string') lookWallpapers[look] = path;
    }
    return {
        name: typeof json.name === 'string' ? json.name : '',
        surface: json.surface === 'glass' ? 'glass' : 'soft',
        icons: json.icons === 'original' ? 'original' : 'duotone',
        iconCorner: typeof json.iconCorner === 'number' ? json.iconCorner : 0.3,
        cornerScale: typeof json.cornerScale === 'number' ? json.cornerScale : 1,
        ribbons: json.ribbons !== false,
        light: colours(json.light),
        dark: colours(json.dark),
        settings,
        wallpaper: typeof json.wallpaper === 'string' ? json.wallpaper : null,
        lookWallpapers,
    };
}

/** The theme file for `theme`, leaving out what is left as LUMA has it. */
export function writeTheme(theme: Theme): string {
    const file: Record<string, unknown> = {
        format: 1,
        name: theme.name.trim().slice(0, 40),
        surface: theme.surface,
        icons: theme.icons,
        iconCorner: Math.min(0.5, Math.max(0, theme.iconCorner)),
        cornerScale: Math.min(2, Math.max(0.25, theme.cornerScale)),
        ribbons: theme.ribbons,
    };
    if (Object.keys(theme.light).length) file.light = theme.light;
    if (Object.keys(theme.dark).length) file.dark = theme.dark;
    const settings: Record<string, string | boolean | number> = {};
    for (const [key, value] of Object.entries(theme.settings)) {
        if (value === undefined) continue;
        settings[key] =
            value === 'true' ? true : value === 'false' ? false : /^\d+$/.test(value) ? Number(value) : value;
    }
    if (Object.keys(settings).length) file.settings = settings;
    if (theme.wallpaper) file.wallpaper = theme.wallpaper;
    if (Object.keys(theme.lookWallpapers).length) file.lookWallpapers = theme.lookWallpapers;
    return JSON.stringify(file, null, 2);
}

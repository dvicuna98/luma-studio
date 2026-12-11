import { useForm } from '@inertiajs/react';
import { useState } from 'react';
import Pictures, { PictureSelect } from '@/components/pack/Pictures';
import { Button, Card, Field, Segmented, Slider, Switch } from '@/components/ui';
import {
    COLOUR_TOKENS,
    PRESETS,
    readTheme,
    writeTheme,
    type ColourToken,
    type PresetKey,
    type Theme,
} from '@/lib/theme';
import type { PackContent, PackSummary } from '@/types';

/** What each colour paints, in the words of LUMA's theme guide. */
const TOKEN_LABELS: Record<ColourToken, string> = {
    surface: 'Settings background',
    card: 'Cards and knobs',
    groove: 'Tracks of switches',
    ceramic: 'Raised tiles',
    frost: 'Secondary fill',
    ice: 'Cool highlight',
    accent: 'Accent',
    accentSoft: 'Soft accent',
    ink: 'Text',
    inkSoft: 'Secondary text',
    glass: 'Glass tint',
    reliefLight: 'Light relief',
    reliefDark: 'Dark relief',
    backdropLens: 'Panel lip',
    backdropUpper: 'Panel top',
    backdropSolid: 'Panel body',
    backdropMiddle: 'Panel middle',
    backdropLower: 'Panel foot',
    poolTop: 'Wash, top',
    poolSide: 'Wash, side',
    poolFoot: 'Wash, foot',
};

const PRESET_LABELS: Record<PresetKey, string> = {
    scene: 'Living scene',
    immersiveScene: 'Scene on a page of its own',
    appDrawer: 'App list',
    dock: 'Dock',
    spacesPage: 'Spaces page',
    glassPanel: 'Glass panel behind the pages',
    searchBar: 'Search bar',
    themedIcons: 'Themed icons',
    labels: 'Labels under icons',
    columns: 'Columns',
    rows: 'Rows',
    pageEffect: 'Page effect',
};

/** What LUMA paints a colour with when the theme leaves it out, roughly: enough for the preview. */
const FALLBACK: Record<'light' | 'dark', Partial<Record<ColourToken, string>>> = {
    light: {
        surface: '#ECEFF6',
        card: '#F7F8FC',
        accent: '#7A5CF0',
        ink: '#1F2333',
        inkSoft: '#5D6378',
        glass: '#FFFFFF',
        backdropSolid: '#E4E8F2',
    },
    dark: {
        surface: '#1B1E2B',
        card: '#252938',
        accent: '#A58BFF',
        ink: '#EEF0F8',
        inkSoft: '#A7ADC2',
        glass: '#3A3F55',
        backdropSolid: '#22263A',
    },
};

function Phone({ theme, mode }: { theme: Theme; mode: 'light' | 'dark' }) {
    const colour = (token: ColourToken) => theme[mode][token] ?? FALLBACK[mode][token] ?? '#888888';
    const radius = 18 * theme.cornerScale;
    const tile = 36;

    return (
        <div
            className="w-40 overflow-hidden rounded-[28px] border-4 border-ink/20 p-3 text-[9px]"
            style={{ background: colour('backdropSolid'), color: colour('ink') }}
        >
            <div className="mb-2 font-semibold">12:30</div>
            <div
                className="mb-3 h-6 rounded-full px-2 py-1"
                style={{ background: colour('card'), color: colour('inkSoft'), borderRadius: radius }}
            >
                Search
            </div>
            <div className="grid grid-cols-4 gap-1.5">
                {Array.from({ length: 12 }, (_, index) => (
                    <span
                        key={index}
                        className="block"
                        style={{
                            width: tile / 1.4,
                            height: tile / 1.4,
                            borderRadius: (tile / 1.4) * theme.iconCorner,
                            background: index % 3 === 0 ? colour('accent') : colour('card'),
                        }}
                    />
                ))}
            </div>
            <div
                className="mt-4 flex h-8 items-center justify-around px-2"
                style={{ background: colour('glass'), borderRadius: radius, opacity: 0.85 }}
            >
                <span className="size-4 rounded-full" style={{ background: colour('accent') }} />
                <span className="size-4 rounded-full" style={{ background: colour('card') }} />
                <span className="size-4 rounded-full" style={{ background: colour('card') }} />
            </div>
        </div>
    );
}

export default function ThemeSection({
    pack,
    content,
    editable,
}: {
    pack: PackSummary;
    content: PackContent;
    editable: boolean;
}) {
    const [theme, setTheme] = useState<Theme>(() => readTheme(content.theme));
    const [mode, setMode] = useState<'light' | 'dark'>('light');
    const form = useForm({ theme: content.theme ?? '' });
    const change = (patch: Partial<Theme>) => setTheme({ ...theme, ...patch });
    const setColour = (token: ColourToken, colour: string | null) => {
        const { [token]: _, ...rest } = theme[mode];
        change({ [mode]: colour ? { ...rest, [token]: colour.toUpperCase() } : rest });
    };
    const setPreset = (key: PresetKey, value: string) => {
        const { [key]: _, ...rest } = theme.settings;
        change({ settings: value ? { ...rest, [key]: value } : rest });
    };
    const save = (text: string) => {
        form.transform(() => ({ theme: text }));
        form.put(`/packs/${pack.id}/theme`, { preserveScroll: true });
    };

    return (
        <div className="max-w-5xl animate-fade space-y-6">
            <Card>
                <h3 className="text-lg font-medium">Theme</h3>
                <p className="mt-1 text-sm text-ink-soft">
                    The colours and shapes of the whole launcher, and the settings it asks for. A pack with a theme
                    shows it in Look &amp; feel → Theme once the pack is installed.
                </p>
                <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_auto]">
                    <div className="space-y-4">
                        <Field
                            label="Name"
                            maxLength={40}
                            value={theme.name}
                            onChange={(event) => change({ name: event.target.value })}
                            error={form.errors.theme}
                        />
                        <div className="flex flex-wrap gap-6">
                            <div>
                                <span className="mb-1.5 block text-xs font-medium text-ink-soft">Surfaces</span>
                                <Segmented
                                    label="Surfaces"
                                    size="sm"
                                    value={theme.surface}
                                    onChange={(surface) => change({ surface })}
                                    options={[
                                        { value: 'soft', label: 'Soft' },
                                        { value: 'glass', label: 'Glass' },
                                    ]}
                                />
                            </div>
                            <div>
                                <span className="mb-1.5 block text-xs font-medium text-ink-soft">Icons</span>
                                <Segmented
                                    label="Icons"
                                    size="sm"
                                    value={theme.icons}
                                    onChange={(icons) => change({ icons })}
                                    options={[
                                        { value: 'duotone', label: 'In the palette' },
                                        { value: 'original', label: 'Their own colours' },
                                    ]}
                                />
                            </div>
                            <Switch
                                checked={theme.ribbons}
                                onChange={(ribbons) => change({ ribbons })}
                                label="Bands of light"
                            />
                        </div>
                        <Slider
                            label="Icon corners"
                            value={theme.iconCorner}
                            min={0}
                            max={0.5}
                            step={0.02}
                            onChange={(iconCorner) => change({ iconCorner })}
                            format={(value) => `${Math.round(value * 200)}%`}
                        />
                        <Slider
                            label="Pane corners"
                            value={theme.cornerScale}
                            min={0.25}
                            max={2}
                            step={0.05}
                            onChange={(cornerScale) => change({ cornerScale })}
                            format={(value) => `${value.toFixed(2)}×`}
                        />
                        <div>
                            <div className="mb-2 flex items-center justify-between">
                                <span className="text-xs font-medium text-ink-soft">
                                    Colours (leave any as LUMA has it)
                                </span>
                                <Segmented
                                    label="Mode"
                                    size="sm"
                                    value={mode}
                                    onChange={setMode}
                                    options={[
                                        { value: 'light', label: 'Light' },
                                        { value: 'dark', label: 'Dark' },
                                    ]}
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                {COLOUR_TOKENS.map((token) => {
                                    const value = theme[mode][token];
                                    return (
                                        <label key={token} className="soft flex items-center gap-2 p-2 text-xs">
                                            <input
                                                type="color"
                                                aria-label={TOKEN_LABELS[token]}
                                                value={(value ?? FALLBACK[mode][token] ?? '#888888').slice(0, 7)}
                                                onChange={(event) => setColour(token, event.target.value)}
                                            />
                                            <span className="flex-1">{TOKEN_LABELS[token]}</span>
                                            {value && (
                                                <button
                                                    type="button"
                                                    className="text-ink-soft hover:text-bad"
                                                    onClick={() => setColour(token, null)}
                                                >
                                                    ×
                                                </button>
                                            )}
                                        </label>
                                    );
                                })}
                            </div>
                        </div>
                        <div>
                            <span className="mb-2 block text-xs font-medium text-ink-soft">
                                Settings the theme asks for
                            </span>
                            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                                {(Object.keys(PRESETS) as PresetKey[]).map((key) => (
                                    <label key={key} className="block text-xs font-medium text-ink-soft">
                                        {PRESET_LABELS[key]}
                                        <select
                                            className="field mt-1"
                                            value={theme.settings[key] ?? ''}
                                            onChange={(event) => setPreset(key, event.target.value)}
                                        >
                                            <option value="">As the person has it</option>
                                            {PRESETS[key].map((value) => (
                                                <option key={value} value={value}>
                                                    {value === 'true' ? 'On' : value === 'false' ? 'Off' : value}
                                                </option>
                                            ))}
                                        </select>
                                    </label>
                                ))}
                            </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                            <PictureSelect
                                label="Wallpaper (optional)"
                                pictures={content.pictures}
                                value={theme.wallpaper}
                                onChange={(wallpaper) => change({ wallpaper })}
                            />
                            {['snow', ...content.looks.map((look) => look.key)].map((look) => (
                                <PictureSelect
                                    key={look}
                                    label={`Wallpaper while the island wears ${look}`}
                                    pictures={content.pictures}
                                    value={theme.lookWallpapers[look] ?? null}
                                    onChange={(path) => {
                                        const { [look]: _, ...rest } = theme.lookWallpapers;
                                        change({ lookWallpapers: path ? { ...rest, [look]: path } : rest });
                                    }}
                                />
                            ))}
                        </div>
                    </div>
                    <div className="flex gap-4 lg:flex-col">
                        <Phone theme={theme} mode="light" />
                        <Phone theme={theme} mode="dark" />
                    </div>
                </div>
                {editable && (
                    <div className="mt-6 flex justify-end gap-3">
                        {content.theme && (
                            <Button variant="danger" onClick={() => save('')}>
                                No theme
                            </Button>
                        )}
                        <Button
                            variant="accent"
                            disabled={form.processing || !theme.name.trim()}
                            onClick={() => save(writeTheme(theme))}
                        >
                            Save theme
                        </Button>
                    </div>
                )}
            </Card>
            <Pictures pack={pack} pictures={content.pictures} editable={editable} />
        </div>
    );
}

import { useEffect, useMemo, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import Icon, { type IconName } from '@/components/Icon';
import SpriteThumb from '@/components/SpriteThumb';
import { Segmented, Slider } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { MAX_COLOURS } from '@/lib/artwork';
import { colours as launcherColours } from '@/lib/catalog';
import { coloursIn, type Film } from '@/lib/film';
import { msg } from '@/lib/i18n';
import { clamp, fromHsv, isDark, normaliseHex, shade, toHsv, type Hsv } from '@/lib/colour';
import type { Editor } from './useEditor';

/** A titled section of the side column that folds away. */
export function Panel({
    title,
    icon,
    children,
    startOpen = true,
    tour,
}: {
    title: string;
    icon: IconName;
    children: ReactNode;
    startOpen?: boolean;
    /** The name guided tours know this panel by. */
    tour?: string;
}) {
    const [open, setOpen] = useState(startOpen);

    return (
        <section className="glass rounded-[18px]!" data-tour={tour}>
            <button
                type="button"
                aria-expanded={open}
                onClick={() => setOpen(!open)}
                className="flex w-full items-center gap-2 px-4 py-2.5 text-xs font-semibold tracking-[0.12em] text-ink-soft uppercase"
            >
                <Icon name={icon} size={14} />
                {title}
                <Icon
                    name="forward"
                    size={13}
                    className={`ml-auto transition-transform duration-200 ${open ? 'rotate-90' : ''}`}
                />
            </button>
            {open && <div className="animate-fade px-4 pb-4">{children}</div>}
        </section>
    );
}

function Swatch({
    colour,
    active,
    onPick,
    title,
}: {
    colour: string;
    active: boolean;
    onPick: (secondary: boolean) => void;
    title?: string;
}) {
    return (
        <button
            type="button"
            title={title ?? colour}
            aria-label={colour}
            onClick={() => onPick(false)}
            onContextMenu={(event) => {
                event.preventDefault();
                onPick(true);
            }}
            className={`aspect-square w-full rounded-[6px] transition-transform duration-100 hover:z-10 hover:scale-125 ${
                active
                    ? 'ring-2 ring-accent ring-offset-2 ring-offset-[var(--luma-card)]'
                    : 'shadow-[inset_0_0_0_1px_rgb(0_0_0/0.14)]'
            }`}
            style={{ background: colour }}
        />
    );
}

/** A square of saturation and value, a strip of hues and a hex field, with a ramp of ready shades. */
export function ColourPanel({ editor }: { editor: Editor }) {
    const { t } = useLanguage();
    const { primary, setPrimary } = editor;
    const [hsv, setHsv] = useState<Hsv>(() => toHsv(primary));
    const [text, setText] = useState(primary);
    const square = useRef<HTMLDivElement>(null);

    // Follows a colour picked elsewhere, but keeps the hue while dragging through greys, where it is undefined.
    useEffect(() => {
        setText(primary);
        setHsv((current) => (fromHsv(current) === primary ? current : toHsv(primary)));
    }, [primary]);

    const choose = (next: Hsv) => {
        setHsv(next);
        setPrimary(fromHsv(next));
    };

    const drag = (event: PointerEvent<HTMLDivElement>) => {
        if (event.buttons !== 1 || !square.current) return;

        const bounds = square.current.getBoundingClientRect();
        choose({
            h: hsv.h,
            s: clamp((event.clientX - bounds.left) / bounds.width, 0, 1),
            v: clamp(1 - (event.clientY - bounds.top) / bounds.height, 0, 1),
        });
    };

    return (
        <Panel title={t('Colour')} icon="picker" tour="editor-colour">
            <div
                ref={square}
                className="relative h-32 cursor-crosshair touch-none rounded-[12px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)]"
                style={{
                    background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, hsl(${hsv.h} 100% 50%))`,
                }}
                onPointerDown={(event) => {
                    event.currentTarget.setPointerCapture(event.pointerId);
                    drag(event);
                }}
                onPointerMove={drag}
            >
                <span
                    className="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgb(0_0_0/0.5)]"
                    style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }}
                />
            </div>

            <input
                type="range"
                min={0}
                max={359}
                value={Math.round(hsv.h)}
                onChange={(event) => choose({ ...hsv, h: Number(event.target.value) })}
                aria-label={t('Hue')}
                className="slider mt-3 w-full"
                style={{ background: 'linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)' }}
            />

            <div className="mt-3 flex items-center gap-2">
                <span
                    className="size-9 shrink-0 rounded-[10px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)]"
                    style={{ background: primary }}
                />
                <input
                    className="field font-mono"
                    value={text}
                    maxLength={7}
                    spellCheck={false}
                    aria-label={t('Hex colour')}
                    onChange={(event) => {
                        setText(event.target.value);
                        const colour = normaliseHex(event.target.value);
                        if (colour) setPrimary(colour);
                    }}
                    onBlur={() => setText(primary)}
                />
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1" aria-label={t('Shades')}>
                {[-3, -2, -1, 0, 1, 2, 3].map((step) => {
                    const colour = shade(primary, step);

                    return (
                        <button
                            key={step}
                            type="button"
                            title={
                                step === 0
                                    ? primary
                                    : step > 0
                                      ? t('Lighter {colour}', { colour })
                                      : t('Darker {colour}', { colour })
                            }
                            onClick={() => setPrimary(colour)}
                            className={`h-6 rounded-[6px] text-[9px] font-semibold ${isDark(colour) ? 'text-white/70' : 'text-black/60'}`}
                            style={{ background: colour }}
                        >
                            {step === 0 ? '●' : ''}
                        </button>
                    );
                })}
            </div>
        </Panel>
    );
}

type SwatchSet = 'launcher' | 'drawing' | 'recent';

export function SwatchesPanel({ editor }: { editor: Editor }) {
    const { t } = useLanguage();
    const [set, setSet] = useState<SwatchSet>('launcher');
    const used = useMemo(() => coloursIn(editor.film), [editor.film]);
    const launcher = useMemo(() => [...launcherColours].sort((a, b) => hueOrder(a) - hueOrder(b)), []);
    const colours =
        set === 'launcher' ? launcher : set === 'drawing' ? used.map(({ colour }) => colour) : editor.recent;
    const pick = (colour: string) => (secondary: boolean) =>
        secondary ? editor.setSecondary(colour) : editor.setPrimary(colour);

    return (
        <Panel title={t('Swatches')} icon="grid" tour="editor-swatches">
            <Segmented
                label={t('Swatch set')}
                size="sm"
                value={set}
                onChange={setSet}
                options={[
                    { value: 'launcher', label: 'LUMA' },
                    { value: 'drawing', label: t('Drawing'), count: used.length },
                    { value: 'recent', label: t('Recent') },
                ]}
            />

            {colours.length === 0 ? (
                <p className="mt-3 text-xs text-ink-soft">
                    {set === 'recent' ? t('The colours you pick show up here.') : t('Nothing is drawn yet.')}
                </p>
            ) : (
                <div className="mt-3 grid max-h-44 grid-cols-10 gap-1 overflow-y-auto p-1 scroll-soft">
                    {colours.map((colour) => (
                        <Swatch key={colour} colour={colour} active={colour === editor.primary} onPick={pick(colour)} />
                    ))}
                </div>
            )}

            <p className={`mt-3 text-[11px] ${used.length > MAX_COLOURS ? 'text-bad' : 'text-ink-soft'}`}>
                {t('{used} of {max} colours used · right-click sets the second colour', {
                    used: used.length,
                    max: MAX_COLOURS,
                })}
            </p>
        </Panel>
    );
}

/** Greys first, then around the colour wheel, darker before lighter. */
function hueOrder(colour: string): number {
    const { h, s, v } = toHsv(colour);

    return s < 0.12 ? v : 10 + Math.round(h / 30) * 10 + v;
}

const BACKDROPS = [
    { value: 'check', label: msg('None'), style: undefined },
    { value: 'grass', label: msg('Grass'), style: '#7fae42' },
    { value: 'light', label: msg('Light'), style: '#f1f2f6' },
    { value: 'dark', label: msg('Dark'), style: '#1c1f2a' },
] as const;

/**
 * The drawing at its real size and a little larger, on the backgrounds it will be seen against. One that
 * moves plays, or stays on `frame` when a frame is given.
 */
export function PreviewPanel({ art, original, frame }: { art: Film; original: Film | null; frame?: number }) {
    const { t } = useLanguage();
    const { width, height } = art.frames[0];
    const [backdrop, setBackdrop] = useState<(typeof BACKDROPS)[number]['value']>('grass');
    const colour = BACKDROPS.find((option) => option.value === backdrop)?.style;

    return (
        <Panel title={t('Preview')} icon="eye" tour="editor-preview">
            <div
                className={`flex items-end justify-center gap-4 rounded-[12px] p-4 shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)] ${colour ? '' : 'checkerboard'}`}
                style={{ background: colour }}
            >
                <div className="text-center">
                    <SpriteThumb art={art} frame={frame} box={Math.max(width, height)} />
                    <div className="mt-1 font-mono text-[9px] text-black/50 mix-blend-difference invert">1×</div>
                </div>
                <SpriteThumb art={art} frame={frame} box={96} />
                {original && (
                    <div className="opacity-90" title={t("The launcher's own drawing")}>
                        <SpriteThumb art={original} frame={frame} box={96} />
                    </div>
                )}
            </div>
            <div className="mt-3 flex items-center justify-between gap-2">
                <Segmented
                    label={t('Background')}
                    size="sm"
                    value={backdrop}
                    onChange={setBackdrop}
                    options={BACKDROPS.map(({ value, label }) => ({ value, label: t(label) }))}
                />
            </div>
            {original && (
                <p className="mt-2 text-[11px] text-ink-soft">{t("Yours on the left, the launcher's on the right.")}</p>
            )}
        </Panel>
    );
}

export function HistoryPanel({ editor }: { editor: Editor }) {
    const { t } = useLanguage();
    const { entries, index } = editor.history;
    const list = useRef<HTMLOListElement>(null);

    useEffect(() => {
        list.current?.querySelector('[aria-current="step"]')?.scrollIntoView({ block: 'nearest' });
    }, [index, entries.length]);

    return (
        <Panel title={t('History')} icon="history" tour="editor-history" startOpen={false}>
            <ol ref={list} className="max-h-48 space-y-0.5 overflow-y-auto scroll-soft">
                {entries.map((entry, position) => (
                    <li key={position}>
                        <button
                            type="button"
                            aria-current={position === index ? 'step' : undefined}
                            onClick={() => editor.jump(position)}
                            className={`flex w-full items-center gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-xs transition-colors ${
                                position === index
                                    ? 'groove font-medium text-accent'
                                    : position > index
                                      ? 'text-ink-soft/50 hover:bg-ink/5'
                                      : 'hover:bg-ink/5'
                            }`}
                        >
                            <span className="w-5 font-mono text-[10px] text-ink-soft">{position}</span>
                            {t(entry.label)}
                        </button>
                    </li>
                ))}
            </ol>
        </Panel>
    );
}

/** What the canvas shows besides the drawing. */
export function ViewPanel({
    grid,
    tile,
    reference,
    hasReference,
    onGrid,
    onTile,
    onReference,
}: {
    grid: boolean;
    tile: boolean;
    reference: number;
    hasReference: boolean;
    onGrid: (value: boolean) => void;
    onTile: (value: boolean) => void;
    onReference: (value: number) => void;
}) {
    const { t } = useLanguage();

    return (
        <Panel title={t('Canvas')} icon="layers" startOpen={false} tour="editor-view">
            <div className="space-y-3">
                <label className="flex items-center justify-between text-xs font-medium text-ink-soft">
                    {t('Pixel grid')}
                    <input
                        type="checkbox"
                        className="size-4 accent-[var(--luma-accent)]"
                        checked={grid}
                        onChange={(event) => onGrid(event.target.checked)}
                    />
                </label>
                <label className="flex items-center justify-between text-xs font-medium text-ink-soft">
                    {t('Repeat around (tiling)')}
                    <input
                        type="checkbox"
                        className="size-4 accent-[var(--luma-accent)]"
                        checked={tile}
                        onChange={(event) => onTile(event.target.checked)}
                    />
                </label>
                {hasReference && (
                    <Slider
                        label={t("Launcher's drawing on top")}
                        value={Math.round(reference * 100)}
                        min={0}
                        max={100}
                        step={5}
                        onChange={(value) => onReference(value / 100)}
                        format={(value) => `${value}%`}
                    />
                )}
            </div>
        </Panel>
    );
}

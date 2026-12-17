import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Button, IconButton, Segmented, Slider, Switch } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';
import {
    areaAround,
    boxBetween,
    brushStroke,
    HEIGHT,
    LEDGE,
    MARKS,
    PLANES,
    SEAT,
    STRIP,
    tintOf,
    WIDTH,
    type LandscapeMap,
} from '@/lib/landscape';
import type { LandscapeMoon, Spot } from '@/types';

type Layer = 'planes' | 'marks';
type Tool = 'brush' | 'area' | 'box';
/** What a click on the picture sets down instead of painting. */
export type Placing = 'high' | 'low' | 'lamp' | null;

const TOOLS: { value: Tool; label: string; hint: string }[] = [
    { value: 'brush', label: msg('Brush'), hint: msg('Paint over the picture.') },
    { value: 'area', label: msg('Area'), hint: msg('Click a part of the picture: all that looks alike is painted.') },
    { value: 'box', label: msg('Box'), hint: msg('Drag a rectangle to paint all of it.') },
];

const PLACING_HINT: Record<Exclude<Placing, null>, string> = {
    high: msg('Click where the moon hangs on the whole page.'),
    low: msg('Click where the moon hangs on the home screen, between the dashed lines.'),
    lamp: msg('Click where the lamp glows.'),
};

/** How many changes can be taken back. */
const HISTORY = 40;

interface Props {
    picture: Uint8ClampedArray<ArrayBuffer>;
    map: LandscapeMap;
    onChange: (map: LandscapeMap) => void;
    /** Works the map out from the picture again. */
    guess: () => LandscapeMap;
    editable: boolean;
    moon: LandscapeMoon | null;
    lamp: Spot | null;
    placing: Placing;
    onPlace: (spot: Spot) => void;
}

const copyOf = (map: LandscapeMap): LandscapeMap => ({ planes: map.planes.slice(), marks: map.marks.slice() });

/** The picture with its map over it as see-through colour, to say how far and what each part is. */
export default function MapEditor({ picture, map, onChange, guess, editable, moon, lamp, placing, onPlace }: Props) {
    const { t } = useLanguage();
    const [layer, setLayer] = useState<Layer>('planes');
    const [tool, setTool] = useState<Tool>('brush');
    const [plane, setPlane] = useState(0);
    const [mark, setMark] = useState(1);
    const [size, setSize] = useState(14);
    const [tolerance, setTolerance] = useState(8);
    const [zoom, setZoom] = useState(1);
    const [shown, setShown] = useState(true);
    const [past, setPast] = useState<LandscapeMap[]>([]);
    const [future, setFuture] = useState<LandscapeMap[]>([]);
    const [corner, setCorner] = useState<{ from: [number, number]; to: [number, number] } | null>(null);

    const canvas = useRef<HTMLCanvasElement>(null);
    const tint = useRef<HTMLCanvasElement>(null);
    /** The map while a stroke is painted on it, before it is handed on. */
    const stroke = useRef<{ map: LandscapeMap; last: [number, number] } | null>(null);

    useEffect(() => {
        canvas.current?.getContext('2d')?.putImageData(new ImageData(picture, WIDTH, HEIGHT), 0, 0);
    }, [picture]);

    const paintTint = (over: LandscapeMap) =>
        tint.current?.getContext('2d')?.putImageData(new ImageData(tintOf(over, layer), WIDTH, HEIGHT), 0, 0);

    useEffect(() => paintTint(map), [map, layer]);

    const keep = (next: LandscapeMap) => {
        setPast((steps) => [...steps.slice(1 - HISTORY), map]);
        setFuture([]);
        onChange(next);
    };
    const undo = () => {
        const previous = past[past.length - 1];
        if (!previous) return;
        setPast(past.slice(0, -1));
        setFuture([map, ...future]);
        onChange(previous);
    };
    const redo = () => {
        const [next] = future;
        if (!next) return;
        setFuture(future.slice(1));
        setPast([...past, map]);
        onChange(next);
    };

    const latest = useRef({ undo, redo });
    latest.current = { undo, redo };
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (!(event.ctrlKey || event.metaKey) || event.target instanceof HTMLInputElement) return;
            const key = event.key.toLowerCase();
            if (key !== 'z' && key !== 'y') return;
            event.preventDefault();
            if (key === 'y' || event.shiftKey) latest.current.redo();
            else latest.current.undo();
        };
        window.addEventListener('keydown', onKey);

        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const painted = (onto: LandscapeMap, places: readonly number[]) => {
        const value = layer === 'planes' ? plane : mark;
        for (const at of places) onto[layer][at] = value;

        return onto;
    };

    const placeOf = (event: PointerEvent<HTMLElement>): [number, number] => {
        const box = event.currentTarget.getBoundingClientRect();
        const x = Math.floor(((event.clientX - box.left) / box.width) * WIDTH);
        const y = Math.floor(((event.clientY - box.top) / box.height) * HEIGHT);

        return [Math.min(WIDTH - 1, Math.max(0, x)), Math.min(HEIGHT - 1, Math.max(0, y))];
    };

    const onDown = (event: PointerEvent<HTMLDivElement>) => {
        if (!editable || event.button !== 0) return;
        const at = placeOf(event);
        if (placing) return onPlace({ x: at[0], y: at[1] });

        if (tool === 'area')
            return keep(painted(copyOf(map), areaAround(picture, at[1] * WIDTH + at[0], tolerance / 100)));

        event.currentTarget.setPointerCapture(event.pointerId);
        if (tool === 'box') return setCorner({ from: at, to: at });

        stroke.current = { map: painted(copyOf(map), brushStroke(at, at, size)), last: at };
        paintTint(stroke.current.map);
    };
    const onMove = (event: PointerEvent<HTMLDivElement>) => {
        const at = placeOf(event);
        if (corner) return setCorner({ ...corner, to: at });
        if (!stroke.current) return;

        painted(stroke.current.map, brushStroke(stroke.current.last, at, size));
        stroke.current.last = at;
        paintTint(stroke.current.map);
    };
    const onUp = () => {
        if (corner) keep(painted(copyOf(map), boxBetween(corner.from, corner.to)));
        if (stroke.current) keep(stroke.current.map);
        setCorner(null);
        stroke.current = null;
    };

    const choices =
        layer === 'planes'
            ? PLANES.map(({ label, tint: colour }, value) => ({ value, label, colour }))
            : MARKS.map(({ value, label, tint: colour }) => ({ value, label, colour }));
    const chosen = layer === 'planes' ? plane : mark;
    const pin = (spot: Spot, label: string, colour: string) => (
        <span
            className="pointer-events-none absolute size-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 shadow-[0_0_0_1px_#000]"
            style={{ left: `${(spot.x / WIDTH) * 100}%`, top: `${(spot.y / HEIGHT) * 100}%`, borderColor: colour }}
        >
            <span className="absolute top-full left-1/2 mt-1 -translate-x-1/2 rounded bg-black/70 px-1.5 text-[10px] whitespace-nowrap text-white">
                {label}
            </span>
        </span>
    );
    const rowLine = (row: number) => (
        <span
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-white/60"
            style={{ top: `${(row / HEIGHT) * 100}%` }}
        />
    );

    return (
        <div className="grid gap-5 sm:grid-cols-[auto_minmax(13rem,1fr)]">
            <div
                className="max-h-[640px] max-w-full overflow-auto rounded-[14px] scroll-soft"
                data-tour="landscape-map"
            >
                <div
                    className={`relative touch-none select-none ${editable ? 'cursor-crosshair' : ''}`}
                    style={{ width: WIDTH * zoom, height: HEIGHT * zoom }}
                    onPointerDown={onDown}
                    onPointerMove={onMove}
                    onPointerUp={onUp}
                    onPointerCancel={onUp}
                >
                    {[canvas, tint].map((layerCanvas, index) => (
                        <canvas
                            key={index}
                            ref={layerCanvas}
                            width={WIDTH}
                            height={HEIGHT}
                            aria-hidden={index === 1}
                            aria-label={index === 0 ? t('The picture of the landscape') : undefined}
                            className="absolute inset-0 size-full"
                            style={{ imageRendering: 'pixelated', opacity: index === 1 && !shown ? 0 : 1 }}
                        />
                    ))}
                    {rowLine(STRIP.from)}
                    {rowLine(STRIP.to)}
                    <span
                        title={t('Whoever sits there goes here')}
                        className="pointer-events-none absolute rounded-t-full border-2 border-dashed border-white/80"
                        style={{
                            left: `${((SEAT - 20) / WIDTH) * 100}%`,
                            top: `${((LEDGE - 46) / HEIGHT) * 100}%`,
                            width: `${(40 / WIDTH) * 100}%`,
                            height: `${(46 / HEIGHT) * 100}%`,
                        }}
                    />
                    {moon && pin(moon.high, t('Moon, whole page'), '#e6dcff')}
                    {moon && pin(moon.low, t('Moon, home screen'), '#a9c8ff')}
                    {lamp && pin(lamp, t('Lamp'), '#ffc05c')}
                    {corner && (
                        <span
                            className="pointer-events-none absolute border border-white bg-white/25"
                            style={{
                                left: Math.min(corner.from[0], corner.to[0]) * zoom,
                                top: Math.min(corner.from[1], corner.to[1]) * zoom,
                                width: (Math.abs(corner.from[0] - corner.to[0]) + 1) * zoom,
                                height: (Math.abs(corner.from[1] - corner.to[1]) + 1) * zoom,
                            }}
                        />
                    )}
                </div>
            </div>

            <div className="min-w-0 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                    <Segmented
                        label={t('Zoom')}
                        size="sm"
                        value={String(zoom)}
                        onChange={(value) => setZoom(Number(value))}
                        options={['1', '2', '3'].map((value) => ({ value, label: `${value}×` }))}
                    />
                    <Switch checked={shown} onChange={setShown} label={t('Show the colours')} />
                </div>
                {editable && (
                    <>
                        <div data-tour="landscape-layers">
                            <Segmented<Layer>
                                label={t('What to paint')}
                                value={layer}
                                onChange={setLayer}
                                options={[
                                    { value: 'planes', label: t('How far it is') },
                                    { value: 'marks', label: t('What it is') },
                                ]}
                            />
                            <div role="radiogroup" aria-label={t('Paint with')} className="mt-3 grid grid-cols-2 gap-2">
                                {choices.map(({ value, label, colour }) => (
                                    <button
                                        key={value}
                                        type="button"
                                        role="radio"
                                        aria-checked={chosen === value}
                                        onClick={() => (layer === 'planes' ? setPlane(value) : setMark(value))}
                                        className={`flex items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs ${
                                            chosen === value ? 'soft-sm ring-2 ring-accent' : 'groove'
                                        }`}
                                    >
                                        <span
                                            className={`size-3.5 shrink-0 rounded-full border border-ink/30 ${colour ? '' : 'checkerboard'}`}
                                            style={colour ? { background: `rgb(${colour.join(' ')})` } : undefined}
                                        />
                                        {t(label)}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <Segmented<Tool>
                                label={t('Tool')}
                                size="sm"
                                value={tool}
                                onChange={setTool}
                                options={TOOLS.map(({ value, label }) => ({ value, label: t(label) }))}
                            />
                            <p className="mt-1.5 text-xs text-ink-soft" aria-live="polite">
                                {t(
                                    placing
                                        ? PLACING_HINT[placing]
                                        : (TOOLS.find((each) => each.value === tool)?.hint ?? ''),
                                )}
                            </p>
                        </div>
                        {tool === 'brush' && (
                            <Slider label={t('Brush size')} value={size} min={1} max={60} onChange={setSize} />
                        )}
                        {tool === 'area' && (
                            <Slider
                                label={t('How alike')}
                                value={tolerance}
                                min={0}
                                max={40}
                                format={(value) => `${value} %`}
                                onChange={setTolerance}
                            />
                        )}
                        <div className="flex flex-wrap items-center gap-2">
                            <IconButton icon="undo" label={t('Undo')} disabled={past.length === 0} onClick={undo} />
                            <IconButton icon="redo" label={t('Redo')} disabled={future.length === 0} onClick={redo} />
                            <Button size="sm" icon="wand" onClick={() => keep(guess())}>
                                {t('Guess the map again')}
                            </Button>
                        </div>
                    </>
                )}
                <p className="text-xs leading-relaxed text-ink-soft">
                    {t(
                        'How far each part is decides where the moon, the mist and the rain pass behind it. What it is decides what moves: stars twinkle, small lights blink, water runs and leaves sway.',
                    )}
                </p>
            </div>
        </div>
    );
}

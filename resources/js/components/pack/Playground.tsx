import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Banner, Button, Card, Segmented, Slider } from '@/components/ui';
import {
    argbOf,
    bytesOfBase64,
    clockOf,
    durationOf,
    frameCssSize,
    loadPlayground,
    paintArgb,
    PHONE_SCREEN,
    pointOnFrame,
    type PlaygroundModule,
    type PlaygroundPack,
} from '@/lib/playground';
import type { PackSummary } from '@/types';

type Engine = InstanceType<PlaygroundModule['LumaPlayground']>;
type Status = ReturnType<Engine['status']>;
type Thing = ReturnType<Engine['shop']>[number];
type Where = 'strip' | 'page';
type Weather = 'clear' | 'cloudy' | 'rain' | 'snow';
type Tool = 'hand' | 'hoe' | 'shovel' | 'move' | 'store';

/** The launcher redraws the scene at most this often. */
const FRAMES_PER_SECOND = 24;

/** How far a finger may wander and still tap, in CSS pixels. */
const TAP_SLOP = 6;

const SHELVES: { value: string; label: string }[] = [
    { value: 'seeds', label: 'Seeds' },
    { value: 'trees', label: 'Trees' },
    { value: 'animals', label: 'Animals' },
    { value: 'decor', label: 'Decor' },
];

const TOOLS: { value: Tool; label: string }[] = [
    { value: 'hand', label: 'Hand' },
    { value: 'hoe', label: 'Hoe' },
    { value: 'shovel', label: 'Shovel' },
    { value: 'move', label: 'Move' },
    { value: 'store', label: 'Put away' },
];

/** Reads a picture of the pack into the engine's pixels. */
async function decodePicture(base64: string): Promise<{ width: number; height: number; argb: Int32Array }> {
    const bitmap = await createImageBitmap(new Blob([bytesOfBase64(base64) as BlobPart]), {
        premultiplyAlpha: 'none',
        colorSpaceConversion: 'none',
    });
    const canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('This browser cannot read pictures');
    context.drawImage(bitmap, 0, 0);
    const pixels = context.getImageData(0, 0, bitmap.width, bitmap.height).data;
    bitmap.close();
    return { width: canvas.width, height: canvas.height, argb: argbOf(pixels) };
}

/** A small picture of the engine's as a URL for an <img>. */
function pictureUrl(picture: { width: number; height: number; argb: Int32Array }): string {
    const canvas = document.createElement('canvas');
    canvas.width = picture.width;
    canvas.height = picture.height;
    const context = canvas.getContext('2d');
    if (!context) return '';
    const image = context.createImageData(picture.width, picture.height);
    paintArgb(picture.argb, image.data);
    context.putImageData(image, 0, 0);
    return canvas.toDataURL();
}

/**
 * The pack tried before a phone ever sees it: the launcher's own engine and island rules,
 * compiled for the web, show the island and the pack's scenes as the home screen would, at any
 * hour and in any weather, and the island can be played with the pack's things in its shop.
 */
export default function Playground({ pack }: { pack: PackSummary }) {
    const [engine, setEngine] = useState<Engine | null>(null);
    const [failure, setFailure] = useState<string | null>(null);
    const [problems, setProblems] = useState<string[]>([]);
    const [refused, setRefused] = useState<string | null>(null);
    const [shown, setShown] = useState('island');
    const [where, setWhere] = useState<Where>('strip');
    const [hour, setHour] = useState(12);
    const [weather, setWeather] = useState<Weather>('clear');
    const [look, setLook] = useState('meadow');
    const [shelf, setShelf] = useState('seeds');
    const [status, setStatus] = useState<Status | null>(null);
    const [size, setSize] = useState({ width: 1, height: 1 });
    const [sceneProblem, setSceneProblem] = useState<string | null>(null);
    const [packVersion, setPackVersion] = useState(0);

    const load = useCallback(async () => {
        setFailure(null);
        try {
            const [module, response] = await Promise.all([
                loadPlayground(),
                fetch(`/packs/${pack.id}/playground`, {
                    headers: { Accept: 'application/json' },
                    credentials: 'same-origin',
                }),
            ]);
            if (!response.ok) throw new Error(`The pack could not be read (${response.status})`);
            const data = (await response.json()) as PlaygroundPack;
            const playground = new module.LumaPlayground();
            setProblems(data.problems);
            setRefused(playground.loadPack(JSON.stringify(data.export.pack)) ?? null);
            for (const path of playground.picturesWanted()) {
                const file = data.export.files[path];
                if (!file) continue;
                try {
                    const picture = await decodePicture(file);
                    playground.putPicture(path, picture.width, picture.height, picture.argb);
                } catch {
                    // A picture the browser cannot read is missing on a phone too; the scene says so.
                }
            }
            setEngine(playground);
            setStatus(playground.status());
            setPackVersion((version) => version + 1);
        } catch (error) {
            setFailure(error instanceof Error ? error.message : String(error));
        }
    }, [pack.id]);

    useEffect(() => {
        void load();
    }, [load]);

    const scenes = useMemo(() => (engine && packVersion ? engine.scenes() : []), [engine, packVersion]);
    const looks = useMemo(() => (engine && packVersion ? engine.looks() : []), [engine, packVersion]);
    const shop = useMemo(() => (engine && packVersion ? engine.shop() : []), [engine, packVersion]);

    // The shop's pictures wear the look the island wears.
    const icons = useMemo(() => {
        const urls = new Map<string, string>();
        if (!engine || engine.lookWorn !== look) return urls;
        for (const thing of shop) urls.set(thing.name, pictureUrl(engine.thingIcon(thing.name)));
        return urls;
    }, [engine, shop, look]);

    /** Shows what is chosen, and keeps the controls in step with the engine after it moved on its own. */
    const show = useCallback(
        (next: string, nextWhere: Where) => {
            if (!engine) return;
            if (next === 'island') {
                engine.showIsland(nextWhere === 'page');
                setSceneProblem(null);
            } else {
                setSceneProblem(engine.showScene(next, nextWhere === 'page') ?? null);
            }
            setShown(next);
            setWhere(nextWhere);
            setSize({ width: engine.frameWidth, height: engine.frameHeight });
            setStatus(engine.status());
        },
        [engine],
    );

    useEffect(() => {
        if (engine) show('island', 'strip');
    }, [engine, show]);

    // Paints the frames the engine draws, no more often than the launcher would.
    const canvas = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        if (!engine) return;
        let frame = 0;
        let last = 0;
        let image: ImageData | null = null;
        const tick = (time: number) => {
            frame = requestAnimationFrame(tick);
            if (time - last < 1000 / FRAMES_PER_SECOND) return;
            last = time;
            const target = canvas.current;
            const context = target?.getContext('2d');
            if (!target || !context) return;
            const pixels = engine.frame(time);
            if (target.width !== engine.frameWidth || target.height !== engine.frameHeight) {
                target.width = engine.frameWidth;
                target.height = engine.frameHeight;
                image = null;
            }
            if (!pixels) return;
            image ??= context.createImageData(target.width, target.height);
            paintArgb(pixels, image.data);
            context.putImageData(image, 0, 0);
        };
        frame = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(frame);
    }, [engine]);

    // A finger is a tap, a drag the scene takes (a thing being set down), or a slide of the island.
    const pointer = useRef<{
        x: number;
        y: number;
        moved: boolean;
        grabbed: boolean;
        lastX: number;
        lastY: number;
    } | null>(null);
    const onPointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pointer.current = { x: event.clientX, y: event.clientY, moved: false, grabbed: false, lastX: 0, lastY: 0 };
    };
    const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
        const down = pointer.current;
        if (!engine || !down) return;
        const box = event.currentTarget.getBoundingClientRect();
        const [x, y] = pointOnFrame(event.clientX, event.clientY, box, engine.frameWidth, engine.frameHeight);
        if (!down.moved) {
            if (Math.hypot(event.clientX - down.x, event.clientY - down.y) <= TAP_SLOP) return;
            down.moved = true;
            const [startX, startY] = pointOnFrame(down.x, down.y, box, engine.frameWidth, engine.frameHeight);
            down.grabbed = engine.grab(startX, startY);
            down.lastX = startX;
            down.lastY = startY;
        }
        if (down.grabbed) {
            engine.drag(x, y);
        } else if (x !== down.lastX || y !== down.lastY) {
            engine.pan(x - down.lastX, y - down.lastY);
        }
        down.lastX = x;
        down.lastY = y;
    };
    const onPointerUp = (event: PointerEvent<HTMLCanvasElement>) => {
        const down = pointer.current;
        pointer.current = null;
        if (!engine || !down || down.moved) return;
        const box = event.currentTarget.getBoundingClientRect();
        const [x, y] = pointOnFrame(event.clientX, event.clientY, box, engine.frameWidth, engine.frameHeight);
        engine.tap(x, y);
        // A tap on the house from the home screen opens the island's page, as on a phone.
        const now = engine.status();
        if (shown === 'island' && now.open !== (where === 'page')) {
            setWhere(now.open ? 'page' : 'strip');
            setSize({ width: engine.frameWidth, height: engine.frameHeight });
        }
        setStatus(now);
    };

    const act = (change: (engine: Engine) => void) => {
        if (!engine) return;
        change(engine);
        setStatus(engine.status());
    };

    if (failure) {
        return (
            <Banner tone="bad" title="The playground could not start">
                {failure}{' '}
                <button type="button" className="underline" onClick={() => void load()}>
                    Try again
                </button>
            </Banner>
        );
    }

    if (!engine || !status) {
        return (
            <Card>
                <p className="text-sm text-ink-soft">Loading the launcher's engine…</p>
            </Card>
        );
    }

    const frame = frameCssSize(size.width, size.height, engine.pixelSize);
    const playing = shown === 'island' && where === 'page';
    const holding = status.holding;

    return (
        <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
            <div>
                <div
                    className="relative overflow-hidden rounded-[28px] border-[6px] border-ink/80 bg-[#14121c] shadow-xl"
                    style={{ width: PHONE_SCREEN.width + 12, height: PHONE_SCREEN.height + 12 }}
                >
                    <canvas
                        ref={canvas}
                        aria-label="The scene as the launcher draws it"
                        className="block touch-none select-none"
                        style={{ width: frame.width, height: frame.height, imageRendering: 'pixelated' }}
                        onPointerDown={onPointerDown}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onPointerCancel={() => (pointer.current = null)}
                    />
                    {where === 'strip' && (
                        <div className="flex h-full flex-col items-center gap-3 p-6 text-xs text-white/40">
                            <div className="grid w-full grid-cols-4 gap-5 px-2">
                                {Array.from({ length: 12 }, (_, i) => (
                                    <span key={i} className="aspect-square rounded-2xl bg-white/8" />
                                ))}
                            </div>
                            The home screen goes on here.
                        </div>
                    )}
                </div>
                <p className="mt-2 max-w-[423px] text-xs text-ink-soft">
                    Drawn by the launcher's own engine, at its size on a 1080 × 2400 phone.{' '}
                    {shown === 'island'
                        ? where === 'page'
                            ? 'Tap with the tool in hand; drag to look around.'
                            : 'A tap gathers what is ripe; a tap on the house opens the island.'
                        : ''}
                </p>
            </div>

            <div className="min-w-0 space-y-5">
                {refused && (
                    <Banner tone="bad" title="LUMA on a phone would refuse this pack">
                        {refused}. Until it is fixed, the playground shows the launcher without it.
                    </Banner>
                )}
                {!refused && problems.length > 0 && (
                    <Banner tone="warn" title="Before this pack can be exported">
                        <ul className="list-disc pl-5">
                            {problems.map((problem) => (
                                <li key={problem}>{problem}</li>
                            ))}
                        </ul>
                    </Banner>
                )}
                {sceneProblem && (
                    <Banner tone="warn" title="This scene cannot be shown">
                        {sceneProblem}.
                    </Banner>
                )}

                <Card>
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-3">
                            <Segmented
                                label="What to show"
                                value={shown}
                                onChange={(next) => show(next, where)}
                                options={[
                                    { value: 'island', label: 'Island' },
                                    ...scenes.map((scene) => ({ value: scene.key, label: scene.name })),
                                ]}
                            />
                            <Segmented<Where>
                                label="Where"
                                value={where}
                                onChange={(next) => show(shown, next)}
                                options={[
                                    { value: 'strip', label: 'Top of the home screen' },
                                    { value: 'page', label: 'Its own page' },
                                ]}
                            />
                        </div>
                        <Slider
                            label="Hour"
                            value={hour}
                            min={0}
                            max={23.75}
                            step={0.25}
                            format={clockOf}
                            onChange={(value) => {
                                setHour(value);
                                engine.hour = value;
                            }}
                        />
                        <Segmented<Weather>
                            label="Weather"
                            value={weather}
                            onChange={(value) => {
                                setWeather(value);
                                engine.weather = value;
                            }}
                            options={[
                                { value: 'clear', label: 'Clear' },
                                { value: 'cloudy', label: 'Cloudy' },
                                { value: 'rain', label: 'Rain' },
                                { value: 'snow', label: 'Snow' },
                            ]}
                        />
                        {shown === 'island' && (
                            <Segmented
                                label="Look"
                                value={look}
                                onChange={(key) => {
                                    if (engine.wearLook(key)) setLook(key);
                                }}
                                options={looks.map((choice) => ({
                                    value: choice.key,
                                    label: choice.fromPack ? `${choice.name} (this pack)` : choice.name,
                                }))}
                            />
                        )}
                    </div>
                </Card>

                {shown === 'island' && (
                    <Card>
                        <div className="space-y-4">
                            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
                                <span>
                                    <span className="text-ink-soft">Coins</span> {status.coins}
                                </span>
                                <span>
                                    <span className="text-ink-soft">Level</span> {status.level}
                                </span>
                                <span>
                                    <span className="text-ink-soft">Barn</span> {status.stored} ({status.stockValue}{' '}
                                    coins)
                                </span>
                                {status.minutesSkipped > 0 && (
                                    <span className="text-ink-soft">
                                        Clock moved on {durationOf(status.minutesSkipped)}
                                    </span>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Button size="sm" onClick={() => act((e) => e.skipMinutes(10))}>
                                    Skip 10 min
                                </Button>
                                <Button size="sm" onClick={() => act((e) => e.skipMinutes(60))}>
                                    Skip 1 h
                                </Button>
                                <Button
                                    size="sm"
                                    disabled={status.stored === 0}
                                    onClick={() => act((e) => e.sell(null))}
                                >
                                    Sell the barn
                                </Button>
                                <Button
                                    size="sm"
                                    disabled={status.expansionCost < 0}
                                    onClick={() => act((e) => e.expand())}
                                >
                                    {status.expansionCost < 0
                                        ? 'Island at its largest'
                                        : `Grow the island (${status.expansionCost})`}
                                </Button>
                                <Button size="sm" variant="flat" onClick={() => act((e) => e.resetIsland())}>
                                    Start over
                                </Button>
                            </div>
                            {!playing ? (
                                <p className="text-sm text-ink-soft">
                                    Open the island on its own page to plant, build and harvest with the pack's things.
                                </p>
                            ) : (
                                <>
                                    <Segmented<Tool>
                                        label="Tool"
                                        value={(status.tool === 'place' ? '' : status.tool) as Tool}
                                        onChange={(tool) => act((e) => e.holdTool(tool))}
                                        options={TOOLS}
                                    />
                                    <div>
                                        <Segmented
                                            size="sm"
                                            label="Shelf"
                                            value={shelf}
                                            onChange={setShelf}
                                            options={SHELVES.map((option) => ({
                                                ...option,
                                                count: shop.filter((thing) => thing.shelf === option.value).length,
                                            }))}
                                        />
                                        <div className="mt-3 grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-2">
                                            {shop
                                                .filter((thing) => thing.shelf === shelf)
                                                .map((thing) => (
                                                    <ShopThing
                                                        key={thing.name}
                                                        thing={thing}
                                                        icon={icons.get(thing.name) ?? ''}
                                                        held={holding === thing.name}
                                                        affordable={thing.cost <= status.coins}
                                                        onPick={() => act((e) => e.holdThing(thing.name))}
                                                    />
                                                ))}
                                        </div>
                                    </div>
                                    {status.placing && (
                                        <p className="text-sm text-ink-soft">
                                            Drag the thing about, then confirm it with the tick under it.
                                        </p>
                                    )}
                                </>
                            )}
                        </div>
                    </Card>
                )}
            </div>
        </div>
    );
}

function ShopThing({
    thing,
    icon,
    held,
    affordable,
    onPick,
}: {
    thing: Thing;
    icon: string;
    held: boolean;
    affordable: boolean;
    onPick: () => void;
}) {
    return (
        <button
            type="button"
            onClick={onPick}
            aria-pressed={held}
            className={`flex items-center gap-2.5 rounded-xl p-2 text-left text-xs transition ${
                held ? 'soft-sm ring-2 ring-accent' : 'groove hover:brightness-105'
            } ${affordable ? '' : 'opacity-50'}`}
        >
            {icon && <img src={icon} alt="" className="size-8 shrink-0" style={{ imageRendering: 'pixelated' }} />}
            <span className="min-w-0">
                <span className="block truncate font-medium text-ink">
                    {thing.title}
                    {thing.fromPack && <span className="ml-1 text-accent">●</span>}
                </span>
                <span className="block text-ink-soft">
                    {thing.cost} coins
                    {thing.growMinutes > 0 && ` · ${durationOf(thing.growMinutes)} · sells ${thing.sells}`}
                </span>
            </span>
        </button>
    );
}

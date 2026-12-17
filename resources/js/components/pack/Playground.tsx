import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Banner, Button, Card, Segmented, Slider } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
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
import { msg, interpolate } from '@/lib/i18n';
import { giveOwnPictures } from '@/lib/landscapePreview';
import { readPicture, urlOfArgb } from '@/lib/pictures';
import type { PackSummary } from '@/types';

type Engine = InstanceType<PlaygroundModule['LumaPlayground']>;
type Status = ReturnType<Engine['status']>;
type Thing = ReturnType<Engine['shop']>[number];
type Where = 'strip' | 'page';
type Weather = 'clear' | 'cloudy' | 'rain' | 'snow';
type Sitter = 'cat' | 'robot';
type Tool = 'hand' | 'hoe' | 'shovel' | 'move' | 'store';

/** The launcher redraws the scene at most this often. */
const FRAMES_PER_SECOND = 24;

/** How far a finger may wander and still tap, in CSS pixels. */
const TAP_SLOP = 6;

const SHELVES: { value: string; label: string }[] = [
    { value: 'seeds', label: msg('Seeds') },
    { value: 'trees', label: msg('Trees') },
    { value: 'animals', label: msg('Animals') },
    { value: 'decor', label: msg('Decor') },
];

const TOOLS: { value: Tool; label: string }[] = [
    { value: 'hand', label: msg('Hand') },
    { value: 'hoe', label: msg('Hoe') },
    { value: 'shovel', label: msg('Shovel') },
    { value: 'move', label: msg('Move') },
    { value: 'store', label: msg('Put away') },
];

/** Why the pack did not reach the playground, when the server would not hand it over. */
const UNREADABLE = msg('The pack could not be read ({status})');

/** The names the engine gives LUMA's own looks, by their key. */
const LOOKS: Record<string, string> = { meadow: msg('Meadow'), snow: msg('Snow') };

/** The names the engine gives LUMA's own goods in the island's shop, by the item each is. */
const GOODS: Record<string, string> = {
    CARROT: msg('Carrot'),
    BERRY: msg('Berry'),
    PUMPKIN: msg('Pumpkin'),
    WHEAT: msg('Wheat'),
    TOMATO: msg('Tomato'),
    CORN: msg('Corn'),
    SUNFLOWER: msg('Sunflower'),
    APPLE_TREE: msg('Apple tree'),
    ORANGE_TREE: msg('Orange tree'),
    CHICKEN: msg('Chicken'),
    COW: msg('Cow'),
    SHEEP: msg('Sheep'),
    PIG: msg('Pig'),
    COOP: msg('Coop'),
    COW_SHED: msg('Cow shed'),
    CHERRY_TREE: msg('Cherry tree'),
    PATH: msg('Path'),
    POND: msg('Pond'),
    FLOWERS: msg('Flowers'),
    STONES: msg('Stones'),
    FENCE: msg('Fence'),
    LANTERN: msg('Lantern'),
    CAMPFIRE: msg('Campfire'),
    PINE: msg('Pine'),
    SHRUB: msg('Shrub'),
    MUSHROOMS: msg('Mushrooms'),
    STUMP: msg('Stump'),
    HEDGE: msg('Hedge'),
    HAY_BALE: msg('Hay bale'),
    STONE_WALL: msg('Stone wall'),
    SCARECROW: msg('Scarecrow'),
    BENCH: msg('Bench'),
    WELL: msg('Well'),
    WINDMILL: msg('Windmill'),
};

/**
 * The pack tried before a phone ever sees it: the launcher's own engine and island rules,
 * compiled for the web, show the island and the pack's scenes as the home screen would, at any
 * hour and in any weather, and the island can be played with the pack's things in its shop.
 */
export default function Playground({ pack }: { pack: PackSummary }) {
    const { t, tn, tm, language } = useLanguage();
    const [engine, setEngine] = useState<Engine | null>(null);
    const [failure, setFailure] = useState<string | null>(null);
    const [problems, setProblems] = useState<string[]>([]);
    const [refused, setRefused] = useState<string | null>(null);
    const [shown, setShown] = useState('island');
    const [where, setWhere] = useState<Where>('strip');
    const [hour, setHour] = useState(12);
    const [weather, setWeather] = useState<Weather>('clear');
    const [sitter, setSitter] = useState<Sitter>('cat');
    const [phrase, setPhrase] = useState(0);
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
            if (!response.ok) throw new Error(interpolate(UNREADABLE, { status: response.status }));
            const data = (await response.json()) as PlaygroundPack;
            const playground = new module.LumaPlayground();
            setProblems(data.problems);
            setRefused(playground.loadPack(JSON.stringify(data.export.pack)) ?? null);
            for (const path of playground.picturesWanted()) {
                const file = data.export.files[path];
                if (!file) continue;
                try {
                    const picture = await readPicture(new Blob([bytesOfBase64(file) as BlobPart]));
                    playground.putPicture(path, picture.width, picture.height, argbOf(picture.rgba));
                } catch {
                    // A picture the browser cannot read is missing on a phone too; the scene says so.
                }
            }
            if (playground.landscapes().length > 0) await giveOwnPictures(playground);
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
    const landscapes = useMemo(() => (engine && packVersion ? engine.landscapes() : []), [engine, packVersion]);
    const thoughts = useMemo(
        () => (engine && packVersion ? engine.thoughts(language) : []),
        [engine, packVersion, language],
    );
    const looks = useMemo(() => (engine && packVersion ? engine.looks() : []), [engine, packVersion]);
    const shop = useMemo(() => (engine && packVersion ? engine.shop() : []), [engine, packVersion]);

    // The shop's pictures wear the look the island wears.
    const icons = useMemo(() => {
        const urls = new Map<string, string>();
        if (!engine || engine.lookWorn !== look) return urls;
        for (const thing of shop) urls.set(thing.name, urlOfArgb(engine.thingIcon(thing.name)));
        return urls;
    }, [engine, shop, look]);

    /** Shows what is chosen, and keeps the controls in step with the engine after it moved on its own. */
    const show = useCallback(
        (next: string, nextWhere: Where) => {
            if (!engine) return;
            if (next === 'island') {
                engine.showIsland(nextWhere === 'page');
                setSceneProblem(null);
            } else if (engine.landscapes().some((landscape) => landscape.key === next)) {
                setSceneProblem(engine.showLandscape(next, nextWhere === 'page') ?? null);
            } else {
                setSceneProblem(engine.showScene(next, nextWhere === 'page') ?? null);
            }
            setPhrase(0);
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
            <Banner tone="bad" title={t('The playground could not start')}>
                {tm(failure)}{' '}
                <button type="button" className="underline" onClick={() => void load()}>
                    {t('Try again')}
                </button>
            </Banner>
        );
    }

    if (!engine || !status) {
        return (
            <Card>
                <p className="text-sm text-ink-soft">{t("Loading the launcher's engine…")}</p>
            </Card>
        );
    }

    const frame = frameCssSize(size.width, size.height, engine.pixelSize);
    const playing = shown === 'island' && where === 'page';
    const holding = status.holding;
    const lookedOver = landscapes.find((landscape) => landscape.key === shown);
    // A landscape says its own phrases; one that has none says those that go with any.
    const own = thoughts.filter((thought) => thought.landscape === shown);
    const said = own.length > 0 ? own : thoughts.filter((thought) => !thought.landscape);
    const text = lookedOver && said.length > 0 ? said[phrase % said.length].text : null;
    const phraseTop = (engine.ledgeRow / Math.max(1, size.height)) * frame.height;

    return (
        <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
            <div data-tour="playground">
                <div
                    className="relative overflow-hidden rounded-[28px] border-[6px] border-ink/80 bg-[#14121c] shadow-xl"
                    style={{ width: PHONE_SCREEN.width + 12, height: PHONE_SCREEN.height + 12 }}
                >
                    <canvas
                        ref={canvas}
                        aria-label={t('The scene as the launcher draws it')}
                        className="block touch-none select-none"
                        style={{ width: frame.width, height: frame.height, imageRendering: 'pixelated' }}
                        onPointerDown={onPointerDown}
                        onPointerMove={onPointerMove}
                        onPointerUp={onPointerUp}
                        onPointerCancel={() => (pointer.current = null)}
                    />
                    {text && where === 'page' && (
                        <p
                            className="pointer-events-none absolute inset-x-8 text-center font-mono text-base leading-snug text-[#f1e9ff]"
                            style={{ top: phraseTop + 40, textShadow: '0 1px 0 #100c26, 0 0 8px #100c26' }}
                        >
                            {text}
                        </p>
                    )}
                    {where === 'strip' && (
                        <div className="flex h-full flex-col items-center gap-3 p-6 text-xs text-white/40">
                            <div className="grid w-full grid-cols-4 gap-5 px-2">
                                {Array.from({ length: 12 }, (_, i) => (
                                    <span key={i} className="aspect-square rounded-2xl bg-white/8" />
                                ))}
                            </div>
                            {t('The home screen goes on here.')}
                        </div>
                    )}
                </div>
                <p className="mt-2 max-w-[423px] text-xs text-ink-soft">
                    {t("Drawn by the launcher's own engine, at its size on a 1080 × 2400 phone.")}{' '}
                    {shown === 'island'
                        ? where === 'page'
                            ? t('Tap with the tool in hand; drag to look around.')
                            : t('A tap gathers what is ripe; a tap on the house opens the island.')
                        : ''}
                </p>
            </div>

            <div className="min-w-0 space-y-5">
                {refused && (
                    <Banner tone="bad" title={t('LUMA on a phone would refuse this pack')}>
                        {t('{problem}. Until it is fixed, the playground shows the launcher without it.', {
                            problem: tm(refused),
                        })}
                    </Banner>
                )}
                {!refused && problems.length > 0 && (
                    <Banner tone="warn" title={t('Before this pack can be exported')}>
                        <ul className="list-disc pl-5">
                            {problems.map((problem) => (
                                <li key={problem}>{tm(problem)}</li>
                            ))}
                        </ul>
                    </Banner>
                )}
                {sceneProblem && (
                    <Banner tone="warn" title={t('This scene cannot be shown')}>
                        {tm(sceneProblem)}.
                    </Banner>
                )}

                <Card>
                    <div className="space-y-4">
                        <div className="flex flex-wrap items-center gap-3">
                            <Segmented
                                label={t('What to show')}
                                value={shown}
                                onChange={(next) => show(next, where)}
                                options={[
                                    { value: 'island', label: t('Island') },
                                    ...scenes.map((scene) => ({ value: scene.key, label: scene.name })),
                                    ...landscapes.map((landscape) => ({ value: landscape.key, label: landscape.name })),
                                ]}
                            />
                            <Segmented<Where>
                                label={t('Where')}
                                value={where}
                                onChange={(next) => show(shown, next)}
                                options={[
                                    { value: 'strip', label: t('Top of the home screen') },
                                    { value: 'page', label: t('Its own page') },
                                ]}
                            />
                        </div>
                        <Slider
                            label={t('Hour')}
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
                            label={t('Weather')}
                            value={weather}
                            onChange={(value) => {
                                setWeather(value);
                                engine.weather = value;
                            }}
                            options={[
                                { value: 'clear', label: t('Clear sky') },
                                { value: 'cloudy', label: t('Cloudy') },
                                { value: 'rain', label: t('Rain') },
                                { value: 'snow', label: t('Snow') },
                            ]}
                        />
                        {lookedOver && (
                            <div className="flex flex-wrap items-center gap-3">
                                <Segmented<Sitter>
                                    label={t('Who sits there')}
                                    value={sitter}
                                    onChange={(value) => {
                                        setSitter(value);
                                        engine.sitter = value;
                                    }}
                                    options={[
                                        { value: 'cat', label: t('Cat') },
                                        { value: 'robot', label: t('Robot') },
                                    ]}
                                />
                                {where === 'page' && said.length > 1 && (
                                    <Button size="sm" onClick={() => setPhrase(phrase + 1)}>
                                        {t('Another phrase')}
                                    </Button>
                                )}
                            </div>
                        )}
                        {shown === 'island' && (
                            <Segmented
                                label={t('Look')}
                                value={look}
                                onChange={(key) => {
                                    if (engine.wearLook(key)) setLook(key);
                                }}
                                options={looks.map((choice) => ({
                                    value: choice.key,
                                    label: choice.fromPack
                                        ? t('{name} (this pack)', { name: choice.name })
                                        : LOOKS[choice.key]
                                          ? t(LOOKS[choice.key])
                                          : choice.name,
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
                                    <span className="text-ink-soft">{t('Coins')}</span> {status.coins}
                                </span>
                                <span>
                                    <span className="text-ink-soft">{t('Level')}</span> {status.level}
                                </span>
                                <span>
                                    <span className="text-ink-soft">{t('Barn')}</span> {status.stored} (
                                    {tn(status.stockValue, '{count} coin', '{count} coins')})
                                </span>
                                {status.minutesSkipped > 0 && (
                                    <span className="text-ink-soft">
                                        {t('Clock moved on {time}', { time: durationOf(status.minutesSkipped) })}
                                    </span>
                                )}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <Button size="sm" onClick={() => act((e) => e.skipMinutes(10))}>
                                    {t('Skip 10 min')}
                                </Button>
                                <Button size="sm" onClick={() => act((e) => e.skipMinutes(60))}>
                                    {t('Skip 1 h')}
                                </Button>
                                <Button
                                    size="sm"
                                    disabled={status.stored === 0}
                                    onClick={() => act((e) => e.sell(null))}
                                >
                                    {t('Sell the barn')}
                                </Button>
                                <Button
                                    size="sm"
                                    disabled={status.expansionCost < 0}
                                    onClick={() => act((e) => e.expand())}
                                >
                                    {status.expansionCost < 0
                                        ? t('Island at its largest')
                                        : t('Grow the island ({cost})', { cost: status.expansionCost })}
                                </Button>
                                <Button size="sm" variant="flat" onClick={() => act((e) => e.resetIsland())}>
                                    {t('Start over')}
                                </Button>
                            </div>
                            {!playing ? (
                                <p className="text-sm text-ink-soft">
                                    {t(
                                        "Open the island on its own page to plant, build and harvest with the pack's things.",
                                    )}
                                </p>
                            ) : (
                                <>
                                    <Segmented<Tool>
                                        label={t('Tool')}
                                        value={(status.tool === 'place' ? '' : status.tool) as Tool}
                                        onChange={(tool) => act((e) => e.holdTool(tool))}
                                        options={TOOLS.map((option) => ({
                                            value: option.value,
                                            label: t(option.label),
                                        }))}
                                    />
                                    <div>
                                        <Segmented
                                            size="sm"
                                            label={t('Shelf')}
                                            value={shelf}
                                            onChange={setShelf}
                                            options={SHELVES.map((option) => ({
                                                value: option.value,
                                                label: t(option.label),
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
                                            {t('Drag the thing about, then confirm it with the tick under it.')}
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
    const { t, tn } = useLanguage();
    const title = !thing.fromPack && GOODS[thing.name] ? t(GOODS[thing.name]) : thing.title;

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
                    {title}
                    {thing.fromPack && <span className="ml-1 text-accent">●</span>}
                </span>
                <span className="block text-ink-soft">
                    {tn(thing.cost, '{count} coin', '{count} coins')}
                    {thing.growMinutes > 0 &&
                        ` · ${durationOf(thing.growMinutes)} · ${t('sells for {coins}', { coins: thing.sells })}`}
                </span>
            </span>
        </button>
    );
}

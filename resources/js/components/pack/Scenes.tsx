import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import Pictures, { PictureSelect, pictureUrl } from '@/components/pack/Pictures';
import SpriteThumb from '@/components/SpriteThumb';
import { Button, Card, EmptyState, Field, Switch } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';
import type {
    PackContent,
    PackScene,
    PackSummary,
    SceneActor,
    SceneCue,
    SceneLight,
    SceneWindow,
    Sprite,
} from '@/types';

const CUES: { value: SceneCue; label: string }[] = [
    { value: 'always', label: msg('Always') },
    { value: 'day', label: msg('By day') },
    { value: 'night', label: msg('At night') },
    { value: 'rain', label: msg('When it rains') },
    { value: 'music', label: msg('With music on') },
    { value: 'charging', label: msg('While charging') },
    { value: 'lowBattery', label: msg('On low battery') },
];

/** The English name of the moment `cue` stands for, to translate where it is shown. */
function cueLabel(cue: SceneCue): string {
    return CUES.find((entry) => entry.value === cue)?.label ?? cue;
}

/** What the window's place and size are called. */
const WINDOW_LABELS: Record<keyof Omit<SceneWindow, 'colours'>, string> = {
    x: 'x',
    y: 'y',
    width: msg('Width'),
    height: msg('Height'),
};

type Placing = 'light' | 'actor' | 'window' | null;

interface SceneData {
    name: string;
    name_es: string;
    backdrop: string | null;
    art_top: number;
    art_height: number;
    glow: string;
    window: SceneWindow | null;
    lights: SceneLight[];
    actors: SceneActor[];
    rain: boolean;
}

/** The name a scene's drawing goes by on it: the last part of its slot. */
function drawingName(sprite: Sprite): string {
    return sprite.slot?.split(':')[2] ?? '';
}

/** The backdrop with what stands on it: the place's own rows, the window, the lights and the actors. */
function Composer({
    pack,
    content,
    drawings,
    data,
    placing,
    onPlace,
}: {
    pack: PackSummary;
    content: PackContent;
    drawings: Sprite[];
    data: SceneData;
    placing: Placing;
    onPlace: (x: number, y: number) => void;
}) {
    const { t } = useLanguage();
    const picture = content.pictures.find((candidate) => candidate.path === data.backdrop);
    if (!picture) return <p className="text-sm text-ink-soft">{t('Choose a backdrop to place things on it.')}</p>;
    const scale = Math.max(1, Math.floor(480 / picture.width));

    return (
        <div
            className={`relative inline-block ${placing ? 'cursor-crosshair' : ''}`}
            style={{ width: picture.width * scale, height: picture.height * scale }}
            onClick={(event) => {
                if (!placing) return;
                const box = event.currentTarget.getBoundingClientRect();
                onPlace(Math.floor((event.clientX - box.left) / scale), Math.floor((event.clientY - box.top) / scale));
            }}
        >
            <img
                src={pictureUrl(pack, picture)}
                alt=""
                className="absolute inset-0 size-full [image-rendering:pixelated]"
            />
            {data.art_height > 0 && (
                <div
                    className="pointer-events-none absolute inset-x-0 border-y-2 border-dashed border-accent/80"
                    style={{ top: data.art_top * scale, height: data.art_height * scale }}
                    title={t("The place's own rows: what the strip over the pages shows")}
                />
            )}
            {data.window && (
                <div
                    className="pointer-events-none absolute border-2 border-sky-300"
                    style={{
                        left: data.window.x * scale,
                        top: data.window.y * scale,
                        width: data.window.width * scale,
                        height: data.window.height * scale,
                    }}
                />
            )}
            {data.lights.map((light, index) => (
                <div
                    key={`light-${index}`}
                    className="pointer-events-none absolute rounded-full"
                    style={{
                        left: (light.x - light.radius) * scale,
                        top: (light.y - light.radius) * scale,
                        width: light.radius * 2 * scale,
                        height: light.radius * 2 * scale,
                        background: `radial-gradient(circle, ${light.rgb}88 0%, transparent 70%)`,
                    }}
                />
            ))}
            {data.actors.map((actor, index) => {
                const sprite = drawings.find((drawing) => drawingName(drawing) === actor.sprite);
                return (
                    <div
                        key={`actor-${index}`}
                        className="pointer-events-none absolute outline outline-1 outline-white/60"
                        style={{ left: actor.x * scale, top: (actor.y + data.art_top) * scale }}
                        title={`${actor.sprite} · ${t(cueLabel(actor.when))}`}
                    >
                        {sprite ? (
                            <SpriteThumb art={sprite} box={Math.max(sprite.width, sprite.height) * scale} />
                        ) : (
                            <span className="text-xs text-white">{actor.sprite}</span>
                        )}
                    </div>
                );
            })}
        </div>
    );
}

function LightRow({
    light,
    onChange,
    onRemove,
}: {
    light: SceneLight;
    onChange: (patch: Partial<SceneLight>) => void;
    onRemove: () => void;
}) {
    const { t } = useLanguage();

    return (
        <div className="soft flex flex-wrap items-end gap-3 p-2 text-xs">
            <span className="font-mono">
                {light.x},{light.y}
            </span>
            <label>
                {t('Reach')}
                <input
                    type="number"
                    min={4}
                    max={160}
                    className="field mt-1 w-20"
                    value={light.radius}
                    onChange={(event) => onChange({ radius: Number(event.target.value) })}
                />
            </label>
            <label>
                {t('Colour')}
                <input
                    type="color"
                    className="mt-1 block"
                    value={light.rgb}
                    onChange={(event) => onChange({ rgb: event.target.value })}
                />
            </label>
            <label>
                {t('Upwards')}
                <input
                    type="number"
                    min={0}
                    max={1}
                    step={0.1}
                    className="field mt-1 w-20"
                    value={light.upward}
                    onChange={(event) => onChange({ upward: Number(event.target.value) })}
                />
            </label>
            <Switch checked={light.night} onChange={(night) => onChange({ night })} label={t('Only at night')} />
            <button type="button" className="ml-auto text-ink-soft hover:text-bad" onClick={onRemove}>
                {t('Remove')}
            </button>
        </div>
    );
}

function ActorRow({
    actor,
    drawings,
    onChange,
    onRemove,
}: {
    actor: SceneActor;
    drawings: Sprite[];
    onChange: (patch: Partial<SceneActor>) => void;
    onRemove: () => void;
}) {
    const { t } = useLanguage();

    return (
        <div className="soft flex flex-wrap items-end gap-3 p-2 text-xs">
            <select
                className="field w-36"
                value={actor.sprite}
                onChange={(event) => onChange({ sprite: event.target.value })}
            >
                {drawings.map((sprite) => (
                    <option key={sprite.id} value={drawingName(sprite)}>
                        {drawingName(sprite)}
                    </option>
                ))}
            </select>
            <span className="font-mono">
                {actor.x},{actor.y}
            </span>
            <select
                className="field w-40"
                value={actor.when}
                onChange={(event) => onChange({ when: event.target.value as SceneCue })}
            >
                {CUES.map((cue) => (
                    <option key={cue.value} value={cue.value}>
                        {t(cue.label)}
                    </option>
                ))}
            </select>
            <button type="button" className="ml-auto text-ink-soft hover:text-bad" onClick={onRemove}>
                {t('Remove')}
            </button>
        </div>
    );
}

function SceneDrawings({ pack, scene, drawings }: { pack: PackSummary; scene: PackScene; drawings: Sprite[] }) {
    const { t } = useLanguage();
    const drawing = useForm({ scene: scene.key, name: '', width: 16, height: 16 });

    return (
        <div className="border-t border-groove pt-4">
            <h4 className="text-sm font-medium">{t("The scene's drawings")}</h4>
            <p className="mt-1 text-xs text-ink-soft">
                {t(
                    'Small animated things to place on the backdrop: a fire, a cat, a blinking light. Up to 64 pixels a side.',
                )}
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
                {drawings.map((sprite) => (
                    <Link
                        key={sprite.id}
                        href={`/packs/${pack.id}/sprites/${sprite.id}`}
                        className="groove flex w-24 flex-col items-center rounded-[12px] p-2 text-[11px]"
                    >
                        <SpriteThumb art={sprite} box={48} />
                        <span className="mt-1">{drawingName(sprite)}</span>
                    </Link>
                ))}
            </div>
            <form
                className="mt-3 grid gap-3 sm:grid-cols-[1fr_6rem_6rem_auto] sm:items-end"
                onSubmit={(event) => {
                    event.preventDefault();
                    drawing.post(`/packs/${pack.id}/sprites`);
                }}
            >
                <Field
                    label={t('Name')}
                    maxLength={24}
                    placeholder="fire"
                    value={drawing.data.name}
                    onChange={(event) => drawing.setData('name', event.target.value)}
                    error={drawing.errors.name}
                />
                <Field
                    label={t('Width')}
                    type="number"
                    min={4}
                    max={64}
                    value={drawing.data.width}
                    onChange={(event) => drawing.setData('width', Number(event.target.value))}
                    error={drawing.errors.width}
                />
                <Field
                    label={t('Height')}
                    type="number"
                    min={4}
                    max={64}
                    value={drawing.data.height}
                    onChange={(event) => drawing.setData('height', Number(event.target.value))}
                />
                <Button type="submit" icon="plus" disabled={drawing.processing}>
                    {t('Add and draw')}
                </Button>
            </form>
        </div>
    );
}

function SceneEditor({
    pack,
    content,
    scene,
    sprites,
}: {
    pack: PackSummary;
    content: PackContent;
    scene: PackScene;
    sprites: Sprite[];
}) {
    const { t, tm } = useLanguage();
    const form = useForm<SceneData>({
        name: scene.names.en ?? '',
        name_es: scene.names.es ?? '',
        backdrop: scene.backdrop,
        art_top: scene.art_top,
        art_height: scene.art_height ?? 0,
        glow: scene.glow,
        window: scene.window,
        lights: scene.lights,
        actors: scene.actors,
        rain: scene.rain,
    });
    const [placing, setPlacing] = useState<Placing>(null);
    const drawings = sprites.filter((sprite) => sprite.slot?.startsWith(`scene:${scene.key}:`));
    const firstDrawing = drawings[0] ? drawingName(drawings[0]) : '';
    const sky = form.data.window;

    const place = (x: number, y: number) => {
        if (placing === 'light')
            form.setData('lights', [
                ...form.data.lights,
                { x, y, radius: 40, rgb: '#ffcc88', upward: 0.6, night: true },
            ]);
        if (placing === 'actor' && firstDrawing)
            form.setData('actors', [
                ...form.data.actors,
                { sprite: firstDrawing, x, y: y - form.data.art_top, when: 'always' },
            ]);
        if (placing === 'window') form.setData('window', { colours: sky?.colours ?? [], x, y, width: 40, height: 40 });
        setPlacing(null);
    };
    const changeLight = (index: number, patch: Partial<SceneLight>) =>
        form.setData(
            'lights',
            form.data.lights.map((light, at) => (at === index ? { ...light, ...patch } : light)),
        );
    const changeActor = (index: number, patch: Partial<SceneActor>) =>
        form.setData(
            'actors',
            form.data.actors.map((actor, at) => (at === index ? { ...actor, ...patch } : actor)),
        );
    const save = () => {
        form.transform((data) => ({
            ...data,
            backdrop: data.backdrop ?? '',
            window: data.window ? JSON.stringify(data.window) : '',
            lights: JSON.stringify(data.lights),
            actors: JSON.stringify(data.actors),
        }));
        form.put(`/packs/${pack.id}/scenes/${scene.id}`, { preserveScroll: true });
    };

    return (
        <div className="mt-4 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
                <Field
                    label={t('Name (English)')}
                    maxLength={24}
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    error={form.errors.name}
                />
                <Field
                    label={t('Name (Spanish, optional)')}
                    maxLength={24}
                    value={form.data.name_es}
                    onChange={(event) => form.setData('name_es', event.target.value)}
                    error={form.errors.name_es}
                />
                <PictureSelect
                    label={t('Backdrop')}
                    pictures={content.pictures}
                    filter={(picture) => picture.content_type === 'image/png'}
                    value={form.data.backdrop}
                    onChange={(path) => form.setData('backdrop', path)}
                    error={form.errors.backdrop}
                />
                <Field
                    label={t('Colours that glow at night')}
                    placeholder="#ffd27a, #ff9a3c"
                    value={form.data.glow}
                    onChange={(event) => form.setData('glow', event.target.value)}
                    error={form.errors.glow}
                />
                <Field
                    label={t('The place starts at row')}
                    type="number"
                    min={0}
                    max={400}
                    value={form.data.art_top}
                    onChange={(event) => form.setData('art_top', Number(event.target.value))}
                    error={form.errors.art_top}
                />
                <Field
                    label={t('and is this many rows tall (0 for all of it)')}
                    type="number"
                    min={0}
                    max={400}
                    value={form.data.art_height}
                    onChange={(event) => form.setData('art_height', Number(event.target.value))}
                    error={form.errors.art_height}
                    hint={t(
                        "Above and below may be more ceiling and floor: the scene's own page shows them, the strip only the place.",
                    )}
                />
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
                <Button
                    size="sm"
                    variant={placing === 'light' ? 'accent' : undefined}
                    onClick={() => setPlacing('light')}
                >
                    {t('Place a light')}
                </Button>
                <Button
                    size="sm"
                    variant={placing === 'actor' ? 'accent' : undefined}
                    disabled={!firstDrawing}
                    onClick={() => setPlacing('actor')}
                >
                    {t('Place an actor')}
                </Button>
                <Button
                    size="sm"
                    variant={placing === 'window' ? 'accent' : undefined}
                    onClick={() => setPlacing('window')}
                >
                    {t('Mark the window')}
                </Button>
                {placing && <span className="text-ink-soft">{t('Click on the backdrop.')}</span>}
            </div>
            <div className="scroll-soft overflow-auto">
                <Composer
                    pack={pack}
                    content={content}
                    drawings={drawings}
                    data={form.data}
                    placing={placing}
                    onPlace={place}
                />
            </div>

            {sky && (
                <div className="soft grid gap-3 p-3 sm:grid-cols-5">
                    <Field
                        label={t('Window colours (they show the sky)')}
                        className="sm:col-span-5"
                        placeholder="#9fd4ff, #7fb8e8"
                        value={sky.colours.join(', ')}
                        onChange={(event) =>
                            form.setData('window', {
                                ...sky,
                                colours: event.target.value
                                    .split(',')
                                    .map((colour) => colour.trim())
                                    .filter(Boolean),
                            })
                        }
                        error={form.errors.window}
                    />
                    {(['x', 'y', 'width', 'height'] as const).map((field) => (
                        <Field
                            key={field}
                            label={t(WINDOW_LABELS[field])}
                            type="number"
                            value={sky[field]}
                            onChange={(event) =>
                                form.setData('window', { ...sky, [field]: Number(event.target.value) })
                            }
                        />
                    ))}
                    <div className="flex items-end">
                        <button
                            type="button"
                            className="text-xs text-ink-soft hover:text-bad"
                            onClick={() => form.setData('window', null)}
                        >
                            {t('No window')}
                        </button>
                    </div>
                </div>
            )}

            {form.data.lights.length > 0 && (
                <div className="space-y-2">
                    <h4 className="text-sm font-medium">{t('Lights')}</h4>
                    {form.data.lights.map((light, index) => (
                        <LightRow
                            key={index}
                            light={light}
                            onChange={(patch) => changeLight(index, patch)}
                            onRemove={() =>
                                form.setData(
                                    'lights',
                                    form.data.lights.filter((_, at) => at !== index),
                                )
                            }
                        />
                    ))}
                    {form.errors.lights && <span className="block text-xs text-bad">{tm(form.errors.lights)}</span>}
                </div>
            )}

            {form.data.actors.length > 0 && (
                <div className="space-y-2">
                    <h4 className="text-sm font-medium">{t('Actors')}</h4>
                    {form.data.actors.map((actor, index) => (
                        <ActorRow
                            key={index}
                            actor={actor}
                            drawings={drawings}
                            onChange={(patch) => changeActor(index, patch)}
                            onRemove={() =>
                                form.setData(
                                    'actors',
                                    form.data.actors.filter((_, at) => at !== index),
                                )
                            }
                        />
                    ))}
                    {form.errors.actors && <span className="block text-xs text-bad">{tm(form.errors.actors)}</span>}
                </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
                <Switch
                    checked={form.data.rain}
                    onChange={(rain) => form.setData('rain', rain)}
                    label={t('Rain falls past the window when it rains')}
                />
                <Button variant="accent" disabled={form.processing} onClick={save}>
                    {t('Save scene')}
                </Button>
            </div>

            <SceneDrawings pack={pack} scene={scene} drawings={drawings} />
        </div>
    );
}

export default function Scenes({
    pack,
    content,
    sprites,
    editable,
}: {
    pack: PackSummary;
    content: PackContent;
    sprites: Sprite[];
    editable: boolean;
}) {
    const { t, tn } = useLanguage();
    const [open, setOpen] = useState<number | null>(content.scenes[0]?.id ?? null);
    const form = useForm({ key: '', name: '', name_es: '' });

    return (
        <div className="max-w-5xl animate-fade space-y-6">
            <Card>
                <h3 className="text-lg font-medium">{t('Scenes')}</h3>
                <p className="mt-1 text-sm text-ink-soft">
                    {t(
                        'A whole place for the living scene, like the cosy room: a backdrop drawn pixel for pixel, a window that shows the sky of the hour, lights that come on at night, and small drawings that move on it.',
                    )}
                </p>
                {content.scenes.length === 0 && (
                    <EmptyState icon="sparkle" title={t('No scenes yet')}>
                        {t('Upload a backdrop below, then add a scene.')}
                    </EmptyState>
                )}
                <ul className="mt-4 space-y-3">
                    {content.scenes.map((scene) => (
                        <li key={scene.id} className="soft p-3">
                            <div className="flex flex-wrap items-center gap-3">
                                <button
                                    type="button"
                                    className="font-medium hover:underline"
                                    onClick={() => setOpen(open === scene.id ? null : scene.id)}
                                >
                                    {scene.names.en}
                                </button>
                                <span className="font-mono text-xs text-ink-soft">
                                    {scene.key} · {scene.backdrop ?? t('no backdrop')} ·{' '}
                                    {tn(scene.lights.length, '{count} light', '{count} lights')} ·{' '}
                                    {tn(scene.actors.length, '{count} actor', '{count} actors')}
                                </span>
                                {editable && (
                                    <button
                                        type="button"
                                        className="ml-auto text-xs text-ink-soft hover:text-bad"
                                        onClick={() => {
                                            if (
                                                window.confirm(
                                                    t('Remove the scene "{name}" and its drawings?', {
                                                        name: scene.names.en,
                                                    }),
                                                )
                                            )
                                                router.delete(`/packs/${pack.id}/scenes/${scene.id}`, {
                                                    preserveScroll: true,
                                                });
                                        }}
                                    >
                                        {t('Remove')}
                                    </button>
                                )}
                            </div>
                            {open === scene.id && editable && (
                                <SceneEditor pack={pack} content={content} scene={scene} sprites={sprites} />
                            )}
                        </li>
                    ))}
                </ul>
                {editable && (
                    <form
                        className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end"
                        onSubmit={(event) => {
                            event.preventDefault();
                            form.post(`/packs/${pack.id}/scenes`, {
                                preserveScroll: true,
                                onSuccess: () => form.reset(),
                            });
                        }}
                    >
                        <Field
                            label={t('Key')}
                            maxLength={24}
                            placeholder="cabin"
                            value={form.data.key}
                            onChange={(event) => form.setData('key', event.target.value)}
                            error={form.errors.key}
                        />
                        <Field
                            label={t('Name (English)')}
                            maxLength={24}
                            value={form.data.name}
                            onChange={(event) => form.setData('name', event.target.value)}
                            error={form.errors.name}
                        />
                        <Field
                            label={t('Name (Spanish, optional)')}
                            maxLength={24}
                            value={form.data.name_es}
                            onChange={(event) => form.setData('name_es', event.target.value)}
                        />
                        <Button type="submit" icon="plus" disabled={form.processing}>
                            {t('Add scene')}
                        </Button>
                    </form>
                )}
            </Card>
            <Pictures pack={pack} pictures={content.pictures} editable={editable} />
        </div>
    );
}

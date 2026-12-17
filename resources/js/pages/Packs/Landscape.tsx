import { Link, router } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '@/components/Icon';
import MapEditor, { type Placing } from '@/components/landscape/MapEditor';
import Phrases from '@/components/landscape/Phrases';
import PrepareDialog from '@/components/landscape/PrepareDialog';
import Preview from '@/components/landscape/Preview';
import Layout from '@/components/Layout';
import { Banner, Button, Card, Field, PageHeader, Segmented, Slider, Switch } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';
import { decodeMap, encodeMap, HEIGHT, WIDTH, type LandscapeMap } from '@/lib/landscape';
import { guessMap } from '@/lib/landscapeArt';
import type { LandscapeDetails } from '@/lib/landscapePreview';
import { MOODS, moodsOf, type Mood } from '@/lib/moods';
import { fetchPicture, pngFile, type RgbaPicture } from '@/lib/pictures';
import type { LandscapeMoon, MoonStyle, PackLandscape, PackSummary, PackThought, Spot } from '@/types';

interface Props {
    pack: PackSummary;
    landscape: PackLandscape;
    /** All the phrases of the pack. */
    thoughts: PackThought[];
    editable: boolean;
}

const MOONS: { value: MoonStyle | 'none'; label: string }[] = [
    { value: 'none', label: msg('No moon') },
    { value: 'violet', label: msg('Violet') },
    { value: 'silver', label: msg('Silver') },
    { value: 'amber', label: msg('Amber') },
];

/** Where a moon hangs before it is moved: clear of whoever sits there, on the page and on the strip. */
const NEW_MOON: Omit<LandscapeMoon, 'style'> = { high: { x: 110, y: 90 }, low: { x: 110, y: 250 } };

interface Data {
    name: string;
    name_es: string;
    moods: Mood[];
    by_day: boolean;
    moon: LandscapeMoon | null;
    lamp: Spot | null;
    mist_rgb: string;
    mist_percent: number;
    leaves: number;
}

const dataOf = (landscape: PackLandscape): Data => ({
    name: landscape.names.en,
    name_es: landscape.names.es ?? '',
    moods: moodsOf(landscape.moods),
    by_day: landscape.by_day,
    moon: landscape.moon,
    lamp: landscape.lamp,
    mist_rgb: landscape.mist_rgb,
    mist_percent: landscape.mist_percent,
    leaves: landscape.leaves,
});

interface Art {
    picture: Uint8ClampedArray<ArrayBuffer>;
    map: LandscapeMap;
}

/** The page a landscape is worked on: its map over the picture, what it suits, its air, and how a phone shows it. */
export default function Landscape({ pack, landscape, thoughts, editable }: Props) {
    const { t, tm, language } = useLanguage();
    const href = `/packs/${pack.id}/landscapes/${landscape.id}`;
    const [data, setData] = useState(() => dataOf(landscape));
    const [art, setArt] = useState<Art | null>(null);
    const [kept, setKept] = useState<{ data: string; art: Art | null }>(() => ({
        data: JSON.stringify(data),
        art: null,
    }));
    const [failure, setFailure] = useState<string | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);
    const [placing, setPlacing] = useState<Placing>(null);
    const [replacing, setReplacing] = useState(false);
    const [tried, setTried] = useState<string | null>(null);

    useEffect(() => {
        let gone = false;
        Promise.all([fetchPicture(`${href}/picture`), fetchPicture(`${href}/map`)]).then(
            ([picture, map]) => {
                if (gone) return;
                const loaded = { picture: picture.rgba, map: decodeMap(map.rgba) };
                setArt(loaded);
                setKept((current) => ({ ...current, art: loaded }));
            },
            () => !gone && setFailure(msg('The picture of this landscape could not be loaded.')),
        );

        return () => {
            gone = true;
        };
    }, [href]);

    const dirty = editable && (JSON.stringify(data) !== kept.data || art !== kept.art);
    const change = (patch: Partial<Data>) => setData((current) => ({ ...current, ...patch }));

    const latest = useRef({ dirty, warning: '' });
    latest.current = { dirty, warning: t('Leave without saving? Your changes will be lost.') };
    useEffect(() => {
        const warn = (event: BeforeUnloadEvent) => {
            if (latest.current.dirty) event.preventDefault();
        };
        const stop = router.on('before', (event) => {
            const { method, url } = event.detail.visit;
            const leaving = method === 'get' && url.pathname !== window.location.pathname && latest.current.dirty;
            if (leaving && !window.confirm(latest.current.warning)) event.preventDefault();
        });
        window.addEventListener('beforeunload', warn);

        return () => {
            stop();
            window.removeEventListener('beforeunload', warn);
        };
    }, []);

    const details = useMemo<LandscapeDetails>(
        () => ({
            names: { en: data.name },
            moods: data.moods,
            by_day: data.by_day,
            moon: data.moon,
            lamp: data.lamp,
            mist_rgb: data.mist_rgb,
            mist_percent: data.mist_percent,
            leaves: data.leaves,
        }),
        [data],
    );

    /** One visit to the server, over once it answered; false when it was refused. */
    const send = (visit: (options: object) => void) =>
        new Promise<boolean>((resolve) => {
            let accepted = false;
            visit({
                preserveScroll: true,
                preserveState: true,
                onSuccess: () => (accepted = true),
                onError: (refused: Record<string, string>) => setErrors(refused),
                onFinish: () => resolve(accepted),
            });
        });

    const save = async () => {
        if (!art || saving) return;
        setSaving(true);
        setErrors({});
        try {
            const form = {
                ...data,
                moods: data.moods.join(','),
                moon: data.moon ? JSON.stringify(data.moon) : '',
                lamp: data.lamp ? JSON.stringify(data.lamp) : '',
            };
            if (!(await send((options) => router.put(href, form, options)))) return;
            setKept((current) => ({ ...current, data: JSON.stringify(data) }));

            if (art === kept.art) return;
            const size = { width: WIDTH, height: HEIGHT };
            const files: Record<string, File> = {
                map: await pngFile({ ...size, rgba: encodeMap(art.map) }, 'map.png'),
            };
            if (art.picture !== kept.art?.picture)
                files.picture = await pngFile({ ...size, rgba: art.picture }, 'picture.png');
            if (await send((options) => router.post(`${href}/art`, files, { ...options, forceFormData: true })))
                setKept((current) => ({ ...current, art }));
        } finally {
            setSaving(false);
        }
    };

    const place = (spot: Spot) => {
        if (placing === 'lamp') change({ lamp: spot });
        else if (placing && data.moon) change({ moon: { ...data.moon, [placing]: spot } });
        setPlacing(null);
    };
    const replace = async (picture: RgbaPicture, map: LandscapeMap) => {
        setArt({ picture: picture.rgba, map });
        setReplacing(false);
    };

    const own = thoughts.find((thought) => thought.landscape === landscape.key);
    const phrase = tried ?? (own ? (own.texts[language] ?? own.texts.en) : null);
    const problem = Object.values(errors)[0];
    const title = landscape.names[language] ?? landscape.names.en;

    return (
        <Layout title={`${title} · ${pack.name}`}>
            <PageHeader
                eyebrow={
                    <Link href={`/packs/${pack.id}`} className="inline-flex items-center gap-1 hover:underline">
                        <Icon name="back" size={12} /> {pack.name}
                    </Link>
                }
                title={title}
                subtitle={t('A landscape for the POV scene of the launcher.')}
                actions={
                    editable && (
                        <>
                            <Button icon="image" disabled={!art} onClick={() => setReplacing(true)}>
                                {t('Change the picture')}
                            </Button>
                            <span data-tour="landscape-save">
                                <Button
                                    variant="accent"
                                    icon="save"
                                    disabled={!dirty || saving || !art}
                                    onClick={() => void save()}
                                >
                                    {saving ? t('Saving…') : dirty ? t('Save') : t('Saved')}
                                </Button>
                            </span>
                        </>
                    )
                }
            />

            {failure && <Banner tone="bad">{t(failure)}</Banner>}
            {problem && (
                <div className="mb-5">
                    <Banner tone="bad" title={t('It was not saved')}>
                        {tm(problem)}
                    </Banner>
                </div>
            )}

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_21.5rem]">
                <div className="min-w-0 space-y-6">
                    <Card>
                        <h2 className="mb-4 text-lg font-medium">{t('The map of the picture')}</h2>
                        {art ? (
                            <MapEditor
                                picture={art.picture}
                                map={art.map}
                                onChange={(map) => setArt({ ...art, map })}
                                guess={() => guessMap(art.picture)}
                                editable={editable}
                                moon={data.moon}
                                lamp={data.lamp}
                                placing={placing}
                                onPlace={place}
                            />
                        ) : (
                            !failure && <p className="text-sm text-ink-soft">{t('Loading…')}</p>
                        )}
                    </Card>

                    <fieldset disabled={!editable} className="min-w-0 space-y-6">
                        <Card>
                            <div className="space-y-5">
                                <div className="grid gap-4 sm:grid-cols-2">
                                    <Field
                                        label={t('Name')}
                                        maxLength={24}
                                        value={data.name}
                                        onChange={(event) => change({ name: event.target.value })}
                                        error={errors.name}
                                    />
                                    <Field
                                        label={t('Name in Spanish (optional)')}
                                        maxLength={24}
                                        value={data.name_es}
                                        onChange={(event) => change({ name_es: event.target.value })}
                                        error={errors.name_es}
                                    />
                                </div>
                                <div data-tour="landscape-moods">
                                    <h2 className="text-lg font-medium">{t('What it suits')}</h2>
                                    <p className="mt-1 text-sm text-ink-soft">
                                        {t(
                                            'On a day whose phrase is about one of these, the launcher may choose this landscape. Pick at least one.',
                                        )}
                                    </p>
                                    <div className="mt-3 flex flex-wrap gap-2">
                                        {MOODS.map((mood) => {
                                            const chosen = data.moods.includes(mood.value);

                                            return (
                                                <button
                                                    key={mood.value}
                                                    type="button"
                                                    aria-pressed={chosen}
                                                    className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                                                        chosen ? 'soft-sm text-accent ring-2 ring-accent' : 'groove'
                                                    }`}
                                                    onClick={() =>
                                                        change({
                                                            moods: MOODS.map((each) => each.value).filter((value) =>
                                                                value === mood.value
                                                                    ? !chosen
                                                                    : data.moods.includes(value),
                                                            ),
                                                        })
                                                    }
                                                >
                                                    {t(mood.label)}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        </Card>

                        <Card>
                            <div className="space-y-5" data-tour="landscape-air">
                                <h2 className="text-lg font-medium">{t('Moon, lamp and air')}</h2>
                                <div className="flex flex-wrap items-center gap-3">
                                    <Segmented
                                        label={t('Moon')}
                                        size="sm"
                                        value={data.moon?.style ?? 'none'}
                                        onChange={(style) =>
                                            change({
                                                moon: style === 'none' ? null : { ...NEW_MOON, ...data.moon, style },
                                            })
                                        }
                                        options={MOONS.map(({ value, label }) => ({ value, label: t(label) }))}
                                    />
                                    {data.moon && (
                                        <>
                                            <Button size="sm" icon="moon" onClick={() => setPlacing('high')}>
                                                {t('Move it on the whole page')}
                                            </Button>
                                            <Button size="sm" icon="moon" onClick={() => setPlacing('low')}>
                                                {t('Move it on the home screen')}
                                            </Button>
                                        </>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-3">
                                    <Switch
                                        checked={data.lamp !== null}
                                        label={t('A lamp glows in the mist')}
                                        onChange={(on) => change({ lamp: on ? { x: 60, y: 340 } : null })}
                                    />
                                    {data.lamp && (
                                        <Button size="sm" icon="sun" onClick={() => setPlacing('lamp')}>
                                            {t('Move the lamp')}
                                        </Button>
                                    )}
                                </div>
                                <div className="grid gap-5 sm:grid-cols-[auto_1fr_1fr]">
                                    <label className="text-xs font-medium text-ink-soft">
                                        {t('Colour of the mist')}
                                        <input
                                            type="color"
                                            className="mt-1.5 block h-8 w-14"
                                            value={data.mist_rgb}
                                            onChange={(event) => change({ mist_rgb: event.target.value })}
                                        />
                                    </label>
                                    <Slider
                                        label={t('Mist')}
                                        value={data.mist_percent}
                                        min={0}
                                        max={200}
                                        step={10}
                                        format={(value) => `${value} %`}
                                        onChange={(mist_percent) => change({ mist_percent })}
                                    />
                                    <Slider
                                        label={t('How far the wind moves the leaves')}
                                        value={data.leaves}
                                        min={0}
                                        max={6}
                                        onChange={(leaves) => change({ leaves })}
                                    />
                                </div>
                                <Switch
                                    checked={data.by_day}
                                    label={t('The picture is lit by day: its mist is lighter')}
                                    onChange={(by_day) => change({ by_day })}
                                />
                            </div>
                        </Card>
                    </fieldset>

                    <Phrases
                        pack={pack}
                        thoughts={thoughts}
                        landscapes={[landscape]}
                        only={landscape}
                        editable={editable}
                        onTry={setTried}
                    />
                </div>

                <div className="lg:sticky lg:top-24" data-tour="landscape-preview">
                    <Card className="px-5!">
                        <h2 className="mb-4 text-lg font-medium">{t('On a phone')}</h2>
                        {art && <Preview details={details} picture={art.picture} map={art.map} phrase={phrase} />}
                    </Card>
                </div>
            </div>

            {replacing && (
                <PrepareDialog
                    title={t('Change the picture')}
                    confirm={t('Use this picture')}
                    onReady={replace}
                    onClose={() => setReplacing(false)}
                >
                    <p className="text-sm text-ink-soft">
                        {t('The map is guessed again for the new picture. Nothing changes until you save.')}
                    </p>
                </PrepareDialog>
            )}
        </Layout>
    );
}

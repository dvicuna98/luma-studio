import { Link, router } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from '@/components/Icon';
import Air from '@/components/landscape/Air';
import Hours, { type Which } from '@/components/landscape/Hours';
import MapEditor, { type Placing } from '@/components/landscape/MapEditor';
import Phrases from '@/components/landscape/Phrases';
import PrepareDialog from '@/components/landscape/PrepareDialog';
import Preview from '@/components/landscape/Preview';
import Layout from '@/components/Layout';
import { Banner, Button, Card, Field, PageHeader } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';
import { decodeMap, encodeMap, HEIGHT, WIDTH, type LandscapeMap } from '@/lib/landscape';
import { guessMap } from '@/lib/landscapeArt';
import { newAir, type LandscapeArt } from '@/lib/landscapeHours';
import type { LandscapeDraft } from '@/lib/landscapePreview';
import { MOODS, moodsOf, type Mood } from '@/lib/moods';
import { fetchPicture, pngFile, type RgbaPicture } from '@/lib/pictures';
import type { LandscapeAir, PackLandscape, PackSummary, PackThought, Spot } from '@/types';

interface Props {
    pack: PackSummary;
    landscape: PackLandscape;
    /** All the phrases of the pack. */
    thoughts: PackThought[];
    editable: boolean;
}

/** The hour the preview goes to when a landscape is worked on by day or by night. */
const previewHour = (byDay: boolean) => (byDay ? 12 : 21);

/** What is the same at both hours. */
interface Data {
    name: string;
    name_es: string;
    moods: Mood[];
    by_day: boolean;
}

/** One hour as it is being worked on; its art is null until it has come from the server. */
interface Hour {
    air: LandscapeAir;
    art: LandscapeArt | null;
}

interface Work {
    data: Data;
    painted: Hour;
    other: Hour | null;
}

const airOf = ({ moon, lamp, mist_rgb, mist_percent, leaves }: LandscapeAir): LandscapeAir => ({
    moon,
    lamp,
    mist_rgb,
    mist_percent,
    leaves,
});

const workOn = (landscape: PackLandscape): Work => ({
    data: {
        name: landscape.names.en,
        name_es: landscape.names.es ?? '',
        moods: moodsOf(landscape.moods),
        by_day: landscape.by_day,
    },
    painted: { air: airOf(landscape), art: null },
    other: landscape.other && { air: airOf(landscape.other), art: null },
});

const same = (one: unknown, other: unknown) => JSON.stringify(one) === JSON.stringify(other);
const sameHour = (one: Hour | null, other: Hour | null) =>
    one === other || (one !== null && other !== null && one.art === other.art && same(one.air, other.air));

/** An hour's air as the server takes it. */
const formOf = (air: LandscapeAir) => ({
    ...air,
    moon: air.moon ? JSON.stringify(air.moon) : '',
    lamp: air.lamp ? JSON.stringify(air.lamp) : '',
});

async function artAt(address: string): Promise<LandscapeArt> {
    const [picture, map] = await Promise.all([fetchPicture(`${address}/picture`), fetchPicture(`${address}/map`)]);

    return { picture: picture.rgba, map: decodeMap(map.rgba) };
}

/** The page a landscape is worked on: its day and night, its map, what it suits, its air, and how a phone shows it. */
export default function Landscape({ pack, landscape, thoughts, editable }: Props) {
    const { t, tm, language } = useLanguage();
    const href = `/packs/${pack.id}/landscapes/${landscape.id}`;
    const [work, setWork] = useState(() => workOn(landscape));
    const [kept, setKept] = useState(work);
    const [which, setWhich] = useState<Which>('painted');
    const [shownAt, setShownAt] = useState(() => previewHour(landscape.by_day));
    const [failure, setFailure] = useState<string | null>(null);
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [saving, setSaving] = useState(false);
    const [placing, setPlacing] = useState<Placing>(null);
    const [replacing, setReplacing] = useState(false);
    const [tried, setTried] = useState<string | null>(null);

    const hadOther = useRef(landscape.other !== null);
    useEffect(() => {
        let gone = false;
        Promise.all([artAt(href), hadOther.current ? artAt(`${href}/other`) : null]).then(
            ([painted, other]) => {
                if (gone) return;
                const loaded = (current: Work): Work => ({
                    ...current,
                    painted: { ...current.painted, art: painted },
                    other: current.other && { ...current.other, art: other },
                });
                setWork(loaded);
                setKept(loaded);
            },
            () => !gone && setFailure(msg('The picture of this landscape could not be loaded.')),
        );

        return () => {
            gone = true;
        };
    }, [href]);

    const { data, painted, other } = work;
    const { air, art } = (which === 'other' && other) || painted;
    const dirty =
        editable && !(same(data, kept.data) && sameHour(painted, kept.painted) && sameHour(other, kept.other));

    const change = (patch: Partial<Data>) =>
        setWork((current) => ({ ...current, data: { ...current.data, ...patch } }));
    /** Changes the hour that is being worked on. */
    const changeHour = (patch: (hour: Hour) => Partial<Hour>) =>
        setWork((current) => {
            const changed = (each: Hour) => ({ ...each, ...patch(each) });

            return which === 'other' && current.other
                ? { ...current, other: changed(current.other) }
                : { ...current, painted: changed(current.painted) };
        });
    const changeAir = (patch: Partial<LandscapeAir>) =>
        changeHour((current) => ({ air: { ...current.air, ...patch } }));

    const isDay = (each: Which) => (each === 'painted' ? data.by_day : !data.by_day);
    const turnTo = (next: Which) => {
        setWhich(next);
        setPlacing(null);
        setShownAt(previewHour(isDay(next)));
    };
    /** Says whether the hour it was painted at is the day; the other one is then the night, or the day. */
    const lightByDay = (by_day: boolean) => {
        change({ by_day });
        setShownAt(previewHour(which === 'painted' ? by_day : !by_day));
    };
    const add = (added: LandscapeArt) => {
        setWork((current) => ({
            ...current,
            other: { air: newAir(!current.data.by_day, current.painted.air), art: added },
        }));
        turnTo('other');
    };
    const remove = () => {
        setWork((current) => ({ ...current, other: null }));
        turnTo('painted');
    };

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

    const draft = useMemo<LandscapeDraft | null>(
        () =>
            painted.art && {
                names: { en: data.name },
                moods: data.moods,
                by_day: data.by_day,
                painted: { air: painted.air, art: painted.art },
                other: other?.art ? { air: other.air, art: other.art } : null,
            },
        [data, painted, other],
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

    /** Sends the map of `art`, and its picture unless `before` had the same, when any of it is new. */
    const sendArt = async (address: string, art: LandscapeArt | null, before: LandscapeArt | null) => {
        if (!art || art === before) return true;
        const size = { width: WIDTH, height: HEIGHT };
        const files: Record<string, File> = {
            map: await pngFile({ ...size, rgba: encodeMap(art.map) }, 'map.png'),
        };
        if (art.picture !== before?.picture)
            files.picture = await pngFile({ ...size, rgba: art.picture }, 'picture.png');

        return send((options) => router.post(address, files, { ...options, forceFormData: true }));
    };

    /** Keeps the other hour as it is `now`, new, changed or gone since `before`. */
    const sendOther = async (now: Hour | null, before: Hour | null) => {
        const address = `${href}/other`;
        if (sameHour(now, before)) return true;
        if (!now) return send((options) => router.delete(address, options));

        return (
            (await sendArt(address, now.art, before?.art ?? null)) &&
            send((options) => router.put(address, formOf(now.air), options))
        );
    };

    const save = async () => {
        if (!draft || saving) return;
        setSaving(true);
        setErrors({});
        try {
            const form = { ...data, moods: data.moods.join(','), ...formOf(painted.air) };
            if (!(await send((options) => router.put(href, form, options)))) return;
            setKept((current) => ({ ...current, data, painted: { ...current.painted, air: painted.air } }));

            if (!(await sendArt(`${href}/art`, painted.art, kept.painted.art))) return;
            setKept((current) => ({ ...current, painted }));

            if (await sendOther(other, kept.other)) setKept((current) => ({ ...current, other }));
        } finally {
            setSaving(false);
        }
    };

    const place = (spot: Spot) => {
        if (placing === 'lamp') changeAir({ lamp: spot });
        else if (placing && air.moon) changeAir({ moon: { ...air.moon, [placing]: spot } });
        setPlacing(null);
    };
    const replace = async (picture: RgbaPicture, map: LandscapeMap) => {
        changeHour(() => ({ art: { picture: picture.rgba, map } }));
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
                                    disabled={!dirty || saving || !draft}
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
                    <Hours
                        byDay={data.by_day}
                        painted={painted.art}
                        hasOther={other !== null}
                        which={which}
                        onWhich={turnTo}
                        onByDay={lightByDay}
                        onAdd={add}
                        onRemove={remove}
                        editable={editable}
                    />
                    <Card>
                        <h2 className="mb-4 text-lg font-medium">{t('The map of the picture')}</h2>
                        {art ? (
                            <MapEditor
                                // Each hour has steps of its own to take back.
                                key={which}
                                picture={art.picture}
                                map={art.map}
                                onChange={(map) => changeHour(() => ({ art: { ...art, map } }))}
                                guess={() => guessMap(art.picture)}
                                editable={editable}
                                moon={air.moon}
                                lamp={air.lamp}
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

                        <Air air={air} onChange={changeAir} onPlace={setPlacing} />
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
                        {draft && <Preview draft={draft} hour={shownAt} onHour={setShownAt} phrase={phrase} />}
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

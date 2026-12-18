import { Link, router } from '@inertiajs/react';
import { useState } from 'react';
import Phrases from '@/components/landscape/Phrases';
import PrepareDialog from '@/components/landscape/PrepareDialog';
import { Button, Chip, EmptyState, Field } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { encodeMap, HEIGHT, keyFor, WIDTH, type LandscapeMap } from '@/lib/landscape';
import { looksByDay } from '@/lib/landscapeArt';
import { moodLabel, moodsOf } from '@/lib/moods';
import { pngFile, type RgbaPicture } from '@/lib/pictures';
import type { PackContent, PackLandscape, PackSummary } from '@/types';

/** The most landscapes the launcher reads from a pack. */
const MOST = 12;

/** The two sides of a slanted cut through a picture: the day is seen on the left one, the night on the right one. */
const LEFT_HALF = 'polygon(0 0, 62% 0, 38% 100%, 0 100%)';
const RIGHT_HALF = 'polygon(62% 0, 100% 0, 100% 100%, 38% 100%)';

function NewLandscape({ pack, taken, onClose }: { pack: PackSummary; taken: string[]; onClose: () => void }) {
    const { t, tm } = useLanguage();
    const [name, setName] = useState('');
    const [errors, setErrors] = useState<Record<string, string>>({});
    const failure = errors.key ?? errors.picture ?? errors.map;

    const create = async (picture: RgbaPicture, map: LandscapeMap) => {
        const data = {
            key: keyFor(name, taken),
            name: name.trim(),
            by_day: looksByDay(picture.rgba, map.planes),
            picture: await pngFile(picture, 'picture.png'),
            map: await pngFile({ width: WIDTH, height: HEIGHT, rgba: encodeMap(map) }, 'map.png'),
        };

        return new Promise<void>((resolve) =>
            router.post(`/packs/${pack.id}/landscapes`, data, {
                forceFormData: true,
                onError: setErrors,
                onFinish: () => resolve(),
            }),
        );
    };

    return (
        <PrepareDialog
            title={t('New landscape')}
            confirm={t('Create the landscape')}
            complete={name.trim().length > 0}
            onReady={create}
            onClose={onClose}
        >
            <Field
                label={t('Name')}
                autoFocus
                maxLength={24}
                placeholder={t('Harbour at dusk')}
                value={name}
                onChange={(event) => setName(event.target.value)}
                error={errors.name}
            />
            {failure && <p className="text-sm text-bad">{tm(failure)}</p>}
        </PrepareDialog>
    );
}

function LandscapeCard({
    pack,
    landscape,
    phrases,
    editable,
}: {
    pack: PackSummary;
    landscape: PackLandscape;
    phrases: number;
    editable: boolean;
}) {
    const { t, tn, language } = useLanguage();
    const href = `/packs/${pack.id}/landscapes/${landscape.id}`;
    const name = landscape.names[language] ?? landscape.names.en;
    const moods = moodsOf(landscape.moods);

    return (
        <li className="soft lift flex flex-col p-2.5">
            <Link href={href}>
                <span className="relative block overflow-hidden rounded-[14px]">
                    <img
                        src={`${href}/picture?${encodeURIComponent(landscape.updated_at)}`}
                        alt={name}
                        loading="lazy"
                        className="aspect-[2/3] w-full object-cover [image-rendering:pixelated]"
                    />
                    {landscape.other && (
                        <img
                            src={`${href}/other/picture?${encodeURIComponent(landscape.other.updated_at)}`}
                            alt=""
                            loading="lazy"
                            className="absolute inset-0 size-full object-cover [image-rendering:pixelated]"
                            style={{ clipPath: landscape.by_day ? RIGHT_HALF : LEFT_HALF }}
                        />
                    )}
                </span>
                <span className="mt-3 block truncate px-1 text-sm font-medium">{name}</span>
                <span className="block px-1 text-[11px] text-ink-soft">
                    {tn(phrases, '{count} phrase of its own', '{count} phrases of its own')}
                </span>
            </Link>
            <div className="mt-2 flex flex-wrap gap-1 px-1">
                {landscape.other && <Chip>{t('Day and night')}</Chip>}
                {moods.length === 0 ? (
                    <span className="text-[11px] text-warn">{t('No mood yet')}</span>
                ) : (
                    moods.map((mood) => <Chip key={mood}>{t(moodLabel(mood))}</Chip>)
                )}
            </div>
            {editable && (
                <div className="mt-auto flex items-center justify-between px-1 pt-3 pb-1 text-xs">
                    <Link href={href} className="font-medium text-accent hover:underline">
                        {t('Edit')}
                    </Link>
                    <button
                        type="button"
                        className="text-ink-soft transition-colors hover:text-bad"
                        onClick={() => {
                            if (window.confirm(t('Remove "{name}" from this pack?', { name })))
                                router.delete(href, { preserveScroll: true, preserveState: true });
                        }}
                    >
                        {t('Remove')}
                    </button>
                </div>
            )}
        </li>
    );
}

/** The pack's places for the launcher's point of view scene to look out over, and what is said before them. */
export default function Landscapes({
    pack,
    content,
    editable,
}: {
    pack: PackSummary;
    content: PackContent;
    editable: boolean;
}) {
    const { t } = useLanguage();
    const [creating, setCreating] = useState(false);
    const { landscapes, thoughts } = content;
    const add = editable && (
        <Button
            variant="accent"
            icon="plus"
            data-tour="new-landscape"
            disabled={landscapes.length >= MOST}
            onClick={() => setCreating(true)}
        >
            {t('New landscape')}
        </Button>
    );

    return (
        <div className="animate-fade space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <p className="max-w-2xl text-sm text-ink-soft">
                    {t(
                        'A landscape is what the cat or the robot looks out over in the POV scene. The launcher adds the moon, the mist, the rain and the snow; you bring the place.',
                    )}
                </p>
                {landscapes.length > 0 && add}
            </div>
            {landscapes.length === 0 ? (
                <EmptyState icon="image" title={t('No landscapes yet')} action={add || undefined}>
                    {t('Start from any picture: pixel art of your own, a painting or a photo of yours.')}
                </EmptyState>
            ) : (
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                    {landscapes.map((landscape) => (
                        <LandscapeCard
                            key={landscape.id}
                            pack={pack}
                            landscape={landscape}
                            phrases={thoughts.filter((thought) => thought.landscape === landscape.key).length}
                            editable={editable}
                        />
                    ))}
                </ul>
            )}
            <Phrases pack={pack} thoughts={thoughts} landscapes={landscapes} editable={editable} />
            {creating && (
                <NewLandscape
                    pack={pack}
                    taken={landscapes.map((landscape) => landscape.key)}
                    onClose={() => setCreating(false)}
                />
            )}
        </div>
    );
}

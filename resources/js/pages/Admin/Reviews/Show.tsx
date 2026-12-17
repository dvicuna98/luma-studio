import { Link, useForm } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import Icon from '@/components/Icon';
import Layout from '@/components/Layout';
import SpriteThumb from '@/components/SpriteThumb';
import { Banner, Button, Card, Chip, PageHeader, Segmented, StatusBadge } from '@/components/ui';
import { categoryLabel, filmOf, slotOf } from '@/lib/catalog';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';
import { moodLabel, moodsOf } from '@/lib/moods';
import type { ItemKind, Names, PackContent, PackLook, PackSummary, Sprite } from '@/types';

interface Props {
    pack: PackSummary;
    sprites: Sprite[];
    problems: string[];
    content: PackContent;
}

const BASES: Record<PackLook['base'], string> = { meadow: msg('meadow'), snow: msg('snow') };

const KINDS: Record<ItemKind, string> = {
    crop: msg('crop'),
    tree: msg('tree'),
    decor: msg('decor'),
    animal: msg('animal'),
};

/** What the pack brings besides redesigns: its looks, things, scenes and theme, at a glance. */
function ContentSummary({ content }: { content: PackContent }) {
    const { language, t, tn } = useLanguage();
    const name = (names: Names) => names[language] ?? names.en;
    const rows: [string, string[]][] = [
        [t('Looks'), content.looks.map((look) => `${name(look.names)} (${t(BASES[look.base])})`)],
        [
            t('Things'),
            content.items.map((item) =>
                tn(
                    item.price,
                    '{name}: {kind}, {count} coin, level {level}',
                    '{name}: {kind}, {count} coins, level {level}',
                    {
                        name: name(item.names),
                        kind: t(KINDS[item.kind]),
                        level: item.level,
                    },
                ),
            ),
        ],
        [
            t('Scenes'),
            content.scenes.map((scene) =>
                t('{name}: {lights}, {actors}', {
                    name: name(scene.names),
                    lights: tn(scene.lights.length, '{count} light', '{count} lights'),
                    actors: tn(scene.actors.length, '{count} actor', '{count} actors'),
                }),
            ),
        ],
        [
            t('Landscapes'),
            content.landscapes.map(
                (landscape) =>
                    `${name(landscape.names)} (${moodsOf(landscape.moods)
                        .map((mood) => t(moodLabel(mood)))
                        .join(', ')})`,
            ),
        ],
        [t('Phrases'), content.thoughts.map((thought) => name(thought.texts))],
        [t('Theme'), content.theme ? [JSON.parse(content.theme).name ?? t('Unnamed')] : []],
        [t('Credits'), (content.credits ?? '').split('\n').filter(Boolean)],
    ];
    const shown = rows.filter(([, values]) => values.length > 0);
    if (shown.length === 0) return null;

    return (
        <Card className="mb-6">
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
                {shown.map(([label, values]) => (
                    <div key={label}>
                        <dt className="text-xs font-medium tracking-wide text-ink-soft uppercase">{label}</dt>
                        <dd className="mt-1 space-y-0.5">
                            {values.map((value) => (
                                <div key={value}>{value}</div>
                            ))}
                        </dd>
                    </div>
                ))}
            </dl>
        </Card>
    );
}

const BACKDROPS = [
    { value: 'check', label: msg('Chequered'), colour: undefined },
    { value: 'grass', label: msg('Grass'), colour: '#7fae42' },
    { value: 'light', label: msg('Light'), colour: '#f1f2f6' },
    { value: 'dark', label: msg('Dark'), colour: '#1c1f2a' },
] as const;

type Backdrop = (typeof BACKDROPS)[number]['value'];

function Comparison({ sprite, backdrop }: { sprite: Sprite; backdrop: string | undefined }) {
    const { t } = useLanguage();
    const slot = slotOf(sprite.slot);
    const original = useMemo(() => (slot ? filmOf(slot) : null), [slot]);
    const frame = `flex h-36 flex-1 items-center justify-center rounded-[14px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)] ${backdrop ? '' : 'checkerboard'}`;

    return (
        <div className="soft p-3">
            <div className="flex gap-3">
                {original && (
                    <figure className="min-w-0 flex-1">
                        <div className={frame} style={{ background: backdrop }}>
                            <SpriteThumb art={original} box={112} />
                        </div>
                        <figcaption className="mt-1.5 text-center text-[11px] text-ink-soft">{t('Today')}</figcaption>
                    </figure>
                )}
                <figure className="min-w-0 flex-1">
                    <div className={frame} style={{ background: backdrop }}>
                        <SpriteThumb art={sprite} box={112} />
                    </div>
                    <figcaption className="mt-1.5 text-center text-[11px] font-medium text-accent">
                        {original ? t('Proposed') : t('New item')}
                    </figcaption>
                </figure>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 px-1 pb-1">
                <span className="truncate text-sm font-medium">{slot ? t(slot.label) : sprite.name}</span>
                <span className="shrink-0 font-mono text-[11px] text-ink-soft">
                    {sprite.width}×{sprite.height} · {t(categoryLabel(sprite.category))}
                </span>
            </div>
        </div>
    );
}

export default function Show({ pack, sprites, problems, content }: Props) {
    const { t, tn, tm, ago } = useLanguage();
    const form = useForm({ decision: 'approve', note: '' });
    const [backdrop, setBackdrop] = useState<Backdrop>('grass');
    const colour = BACKDROPS.find((option) => option.value === backdrop)?.colour;
    const waiting = pack.status === 'submitted';

    const decide = (decision: 'approve' | 'reject') => {
        form.transform((data) => ({ ...data, decision }));
        form.put(`/admin/reviews/${pack.id}`);
    };

    return (
        <Layout title={t('Review · {name}', { name: pack.name })}>
            <PageHeader
                eyebrow={
                    <Link href="/admin/reviews" className="inline-flex items-center gap-1 hover:underline">
                        <Icon name="back" size={12} /> {t('Reviews')}
                    </Link>
                }
                title={
                    <span className="flex flex-wrap items-center gap-3">
                        {pack.name}
                        <StatusBadge status={pack.status} />
                    </span>
                }
                subtitle={
                    <>
                        {t('by {author}', { author: pack.author ?? '' })} ·{' '}
                        {tn(sprites.length, '{count} sprite', '{count} sprites')}
                        {pack.submitted_at && ` · ${t('sent {when}', { when: ago(pack.submitted_at) })}`}
                        {pack.description && ` · ${pack.description}`}
                    </>
                }
                actions={
                    <a href={`/packs/${pack.id}/export`} className="control h-10 px-4 text-sm">
                        <Icon name="download" size={17} />
                        {t('Export')}
                    </a>
                }
            />

            <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
                <div>
                    <ContentSummary content={content} />
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <Chip>
                            {tn(
                                sprites.filter((sprite) => sprite.slot !== null).length,
                                '{count} redesign',
                                '{count} redesigns',
                            )}
                        </Chip>
                        <Segmented<Backdrop>
                            label={t('Background')}
                            size="sm"
                            value={backdrop}
                            onChange={setBackdrop}
                            options={BACKDROPS.map(({ value, label }) => ({ value, label: t(label) }))}
                        />
                    </div>
                    <div className="stagger grid gap-4 sm:grid-cols-2">
                        {sprites.map((sprite) => (
                            <Comparison key={sprite.id} sprite={sprite} backdrop={colour} />
                        ))}
                    </div>
                </div>

                <aside className="space-y-4 lg:sticky lg:top-24 lg:h-fit">
                    {problems.length > 0 && (
                        <Banner tone="warn" title={t('This pack is not complete')}>
                            <ul className="mt-1 list-disc space-y-0.5 pl-4">
                                {problems.map((problem) => (
                                    <li key={problem}>{tm(problem)}</li>
                                ))}
                            </ul>
                        </Banner>
                    )}

                    {waiting ? (
                        <Card className="animate-rise">
                            <h2 className="text-lg font-medium">{t('Your decision')}</h2>
                            <p className="mt-1 text-sm text-ink-soft">
                                {t('Approving accepts the pack for the launcher. Sending it back needs a note.')}
                            </p>
                            <label className="mt-4 block">
                                <span className="mb-1.5 block text-xs font-medium text-ink-soft">
                                    {t('Note for the creator')}
                                </span>
                                <textarea
                                    className="field min-h-24 resize-y"
                                    maxLength={250}
                                    placeholder={t('What should change?')}
                                    value={form.data.note}
                                    onChange={(event) => form.setData('note', event.target.value)}
                                />
                                {form.errors.note && (
                                    <span className="mt-1.5 block animate-fade text-xs text-bad">
                                        {tm(form.errors.note)}
                                    </span>
                                )}
                            </label>
                            <div className="mt-4 grid grid-cols-2 gap-3">
                                <Button
                                    variant="danger"
                                    icon="undo"
                                    disabled={form.processing}
                                    onClick={() => decide('reject')}
                                >
                                    {t('Send back')}
                                </Button>
                                <Button
                                    variant="accent"
                                    icon="check"
                                    disabled={form.processing}
                                    onClick={() => decide('approve')}
                                >
                                    {t('Approve')}
                                </Button>
                            </div>
                        </Card>
                    ) : (
                        <Banner
                            tone={pack.status === 'approved' ? 'good' : 'info'}
                            title={pack.status === 'approved' ? t('Approved') : t('Not waiting for review')}
                        >
                            {pack.review_note ?? t('There is nothing to decide on this pack right now.')}
                        </Banner>
                    )}
                </aside>
            </div>
        </Layout>
    );
}

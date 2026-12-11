import { Link, useForm } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import Icon from '@/components/Icon';
import Layout from '@/components/Layout';
import SpriteThumb from '@/components/SpriteThumb';
import { Banner, Button, Card, Chip, PageHeader, Segmented, StatusBadge } from '@/components/ui';
import { categoryLabel, filmOf, slotOf } from '@/lib/catalog';
import { plural, timeAgo } from '@/lib/format';
import type { PackContent, PackSummary, Sprite } from '@/types';

interface Props {
    pack: PackSummary;
    sprites: Sprite[];
    problems: string[];
    content: PackContent;
}

/** What the pack brings besides redesigns: its looks, things, scenes and theme, at a glance. */
function ContentSummary({ content }: { content: PackContent }) {
    const rows: [string, string[]][] = [
        ['Looks', content.looks.map((look) => `${look.names.en} (${look.base})`)],
        [
            'Things',
            content.items.map((item) => `${item.names.en}: ${item.kind}, ${item.price} coins, level ${item.level}`),
        ],
        [
            'Scenes',
            content.scenes.map(
                (scene) => `${scene.names.en}: ${scene.lights.length} lights, ${scene.actors.length} actors`,
            ),
        ],
        ['Theme', content.theme ? [JSON.parse(content.theme).name ?? 'Unnamed'] : []],
        ['Credits', (content.credits ?? '').split('\n').filter(Boolean)],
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
    { value: 'check', label: 'Chequered', colour: undefined },
    { value: 'grass', label: 'Grass', colour: '#7fae42' },
    { value: 'light', label: 'Light', colour: '#f1f2f6' },
    { value: 'dark', label: 'Dark', colour: '#1c1f2a' },
] as const;

type Backdrop = (typeof BACKDROPS)[number]['value'];

function Comparison({ sprite, backdrop }: { sprite: Sprite; backdrop: string | undefined }) {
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
                        <figcaption className="mt-1.5 text-center text-[11px] text-ink-soft">Today</figcaption>
                    </figure>
                )}
                <figure className="min-w-0 flex-1">
                    <div className={frame} style={{ background: backdrop }}>
                        <SpriteThumb art={sprite} box={112} />
                    </div>
                    <figcaption className="mt-1.5 text-center text-[11px] font-medium text-accent">
                        {original ? 'Proposed' : 'New item'}
                    </figcaption>
                </figure>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 px-1 pb-1">
                <span className="truncate text-sm font-medium">{slot?.label ?? sprite.name}</span>
                <span className="shrink-0 font-mono text-[11px] text-ink-soft">
                    {sprite.width}×{sprite.height} · {categoryLabel(sprite.category)}
                </span>
            </div>
        </div>
    );
}

export default function Show({ pack, sprites, problems, content }: Props) {
    const form = useForm({ decision: 'approve', note: '' });
    const [backdrop, setBackdrop] = useState<Backdrop>('grass');
    const colour = BACKDROPS.find((option) => option.value === backdrop)?.colour;
    const waiting = pack.status === 'submitted';

    const decide = (decision: 'approve' | 'reject') => {
        form.transform((data) => ({ ...data, decision }));
        form.put(`/admin/reviews/${pack.id}`);
    };

    return (
        <Layout title={`Review · ${pack.name}`}>
            <PageHeader
                eyebrow={
                    <Link href="/admin/reviews" className="inline-flex items-center gap-1 hover:underline">
                        <Icon name="back" size={12} /> Reviews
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
                        by {pack.author} · {plural(sprites.length, 'sprite')}
                        {pack.submitted_at && ` · sent ${timeAgo(pack.submitted_at)}`}
                        {pack.description && ` · ${pack.description}`}
                    </>
                }
                actions={
                    <a href={`/packs/${pack.id}/export`} className="control h-10 px-4 text-sm">
                        <Icon name="download" size={17} />
                        Export
                    </a>
                }
            />

            <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
                <div>
                    <ContentSummary content={content} />
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                        <Chip>{plural(sprites.filter((sprite) => sprite.slot !== null).length, 'redesign')}</Chip>
                        <Segmented<Backdrop>
                            label="Background"
                            size="sm"
                            value={backdrop}
                            onChange={setBackdrop}
                            options={BACKDROPS.map(({ value, label }) => ({ value, label }))}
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
                        <Banner tone="warn" title="This pack is not complete">
                            <ul className="mt-1 list-disc space-y-0.5 pl-4">
                                {problems.map((problem) => (
                                    <li key={problem}>{problem}</li>
                                ))}
                            </ul>
                        </Banner>
                    )}

                    {waiting ? (
                        <Card className="animate-rise">
                            <h2 className="text-lg font-medium">Your decision</h2>
                            <p className="mt-1 text-sm text-ink-soft">
                                Approving accepts the pack for the launcher. Sending it back needs a note.
                            </p>
                            <label className="mt-4 block">
                                <span className="mb-1.5 block text-xs font-medium text-ink-soft">
                                    Note for the creator
                                </span>
                                <textarea
                                    className="field min-h-24 resize-y"
                                    maxLength={250}
                                    placeholder="What should change?"
                                    value={form.data.note}
                                    onChange={(event) => form.setData('note', event.target.value)}
                                />
                                {form.errors.note && (
                                    <span className="mt-1.5 block animate-fade text-xs text-bad">
                                        {form.errors.note}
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
                                    Send back
                                </Button>
                                <Button
                                    variant="accent"
                                    icon="check"
                                    disabled={form.processing}
                                    onClick={() => decide('approve')}
                                >
                                    Approve
                                </Button>
                            </div>
                        </Card>
                    ) : (
                        <Banner
                            tone={pack.status === 'approved' ? 'good' : 'info'}
                            title={pack.status === 'approved' ? 'Approved' : 'Not waiting for review'}
                        >
                            {pack.review_note ?? 'There is nothing to decide on this pack right now.'}
                        </Banner>
                    )}
                </aside>
            </div>
        </Layout>
    );
}

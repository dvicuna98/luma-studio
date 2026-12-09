import { Link, router, useForm } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import Icon from '@/components/Icon';
import Layout from '@/components/Layout';
import SlotCard from '@/components/SlotCard';
import SpriteThumb from '@/components/SpriteThumb';
import { Banner, Button, Card, EmptyState, Field, Modal, PageHeader, Segmented, StatusBadge } from '@/components/ui';
import { categories, categoryLabel, groupOf, slotOf, slots } from '@/lib/catalog';
import { plural } from '@/lib/format';
import type { PackAbilities, PackSummary, Sprite } from '@/types';

interface Props {
    pack: PackSummary;
    sprites: Sprite[];
    /** What keeps the pack from being exported or sent, in words. */
    problems: string[];
    can: PackAbilities;
}

type Tab = 'pack' | 'launcher' | 'new';

const GRID = 'stagger grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5';

function DetailsDialog({ pack, onClose }: { pack: PackSummary; onClose: () => void }) {
    const form = useForm({ name: pack.name, description: pack.description ?? '' });

    return (
        <Modal title="Pack details" onClose={onClose}>
            <form
                className="space-y-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.put(`/packs/${pack.id}`, { onSuccess: onClose });
                }}
            >
                <Field
                    label="Name"
                    autoFocus
                    maxLength={32}
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    error={form.errors.name}
                />
                <Field
                    label="What is it about? (optional)"
                    maxLength={200}
                    value={form.data.description}
                    onChange={(event) => form.setData('description', event.target.value)}
                    error={form.errors.description}
                />
                <div className="flex justify-end gap-3 pt-2">
                    <Button onClick={onClose}>Cancel</Button>
                    <Button type="submit" variant="accent" disabled={form.processing}>
                        Save
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

function NewItemForm({ pack }: { pack: PackSummary }) {
    const form = useForm({ name: '', category: categories[0].key, width: 16, height: 16 });

    return (
        <Card className="max-w-2xl animate-rise">
            <h3 className="text-lg font-medium">An item of your own</h3>
            <p className="mt-1 text-sm text-ink-soft">
                Something the launcher does not have yet. You choose its size, from 4 to 128 pixels on each side.
            </p>

            <form
                className="mt-6 grid gap-4 sm:grid-cols-2"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post(`/packs/${pack.id}/sprites`);
                }}
            >
                <Field
                    label="Name"
                    className="sm:col-span-2"
                    maxLength={32}
                    placeholder="lantern"
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    error={form.errors.name}
                    hint="Letters, numbers, spaces, hyphens and underscores."
                />
                <div className="sm:col-span-2">
                    <span className="mb-1.5 block text-xs font-medium text-ink-soft">Category</span>
                    <Segmented
                        label="Category"
                        size="sm"
                        value={form.data.category}
                        onChange={(category) => form.setData('category', category)}
                        options={categories.map(({ key, label }) => ({ value: key, label }))}
                    />
                    {form.errors.category && (
                        <span className="mt-1.5 block text-xs text-bad">{form.errors.category}</span>
                    )}
                </div>
                <Field
                    label="Width (px)"
                    type="number"
                    min={4}
                    max={128}
                    value={form.data.width}
                    onChange={(event) => form.setData('width', Number(event.target.value))}
                    error={form.errors.width}
                />
                <Field
                    label="Height (px)"
                    type="number"
                    min={4}
                    max={128}
                    value={form.data.height}
                    onChange={(event) => form.setData('height', Number(event.target.value))}
                    error={form.errors.height}
                />
                <div className="sm:col-span-2">
                    <Button type="submit" variant="accent" icon="plus" disabled={form.processing}>
                        Add and draw
                    </Button>
                </div>
            </form>
        </Card>
    );
}

function SpriteCard({ pack, sprite, editable }: { pack: PackSummary; sprite: Sprite; editable: boolean }) {
    const slot = slotOf(sprite.slot);
    const href = `/packs/${pack.id}/sprites/${sprite.id}`;

    return (
        <div className="group soft lift flex flex-col p-2.5">
            <Link href={href}>
                <span className="groove flex h-28 items-center justify-center rounded-[14px]">
                    <span className="transition-transform duration-300 ease-[var(--ease-emphasized)] group-hover:scale-110">
                        <SpriteThumb art={sprite} box={80} />
                    </span>
                </span>
                <span className="mt-3 block truncate px-1 text-sm font-medium">{slot?.label ?? sprite.name}</span>
                <span className="block truncate px-1 font-mono text-[11px] text-ink-soft">
                    {sprite.width}×{sprite.height}px · {slot ? 'redesign' : `new · ${categoryLabel(sprite.category)}`}
                </span>
            </Link>
            {editable && (
                <div className="mt-2 flex items-center justify-between px-1 pb-1 text-xs">
                    <Link href={href} className="font-medium text-accent hover:underline">
                        Edit
                    </Link>
                    <button
                        type="button"
                        className="text-ink-soft transition-colors hover:text-bad"
                        onClick={() => {
                            if (window.confirm(`Remove "${sprite.name}" from this pack?`))
                                router.delete(href, { preserveScroll: true });
                        }}
                    >
                        Remove
                    </button>
                </div>
            )}
        </div>
    );
}

export default function Show({ pack, sprites, problems, can }: Props) {
    const [tab, setTab] = useState<Tab>(sprites.length === 0 && can.update ? 'launcher' : 'pack');
    const [category, setCategory] = useState('all');
    const [query, setQuery] = useState('');
    const [dialog, setDialog] = useState<'details' | 'delete' | null>(null);
    const [adding, setAdding] = useState<string | null>(null);
    const taken = useMemo(() => new Map(sprites.map((sprite) => [sprite.slot ?? '', sprite])), [sprites]);
    const shownSlots = useMemo(
        () =>
            slots.filter(
                (slot) =>
                    (category === 'all' || slot.category === category) &&
                    slot.label.toLowerCase().includes(query.trim().toLowerCase()),
            ),
        [category, query],
    );
    const ready = problems.length === 0;

    const redesign = (slot: string) => {
        setAdding(slot);
        router.post(`/packs/${pack.id}/sprites`, { slot }, { onFinish: () => setAdding(null) });
    };

    return (
        <Layout title={pack.name}>
            <PageHeader
                eyebrow={
                    <Link href="/packs" className="inline-flex items-center gap-1 hover:underline">
                        <Icon name="back" size={12} /> Packs
                    </Link>
                }
                title={
                    <span className="flex flex-wrap items-center gap-3">
                        {pack.name}
                        <StatusBadge status={pack.status} />
                    </span>
                }
                subtitle={pack.description ?? plural(sprites.length, 'sprite')}
                actions={
                    <>
                        {can.update && (
                            <Button icon="edit" onClick={() => setDialog('details')}>
                                Details
                            </Button>
                        )}
                        {can.export && (
                            <a
                                href={ready ? `/packs/${pack.id}/export` : undefined}
                                aria-disabled={!ready}
                                className={`control h-10 px-4 text-sm ${ready ? '' : 'pointer-events-none opacity-45'}`}
                            >
                                <Icon name="download" size={17} />
                                Export
                            </a>
                        )}
                        {can.withdraw && (
                            <Button icon="undo" onClick={() => router.delete(`/packs/${pack.id}/submission`)}>
                                Take back
                            </Button>
                        )}
                        {can.submit && (
                            <Button
                                variant="accent"
                                icon="send"
                                disabled={!ready}
                                onClick={() => router.post(`/packs/${pack.id}/submission`)}
                            >
                                Send for review
                            </Button>
                        )}
                        {can.delete && (
                            <Button
                                variant="danger"
                                icon="trash"
                                aria-label="Delete pack"
                                title="Delete pack"
                                onClick={() => setDialog('delete')}
                            />
                        )}
                    </>
                }
            />

            <div className="mb-8 space-y-4" data-tour="pack-checks">
                {pack.status === 'submitted' && (
                    <Banner tone="info" title="Waiting for review">
                        This pack cannot change until the owner reviews it or you take it back.
                    </Banner>
                )}
                {pack.status === 'approved' && (
                    <Banner tone="good" title="Approved">
                        The owner approved this pack for the launcher.
                    </Banner>
                )}
                {pack.status === 'rejected' && pack.review_note && (
                    <Banner tone="warn" title="The owner asked for changes">
                        {pack.review_note}
                    </Banner>
                )}
                {can.update && !ready && (
                    <Banner tone="warn" title="Before this pack can be exported or sent">
                        <ul className="mt-1 list-disc space-y-0.5 pl-4">
                            {problems.map((problem) => (
                                <li key={problem}>{problem}</li>
                            ))}
                        </ul>
                    </Banner>
                )}
                {can.update && ready && (
                    <Banner tone="good" title="Ready">
                        Every sprite is drawn at its size and no set is missing a piece.
                    </Banner>
                )}
            </div>

            {can.update && (
                <div className="mb-6">
                    <div className="inline-block max-w-full" data-tour="pack-sections">
                        <Segmented<Tab>
                            label="Section"
                            value={tab}
                            onChange={setTab}
                            options={[
                                { value: 'pack', label: 'In this pack', count: sprites.length },
                                { value: 'launcher', label: 'Launcher sprites', count: slots.length },
                                { value: 'new', label: 'New item' },
                            ]}
                        />
                    </div>
                </div>
            )}

            {tab === 'pack' &&
                (sprites.length === 0 ? (
                    <EmptyState icon="sparkle" title="Nothing in this pack yet">
                        {can.update
                            ? 'Pick a launcher sprite to redesign, or add an item of your own.'
                            : 'This pack has no sprites.'}
                    </EmptyState>
                ) : (
                    <div className={GRID}>
                        {sprites.map((sprite) => (
                            <SpriteCard key={sprite.id} pack={pack} sprite={sprite} editable={can.update} />
                        ))}
                    </div>
                ))}

            {tab === 'launcher' && (
                <div className="animate-fade">
                    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                        <Segmented
                            label="Category"
                            size="sm"
                            value={category}
                            onChange={setCategory}
                            options={[
                                { value: 'all', label: 'All' },
                                ...categories.map(({ key, label }) => ({ value: key, label })),
                            ]}
                        />
                        <Field
                            className="w-full sm:w-56"
                            type="search"
                            placeholder="Search sprites"
                            aria-label="Search sprites"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </div>
                    <div key={category} className={GRID}>
                        {shownSlots.map((slot) => {
                            const sprite = taken.get(slot.key);
                            const companions = groupOf(slot).length;

                            return (
                                <SlotCard key={slot.key} slot={slot}>
                                    <div className="flex items-center justify-between text-xs">
                                        {sprite ? (
                                            <Link
                                                href={`/packs/${pack.id}/sprites/${sprite.id}`}
                                                className="inline-flex items-center gap-1 font-medium text-good hover:underline"
                                            >
                                                <Icon name="check" size={13} /> In the pack
                                            </Link>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={adding !== null}
                                                className="font-medium text-accent hover:underline disabled:opacity-50"
                                                onClick={() => redesign(slot.key)}
                                            >
                                                {adding === slot.key ? 'Adding…' : 'Redesign'}
                                            </button>
                                        )}
                                        {companions > 1 && (
                                            <span
                                                className="text-ink-soft"
                                                title="Sprites of a set must be redesigned together"
                                            >
                                                set of {companions}
                                            </span>
                                        )}
                                    </div>
                                </SlotCard>
                            );
                        })}
                    </div>
                    {shownSlots.length === 0 && (
                        <EmptyState icon="search" title="No sprite matches">
                            Try another category or search.
                        </EmptyState>
                    )}
                </div>
            )}

            {tab === 'new' && <NewItemForm pack={pack} />}

            {dialog === 'details' && <DetailsDialog pack={pack} onClose={() => setDialog(null)} />}
            {dialog === 'delete' && (
                <Modal title="Delete this pack?" onClose={() => setDialog(null)}>
                    <p className="text-sm text-ink-soft">
                        "{pack.name}" and its {plural(sprites.length, 'sprite')} will be gone for good. This cannot be
                        undone.
                    </p>
                    <div className="mt-6 flex justify-end gap-3">
                        <Button onClick={() => setDialog(null)}>Keep it</Button>
                        <Button variant="danger" icon="trash" onClick={() => router.delete(`/packs/${pack.id}`)}>
                            Delete pack
                        </Button>
                    </div>
                </Modal>
            )}
        </Layout>
    );
}

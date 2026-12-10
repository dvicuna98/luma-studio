import { router } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import Layout from '@/components/Layout';
import SlotCard from '@/components/SlotCard';
import SpriteThumb from '@/components/SpriteThumb';
import { Button, ButtonLink, Chip, EmptyState, Field, Modal, PageHeader, Segmented } from '@/components/ui';
import { artworkOf, categories, categoryLabel, filmOf, groupOf, slots, type Slot } from '@/lib/catalog';
import { coloursIn } from '@/lib/film';

interface Props {
    /** The packs a redesign can be started in. */
    packs: { id: number; name: string }[];
}

type Order = 'name' | 'size';

function SlotDialog({ slot, packs, onClose }: { slot: Slot; packs: Props['packs']; onClose: () => void }) {
    const art = useMemo(() => filmOf(slot), [slot]);
    const colours = useMemo(() => coloursIn(art), [art]);
    const companions = groupOf(slot).filter((other) => other.key !== slot.key);
    const [pack, setPack] = useState(packs[0]?.id ?? 0);
    const [busy, setBusy] = useState(false);

    return (
        <Modal title={slot.label} onClose={onClose} width="max-w-2xl">
            <div className="grid gap-6 sm:grid-cols-[auto_1fr]">
                <div className="checkerboard flex size-56 items-center justify-center rounded-[18px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]">
                    <SpriteThumb art={art} box={200} />
                </div>

                <div className="min-w-0 space-y-4">
                    <div className="flex flex-wrap gap-2">
                        <Chip>
                            {slot.width}×{slot.height}px
                        </Chip>
                        {slot.frames > 1 && <Chip>{slot.frames} frames</Chip>}
                        <Chip>{categoryLabel(slot.category)}</Chip>
                        <Chip>{colours.length} colours</Chip>
                        <Chip>{slot.key}</Chip>
                    </div>

                    <div>
                        <div className="mb-1.5 text-xs font-medium text-ink-soft">Colours it uses</div>
                        <div className="flex flex-wrap gap-1">
                            {colours.map(({ colour, count }) => (
                                <span
                                    key={colour}
                                    title={`${colour} · ${count} pixels`}
                                    className="size-5 rounded-[5px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)]"
                                    style={{ background: colour }}
                                />
                            ))}
                        </div>
                    </div>

                    {slot.frames > 1 && (
                        <p className="text-xs text-ink-soft">
                            It moves: the launcher shows it in {slot.frames} frames, and a redesign draws each of them.
                        </p>
                    )}

                    {companions.length > 0 && (
                        <div>
                            <div className="mb-1.5 text-xs font-medium text-ink-soft">Redesigned together with</div>
                            <div className="flex flex-wrap gap-2">
                                {companions.map((other) => (
                                    <span
                                        key={other.key}
                                        className="groove flex items-center gap-2 rounded-[10px] py-1 pr-2.5 pl-1 text-xs"
                                    >
                                        <SpriteThumb art={artworkOf(other)} box={28} />
                                        {other.label}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="border-t border-ink/10 pt-4">
                        {packs.length === 0 ? (
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm text-ink-soft">Create a pack to redesign this sprite.</p>
                                <ButtonLink href="/packs" variant="accent" icon="packs">
                                    Go to packs
                                </ButtonLink>
                            </div>
                        ) : (
                            <div className="flex flex-wrap items-end gap-3">
                                <label className="min-w-0 flex-1">
                                    <span className="mb-1.5 block text-xs font-medium text-ink-soft">
                                        Redesign it in
                                    </span>
                                    <select
                                        className="field"
                                        value={pack}
                                        onChange={(event) => setPack(Number(event.target.value))}
                                    >
                                        {packs.map((option) => (
                                            <option key={option.id} value={option.id}>
                                                {option.name}
                                            </option>
                                        ))}
                                    </select>
                                </label>
                                <Button
                                    variant="accent"
                                    icon="edit"
                                    disabled={busy}
                                    onClick={() => {
                                        setBusy(true);
                                        router.post(
                                            `/packs/${pack}/sprites`,
                                            { slot: slot.key },
                                            { onFinish: () => setBusy(false) },
                                        );
                                    }}
                                >
                                    Redesign
                                </Button>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </Modal>
    );
}

export default function Catalog({ packs }: Props) {
    const [category, setCategory] = useState('all');
    const [query, setQuery] = useState('');
    const [order, setOrder] = useState<Order>('name');
    const [open, setOpen] = useState<Slot | null>(null);
    const shown = useMemo(() => {
        const matching = slots.filter(
            (slot) =>
                (category === 'all' || slot.category === category) &&
                slot.label.toLowerCase().includes(query.trim().toLowerCase()),
        );

        return order === 'size' ? [...matching].sort((a, b) => b.width * b.height - a.width * a.height) : matching;
    }, [category, query, order]);

    return (
        <Layout title="Catalog">
            <PageHeader
                eyebrow={`${slots.length} sprites`}
                title="The launcher's catalog"
                subtitle="Every sprite LUMA ships with. A redesign keeps the size shown under each one, so it drops straight into the launcher."
            />

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <Segmented
                    label="Category"
                    value={category}
                    onChange={setCategory}
                    options={[
                        { value: 'all', label: 'All', count: slots.length },
                        ...categories.map(({ key, label }) => ({
                            value: key,
                            label,
                            count: slots.filter((slot) => slot.category === key).length,
                        })),
                    ]}
                />
                <div className="flex w-full items-center gap-3 sm:w-auto">
                    <Segmented<Order>
                        label="Order"
                        size="sm"
                        value={order}
                        onChange={setOrder}
                        options={[
                            { value: 'name', label: 'By name' },
                            { value: 'size', label: 'By size' },
                        ]}
                    />
                    <Field
                        className="min-w-0 flex-1 sm:w-56"
                        type="search"
                        placeholder="Search sprites"
                        aria-label="Search sprites"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </div>
            </div>

            {shown.length === 0 ? (
                <EmptyState icon="search" title="No sprite matches">
                    Try another category or search.
                </EmptyState>
            ) : (
                <div
                    key={`${category}-${order}`}
                    className="stagger grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6"
                >
                    {shown.map((slot) => (
                        <SlotCard key={slot.key} slot={slot} onClick={() => setOpen(slot)} />
                    ))}
                </div>
            )}

            {open && <SlotDialog slot={open} packs={packs} onClose={() => setOpen(null)} />}
        </Layout>
    );
}

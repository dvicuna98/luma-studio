import { router } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import Layout from '@/components/Layout';
import SlotCard from '@/components/SlotCard';
import SpriteThumb from '@/components/SpriteThumb';
import { useLanguage } from '@/hooks/useLanguage';
import { Button, ButtonLink, Chip, EmptyState, Field, Modal, PageHeader, Segmented } from '@/components/ui';
import { artworkOf, categories, categoryLabel, filmOf, groupOf, slots, type Slot } from '@/lib/catalog';
import { coloursIn } from '@/lib/film';

interface Props {
    /** The packs a redesign can be started in. */
    packs: { id: number; name: string }[];
}

type Order = 'name' | 'size';

function SlotDialog({ slot, packs, onClose }: { slot: Slot; packs: Props['packs']; onClose: () => void }) {
    const { t, tn } = useLanguage();
    const art = useMemo(() => filmOf(slot), [slot]);
    const colours = useMemo(() => coloursIn(art), [art]);
    const companions = groupOf(slot).filter((other) => other.key !== slot.key);
    const [pack, setPack] = useState(packs[0]?.id ?? 0);
    const [busy, setBusy] = useState(false);

    return (
        <Modal title={t(slot.label)} onClose={onClose} width="max-w-2xl">
            <div className="grid gap-6 sm:grid-cols-[auto_1fr]">
                <div className="checkerboard flex size-56 items-center justify-center rounded-[18px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.12)]">
                    <SpriteThumb art={art} box={200} />
                </div>

                <div className="min-w-0 space-y-4">
                    <div className="flex flex-wrap gap-2">
                        <Chip>
                            {slot.width}×{slot.height}px
                        </Chip>
                        {slot.frames > 1 && <Chip>{tn(slot.frames, '{count} frame', '{count} frames')}</Chip>}
                        <Chip>{t(categoryLabel(slot.category))}</Chip>
                        <Chip>{tn(colours.length, '{count} colour', '{count} colours')}</Chip>
                        <Chip>{slot.key}</Chip>
                    </div>

                    <div>
                        <div className="mb-1.5 text-xs font-medium text-ink-soft">{t('Colours it uses')}</div>
                        <div className="flex flex-wrap gap-1">
                            {colours.map(({ colour, count }) => (
                                <span
                                    key={colour}
                                    title={`${colour} · ${tn(count, '{count} pixel', '{count} pixels')}`}
                                    className="size-5 rounded-[5px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)]"
                                    style={{ background: colour }}
                                />
                            ))}
                        </div>
                    </div>

                    {slot.frames > 1 && (
                        <p className="text-xs text-ink-soft">
                            {t(
                                'It moves: the launcher shows it in {count} frames, and a redesign draws each of them.',
                                { count: slot.frames },
                            )}
                        </p>
                    )}

                    {companions.length > 0 && (
                        <div>
                            <div className="mb-1.5 text-xs font-medium text-ink-soft">
                                {t('Redesigned together with')}
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {companions.map((other) => (
                                    <span
                                        key={other.key}
                                        className="groove flex items-center gap-2 rounded-[10px] py-1 pr-2.5 pl-1 text-xs"
                                    >
                                        <SpriteThumb art={artworkOf(other)} box={28} />
                                        {t(other.label)}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="border-t border-ink/10 pt-4">
                        {packs.length === 0 ? (
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm text-ink-soft">{t('Create a pack to redesign this sprite.')}</p>
                                <ButtonLink href="/packs" variant="accent" icon="packs">
                                    {t('Go to packs')}
                                </ButtonLink>
                            </div>
                        ) : (
                            <div className="flex flex-wrap items-end gap-3">
                                <label className="min-w-0 flex-1">
                                    <span className="mb-1.5 block text-xs font-medium text-ink-soft">
                                        {t('Redesign it in')}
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
                                    {t('Redesign')}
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
    const { t, tn } = useLanguage();
    const [category, setCategory] = useState('all');
    const [query, setQuery] = useState('');
    const [order, setOrder] = useState<Order>('name');
    const [open, setOpen] = useState<Slot | null>(null);
    const shown = useMemo(() => {
        const wanted = query.trim().toLowerCase();
        const matching = slots.filter(
            (slot) =>
                (category === 'all' || slot.category === category) &&
                (t(slot.label).toLowerCase().includes(wanted) || slot.label.toLowerCase().includes(wanted)),
        );

        return order === 'size' ? [...matching].sort((a, b) => b.width * b.height - a.width * a.height) : matching;
    }, [category, query, order, t]);

    return (
        <Layout title={t('Catalog')}>
            <PageHeader
                eyebrow={tn(slots.length, '{count} sprite', '{count} sprites')}
                title={t("The launcher's catalog")}
                subtitle={t(
                    'Every sprite LUMA ships with. A redesign keeps the size shown under each one, so it drops straight into the launcher.',
                )}
            />

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                <Segmented
                    label={t('Category')}
                    value={category}
                    onChange={setCategory}
                    options={[
                        { value: 'all', label: t('All'), count: slots.length },
                        ...categories.map(({ key, label }) => ({
                            value: key,
                            label: t(label),
                            count: slots.filter((slot) => slot.category === key).length,
                        })),
                    ]}
                />
                <div className="flex w-full items-center gap-3 sm:w-auto">
                    <Segmented<Order>
                        label={t('Order')}
                        size="sm"
                        value={order}
                        onChange={setOrder}
                        options={[
                            { value: 'name', label: t('By name') },
                            { value: 'size', label: t('By size') },
                        ]}
                    />
                    <Field
                        className="min-w-0 flex-1 sm:w-56"
                        type="search"
                        placeholder={t('Search sprites')}
                        aria-label={t('Search sprites')}
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                    />
                </div>
            </div>

            {shown.length === 0 ? (
                <EmptyState icon="search" title={t('No sprite matches')}>
                    {t('Try another category or search.')}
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

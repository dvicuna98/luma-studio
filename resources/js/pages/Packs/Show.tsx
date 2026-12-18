import { Link, router, useForm } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import Icon from '@/components/Icon';
import Layout from '@/components/Layout';
import Landscapes from '@/components/pack/Landscapes';
import Looks from '@/components/pack/Looks';
import Playground from '@/components/pack/Playground';
import Publish from '@/components/pack/Publish';
import Scenes from '@/components/pack/Scenes';
import ThemeSection from '@/components/pack/Theme';
import Things from '@/components/pack/Things';
import SlotCard from '@/components/SlotCard';
import SpriteThumb from '@/components/SpriteThumb';
import { Banner, Button, EmptyState, Field, Modal, PageHeader, Segmented, StatusBadge } from '@/components/ui';
import { useAccounts } from '@/hooks/useAccounts';
import { useLanguage, type Translator } from '@/hooks/useLanguage';
import { useTours } from '@/hooks/useTours';
import { categories, categoryLabel, groupOf, slotOf, slots } from '@/lib/catalog';
import type { PackSection } from '@/lib/tours';
import type { PackAbilities, PackContent, PackSummary, Sprite } from '@/types';

interface Props {
    pack: PackSummary;
    sprites: Sprite[];
    /** What keeps the pack from being exported or sent, in words. */
    problems: string[];
    can: PackAbilities;
    content: PackContent;
    /** Whether the creator accepted the contributor terms in force. */
    terms_accepted: boolean;
}

const GRID = 'stagger grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5';

function DetailsDialog({ pack, onClose }: { pack: PackSummary; onClose: () => void }) {
    const { t } = useLanguage();
    const form = useForm({ name: pack.name, description: pack.description ?? '' });

    return (
        <Modal title={t('Pack details')} onClose={onClose}>
            <form
                className="space-y-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.put(`/packs/${pack.id}`, { onSuccess: onClose });
                }}
            >
                <Field
                    label={t('Name')}
                    autoFocus
                    maxLength={32}
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    error={form.errors.name}
                />
                <Field
                    label={t('What is it about? (optional)')}
                    maxLength={200}
                    value={form.data.description}
                    onChange={(event) => form.setData('description', event.target.value)}
                    error={form.errors.description}
                />
                <div className="flex justify-end gap-3 pt-2">
                    <Button onClick={onClose}>{t('Cancel')}</Button>
                    <Button type="submit" variant="accent" disabled={form.processing}>
                        {t('Save')}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

/** What a drawing of the pack is: a redesign, for which look, or a drawing of one of its things or scenes. */
function kindOf(sprite: Sprite, t: Translator['t']): string {
    const slot = sprite.slot ?? '';
    if (slot.startsWith('item:')) return t('thing · {name}', { name: slot.split(':')[1] });
    if (slot.startsWith('scene:')) return t('scene · {name}', { name: slot.split(':')[1] });
    if (!sprite.slot) return t('own · {category}', { category: t(categoryLabel(sprite.category)) });
    return sprite.look ? t('redesign · {look}', { look: sprite.look }) : t('redesign');
}

function SpriteCard({ pack, sprite, editable }: { pack: PackSummary; sprite: Sprite; editable: boolean }) {
    const { t } = useLanguage();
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
                <span className="mt-3 block truncate px-1 text-sm font-medium">
                    {slot ? t(slot.label) : sprite.name}
                </span>
                <span className="block truncate px-1 font-mono text-[11px] text-ink-soft">
                    {sprite.width}×{sprite.height}px · {kindOf(sprite, t)}
                </span>
            </Link>
            {editable && (
                <div className="mt-2 flex items-center justify-between px-1 pb-1 text-xs">
                    <Link href={href} className="font-medium text-accent hover:underline">
                        {t('Edit')}
                    </Link>
                    <button
                        type="button"
                        className="text-ink-soft transition-colors hover:text-bad"
                        onClick={() => {
                            if (window.confirm(t('Remove "{name}" from this pack?', { name: sprite.name })))
                                router.delete(href, { preserveScroll: true });
                        }}
                    >
                        {t('Remove')}
                    </button>
                </div>
            )}
        </div>
    );
}

export default function Show({ pack, sprites, problems, can, content, terms_accepted }: Props) {
    const { t, tn, tm } = useLanguage();
    const accounts = useAccounts();
    const [tab, setTab] = useState<PackSection>(sprites.length === 0 && can.update ? 'launcher' : 'pack');
    const [category, setCategory] = useState('all');
    const [query, setQuery] = useState('');
    const [dialog, setDialog] = useState<'details' | 'delete' | null>(null);
    const [adding, setAdding] = useState<string | null>(null);
    const taken = useMemo(
        () => new Map(sprites.filter((sprite) => sprite.look === null).map((sprite) => [sprite.slot ?? '', sprite])),
        [sprites],
    );
    const shownSlots = useMemo(() => {
        const wanted = query.trim().toLowerCase();

        return slots.filter(
            (slot) =>
                (category === 'all' || slot.category === category) &&
                (slot.label.toLowerCase().includes(wanted) || t(slot.label).toLowerCase().includes(wanted)),
        );
    }, [category, query, t]);
    const ready = problems.length === 0;

    // A step of a running tour may show a section of its own.
    const { active } = useTours();
    const toured = can.update ? active?.tour.steps[active.index].section : undefined;
    useEffect(() => {
        if (toured) setTab(toured);
    }, [toured]);

    const redesign = (slot: string) => {
        setAdding(slot);
        router.post(`/packs/${pack.id}/sprites`, { slot }, { onFinish: () => setAdding(null) });
    };

    return (
        <Layout title={pack.name}>
            <PageHeader
                eyebrow={
                    <Link href="/packs" className="inline-flex items-center gap-1 hover:underline">
                        <Icon name="back" size={12} /> {t('Packs')}
                    </Link>
                }
                title={
                    <span className="flex flex-wrap items-center gap-3">
                        {pack.name}
                        <StatusBadge status={pack.status} />
                    </span>
                }
                subtitle={pack.description ?? tn(sprites.length, '{count} sprite', '{count} sprites')}
                actions={
                    <>
                        {can.update && (
                            <Button icon="edit" onClick={() => setDialog('details')}>
                                {t('Details')}
                            </Button>
                        )}
                        {can.export && (
                            <a
                                href={ready ? `/packs/${pack.id}/export` : undefined}
                                aria-disabled={!ready}
                                className={`control h-10 px-4 text-sm ${ready ? '' : 'pointer-events-none opacity-45'}`}
                            >
                                <Icon name="download" size={17} />
                                {t('Export')}
                            </a>
                        )}
                        {can.luma_file && (
                            <a
                                href={ready ? `/packs/${pack.id}/luma` : undefined}
                                aria-disabled={!ready}
                                title={t('One file to bring into LUMA from its settings, with no app and no store.')}
                                className={`control h-10 px-4 text-sm ${ready ? '' : 'pointer-events-none opacity-45'}`}
                                data-tour="pack-luma-file"
                            >
                                <Icon name="download" size={17} />
                                {t('Download .luma')}
                            </a>
                        )}
                        {can.withdraw && (
                            <Button icon="undo" onClick={() => router.delete(`/packs/${pack.id}/submission`)}>
                                {t('Take back')}
                            </Button>
                        )}
                        {can.submit && (
                            <Button
                                variant="accent"
                                icon="send"
                                disabled={!ready}
                                onClick={() => router.post(`/packs/${pack.id}/submission`)}
                            >
                                {t('Send for review')}
                            </Button>
                        )}
                        {can.delete && (
                            <Button
                                variant="danger"
                                icon="trash"
                                aria-label={t('Delete pack')}
                                title={t('Delete pack')}
                                onClick={() => setDialog('delete')}
                            />
                        )}
                    </>
                }
            />

            <div className="mb-8 space-y-4" data-tour="pack-checks">
                {pack.status === 'submitted' && (
                    <Banner tone="info" title={t('Waiting for review')}>
                        {t('This pack cannot change until the owner reviews it or you take it back.')}
                    </Banner>
                )}
                {pack.status === 'approved' && (
                    <Banner tone="good" title={t('Approved')}>
                        {t('The owner approved this pack for the launcher.')}
                    </Banner>
                )}
                {pack.status === 'published' && (
                    <Banner tone="good" title={t('Published')}>
                        {t('Players can install this pack.')}
                    </Banner>
                )}
                {pack.status === 'rejected' && pack.review_note && (
                    <Banner tone="warn" title={t('The owner asked for changes')}>
                        {pack.review_note}
                    </Banner>
                )}
                {can.update && !ready && (
                    <Banner
                        tone="warn"
                        title={
                            accounts
                                ? t('Before this pack can be exported or sent')
                                : t('Before this pack can leave the studio')
                        }
                    >
                        <ul className="mt-1 list-disc space-y-0.5 pl-4">
                            {problems.map((problem) => (
                                <li key={problem}>{tm(problem)}</li>
                            ))}
                        </ul>
                    </Banner>
                )}
                {can.update && ready && (
                    <Banner tone="good" title={t('Ready')}>
                        {t(
                            'Everything is drawn at its size, no set is missing a piece and the colours fit the launcher.',
                        )}
                    </Banner>
                )}
            </div>

            {can.update && (
                <div className="mb-6">
                    <div className="inline-block max-w-full" data-tour="pack-sections">
                        <Segmented<PackSection>
                            label={t('Section')}
                            value={tab}
                            onChange={setTab}
                            options={[
                                { value: 'pack', label: t('In this pack'), count: sprites.length },
                                { value: 'launcher', label: t('Launcher sprites'), count: slots.length },
                                { value: 'looks', label: t('Looks'), count: content.looks.length },
                                { value: 'things', label: t('Things'), count: content.items.length },
                                { value: 'scenes', label: t('Scenes'), count: content.scenes.length },
                                { value: 'landscapes', label: t('Landscapes'), count: content.landscapes.length },
                                { value: 'theme', label: t('Theme') },
                                { value: 'try', label: t('Try it') },
                                // An open studio publishes nothing: what is left of the section is who made what.
                                { value: 'publish', label: accounts ? t('Publish') : t('Credits') },
                            ]}
                        />
                    </div>
                </div>
            )}

            {tab === 'pack' &&
                (sprites.length === 0 ? (
                    <EmptyState icon="sparkle" title={t('Nothing in this pack yet')}>
                        {can.update
                            ? t('Pick a launcher sprite to redesign, or add an item of your own.')
                            : t('This pack has no sprites.')}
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
                            label={t('Category')}
                            size="sm"
                            value={category}
                            onChange={setCategory}
                            options={[
                                { value: 'all', label: t('All') },
                                ...categories.map(({ key, label }) => ({ value: key, label: t(label) })),
                            ]}
                        />
                        <Field
                            className="w-full sm:w-56"
                            type="search"
                            placeholder={t('Search sprites')}
                            aria-label={t('Search sprites')}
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
                                                <Icon name="check" size={13} /> {t('In the pack')}
                                            </Link>
                                        ) : (
                                            <button
                                                type="button"
                                                disabled={adding !== null}
                                                className="font-medium text-accent hover:underline disabled:opacity-50"
                                                onClick={() => redesign(slot.key)}
                                            >
                                                {adding === slot.key ? t('Adding…') : t('Redesign')}
                                            </button>
                                        )}
                                        {companions > 1 && (
                                            <span
                                                className="text-ink-soft"
                                                title={t('Sprites of a set must be redesigned together')}
                                            >
                                                {t('set of {count}', { count: companions })}
                                            </span>
                                        )}
                                    </div>
                                </SlotCard>
                            );
                        })}
                    </div>
                    {shownSlots.length === 0 && (
                        <EmptyState icon="search" title={t('No sprite matches')}>
                            {t('Try another category or search.')}
                        </EmptyState>
                    )}
                </div>
            )}

            {tab === 'looks' && <Looks pack={pack} content={content} sprites={sprites} editable={can.update} />}
            {tab === 'things' && <Things pack={pack} content={content} sprites={sprites} editable={can.update} />}
            {tab === 'scenes' && <Scenes pack={pack} content={content} sprites={sprites} editable={can.update} />}
            {tab === 'landscapes' && <Landscapes pack={pack} content={content} editable={can.update} />}
            {tab === 'theme' && <ThemeSection pack={pack} content={content} editable={can.update} />}
            {tab === 'try' && <Playground pack={pack} />}
            {tab === 'publish' && <Publish pack={pack} content={content} can={can} termsAccepted={terms_accepted} />}

            {dialog === 'details' && <DetailsDialog pack={pack} onClose={() => setDialog(null)} />}
            {dialog === 'delete' && (
                <Modal title={t('Delete this pack?')} onClose={() => setDialog(null)}>
                    <p className="text-sm text-ink-soft">
                        {tn(
                            sprites.length,
                            '"{name}" and its {count} sprite will be gone for good. This cannot be undone.',
                            '"{name}" and its {count} sprites will be gone for good. This cannot be undone.',
                            { name: pack.name },
                        )}
                    </p>
                    <div className="mt-6 flex justify-end gap-3">
                        <Button onClick={() => setDialog(null)}>{t('Keep it')}</Button>
                        <Button variant="danger" icon="trash" onClick={() => router.delete(`/packs/${pack.id}`)}>
                            {t('Delete pack')}
                        </Button>
                    </div>
                </Modal>
            )}
        </Layout>
    );
}

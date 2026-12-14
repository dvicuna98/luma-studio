import { useMemo, useState } from 'react';
import Layout from '@/components/Layout';
import NewPackDialog from '@/components/NewPackDialog';
import PackCard from '@/components/PackCard';
import { Button, EmptyState, Field, PageHeader, Segmented } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';
import type { PackStatus, PackSummary } from '@/types';

type Filter = 'all' | PackStatus;

const FILTERS: { value: Filter; label: string }[] = [
    { value: 'all', label: msg('All') },
    { value: 'draft', label: msg('Drafts') },
    { value: 'submitted', label: msg('In review') },
    { value: 'approved', label: msg('Approved') },
    { value: 'rejected', label: msg('Sent back') },
];

export default function Index({ packs, limit }: { packs: PackSummary[]; limit: number }) {
    const { t } = useLanguage();
    const [creating, setCreating] = useState(false);
    const [filter, setFilter] = useState<Filter>('all');
    const [query, setQuery] = useState('');
    const shown = useMemo(
        () =>
            packs.filter(
                (pack) =>
                    (filter === 'all' || pack.status === filter) &&
                    pack.name.toLowerCase().includes(query.trim().toLowerCase()),
            ),
        [packs, filter, query],
    );
    const full = packs.length >= limit;

    return (
        <Layout title={t('Packs')}>
            <PageHeader
                eyebrow={t('{count} of {limit}', { count: packs.length, limit })}
                title={t('Your packs')}
                subtitle={t(
                    'A pack is a set of sprites you redesigned or added. Finish it, then export it or send it for review.',
                )}
                actions={
                    <Button
                        variant="accent"
                        icon="plus"
                        disabled={full}
                        title={full ? t('Your account holds no more packs') : undefined}
                        onClick={() => setCreating(true)}
                    >
                        {t('New pack')}
                    </Button>
                }
            />

            {packs.length === 0 ? (
                <EmptyState
                    icon="packs"
                    title={t('No packs yet')}
                    action={
                        <Button variant="accent" icon="plus" onClick={() => setCreating(true)}>
                            {t('Create your first pack')}
                        </Button>
                    }
                >
                    {t('Give it a name, then pick the launcher sprites you want to redraw.')}
                </EmptyState>
            ) : (
                <>
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                        <Segmented
                            label={t('Status')}
                            value={filter}
                            onChange={setFilter}
                            options={FILTERS.map((option) => ({
                                value: option.value,
                                label: t(option.label),
                                count:
                                    option.value === 'all'
                                        ? packs.length
                                        : packs.filter((pack) => pack.status === option.value).length,
                            }))}
                        />
                        <Field
                            className="w-full sm:w-64"
                            type="search"
                            placeholder={t('Search packs')}
                            aria-label={t('Search packs')}
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </div>

                    {shown.length === 0 ? (
                        <EmptyState icon="search" title={t('Nothing matches')}>
                            {t('Try another status or a different search.')}
                        </EmptyState>
                    ) : (
                        <div key={filter} className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                            {shown.map((pack) => (
                                <PackCard key={pack.id} pack={pack} />
                            ))}
                        </div>
                    )}
                </>
            )}

            {creating && <NewPackDialog onClose={() => setCreating(false)} />}
        </Layout>
    );
}

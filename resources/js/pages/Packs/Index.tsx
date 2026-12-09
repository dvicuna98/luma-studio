import { useMemo, useState } from 'react';
import Layout from '@/components/Layout';
import NewPackDialog from '@/components/NewPackDialog';
import PackCard from '@/components/PackCard';
import { Button, EmptyState, Field, PageHeader, Segmented } from '@/components/ui';
import type { PackStatus, PackSummary } from '@/types';

type Filter = 'all' | PackStatus;

const FILTERS: { value: Filter; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'draft', label: 'Drafts' },
    { value: 'submitted', label: 'In review' },
    { value: 'approved', label: 'Approved' },
    { value: 'rejected', label: 'Sent back' },
];

export default function Index({ packs, limit }: { packs: PackSummary[]; limit: number }) {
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
        <Layout title="Packs">
            <PageHeader
                eyebrow={`${packs.length} of ${limit}`}
                title="Your packs"
                subtitle="A pack is a set of sprites you redesigned or added. Finish it, then export it or send it for review."
                actions={
                    <Button
                        variant="accent"
                        icon="plus"
                        disabled={full}
                        title={full ? 'Your account holds no more packs' : undefined}
                        onClick={() => setCreating(true)}
                    >
                        New pack
                    </Button>
                }
            />

            {packs.length === 0 ? (
                <EmptyState
                    icon="packs"
                    title="No packs yet"
                    action={
                        <Button variant="accent" icon="plus" onClick={() => setCreating(true)}>
                            Create your first pack
                        </Button>
                    }
                >
                    Give it a name, then pick the launcher sprites you want to redraw.
                </EmptyState>
            ) : (
                <>
                    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
                        <Segmented
                            label="Status"
                            value={filter}
                            onChange={setFilter}
                            options={FILTERS.map((option) => ({
                                ...option,
                                count:
                                    option.value === 'all'
                                        ? packs.length
                                        : packs.filter((pack) => pack.status === option.value).length,
                            }))}
                        />
                        <Field
                            className="w-full sm:w-64"
                            type="search"
                            placeholder="Search packs"
                            aria-label="Search packs"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                        />
                    </div>

                    {shown.length === 0 ? (
                        <EmptyState icon="search" title="Nothing matches">
                            Try another status or a different search.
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

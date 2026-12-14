import { useState } from 'react';
import Layout from '@/components/Layout';
import PackCard from '@/components/PackCard';
import { EmptyState, PageHeader, Segmented } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';
import type { PackSummary } from '@/types';

interface Props {
    waiting: PackSummary[];
    approved: PackSummary[];
    rejected: PackSummary[];
}

type Tab = keyof Props;

const EMPTY: Record<Tab, { title: string; text: string }> = {
    waiting: { title: msg('No pack is waiting'), text: msg('When a creator sends a pack, it shows up here.') },
    approved: { title: msg('Nothing approved yet'), text: msg('Packs you approve are kept here.') },
    rejected: {
        title: msg('Nothing was sent back'),
        text: msg('Packs you return with a note are kept here until they are sent again.'),
    },
};

export default function Index(props: Props) {
    const { t } = useLanguage();
    const [tab, setTab] = useState<Tab>('waiting');
    const packs = props[tab];

    return (
        <Layout title={t('Reviews')}>
            <PageHeader
                eyebrow={t('Owner')}
                title={t('Reviews')}
                subtitle={t('Packs creators sent you. Nothing reaches the launcher without your approval.')}
            />

            <div className="mb-6">
                <Segmented<Tab>
                    label={t('Status')}
                    value={tab}
                    onChange={setTab}
                    options={[
                        { value: 'waiting', label: t('Waiting for you'), count: props.waiting.length },
                        { value: 'approved', label: t('Approved'), count: props.approved.length },
                        { value: 'rejected', label: t('Sent back'), count: props.rejected.length },
                    ]}
                />
            </div>

            {packs.length === 0 ? (
                <EmptyState icon="inbox" title={t(EMPTY[tab].title)}>
                    {t(EMPTY[tab].text)}
                </EmptyState>
            ) : (
                <div key={tab} className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                    {packs.map((pack) => (
                        <PackCard key={pack.id} pack={pack} href={`/admin/reviews/${pack.id}`} />
                    ))}
                </div>
            )}
        </Layout>
    );
}

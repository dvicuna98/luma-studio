import { Link } from '@inertiajs/react';
import Icon, { type IconName } from '@/components/Icon';
import Layout from '@/components/Layout';
import { ButtonLink, Card, PageHeader, Stat } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';

interface Props {
    stats: {
        waiting: number;
        approved: number;
        sent_back: number;
        drafts: number;
        sprites: number;
        invites: number;
        creators: number;
        guests: number;
    };
}

function Bar({ label, value, total, tone }: { label: string; value: number; total: number; tone: string }) {
    return (
        <div>
            <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-ink-soft">{label}</span>
                <span className="font-mono">{value}</span>
            </div>
            <div className="groove h-2.5 overflow-hidden rounded-full">
                <div
                    className={`h-full rounded-full transition-[width] duration-700 ease-[var(--ease-emphasized)] ${tone}`}
                    style={{ width: `${total === 0 ? 0 : (value / total) * 100}%` }}
                />
            </div>
        </div>
    );
}

function Door({ href, icon, title, text }: { href: string; icon: IconName; title: string; text: string }) {
    return (
        <Link href={href} className="group soft lift flex items-center gap-4 p-5">
            <span className="groove flex size-12 shrink-0 items-center justify-center rounded-full text-accent">
                <Icon name={icon} size={22} />
            </span>
            <span className="min-w-0 flex-1">
                <span className="block text-base font-medium">{title}</span>
                <span className="block text-sm text-ink-soft">{text}</span>
            </span>
            <Icon
                name="forward"
                size={18}
                className="text-ink-soft transition-transform duration-200 group-hover:translate-x-1"
            />
        </Link>
    );
}

export default function Overview({ stats }: Props) {
    const { t, tn } = useLanguage();
    const packs = stats.waiting + stats.approved + stats.sent_back + stats.drafts;

    return (
        <Layout title={t('Overview')}>
            <PageHeader
                eyebrow={t('Owner')}
                title={t('Overview')}
                subtitle={t('What creators are making, and what is waiting for you.')}
                actions={
                    stats.waiting > 0 && (
                        <ButtonLink href="/admin/reviews" variant="accent" icon="inbox">
                            {tn(stats.waiting, 'Review {count} pack', 'Review {count} packs')}
                        </ButtonLink>
                    )
                }
            />

            <section className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label={t('waiting for review')} value={stats.waiting} icon="inbox" tone="warn" />
                <Stat label={t('approved packs')} value={stats.approved} icon="check" tone="good" />
                <Stat label={t('creators')} value={stats.creators} icon="people" tone="accent" />
                <Stat label={t('sprites drawn')} value={stats.sprites} icon="edit" />
            </section>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <Card className="animate-rise space-y-4">
                    <h2 className="text-lg font-medium">{t('Packs by status')}</h2>
                    <Bar label={t('Drafts')} value={stats.drafts} total={packs} tone="bg-ink-soft/60" />
                    <Bar label={t('In review')} value={stats.waiting} total={packs} tone="bg-warn" />
                    <Bar label={t('Approved')} value={stats.approved} total={packs} tone="bg-good" />
                    <Bar label={t('Sent back')} value={stats.sent_back} total={packs} tone="bg-bad" />
                </Card>

                <Card className="animate-rise space-y-4">
                    <h2 className="text-lg font-medium">{t('People')}</h2>
                    <Bar
                        label={t('Creators')}
                        value={stats.creators}
                        total={stats.creators + stats.guests}
                        tone="bg-accent"
                    />
                    <Bar
                        label={t('Guests (signed in, not invited)')}
                        value={stats.guests}
                        total={stats.creators + stats.guests}
                        tone="bg-ice"
                    />
                    <p className="pt-1 text-sm text-ink-soft">
                        {tn(
                            stats.invites,
                            '{count} invitation on the list. Guests can draw in one pack but cannot export or send anything until you invite them.',
                            '{count} invitations on the list. Guests can draw in one pack but cannot export or send anything until you invite them.',
                        )}
                    </p>
                </Card>
            </div>

            <section className="stagger mt-6 grid gap-4 md:grid-cols-2">
                <Door
                    href="/admin/reviews"
                    icon="inbox"
                    title={t('Reviews')}
                    text={t('Approve packs or send them back with a note.')}
                />
                <Door
                    href="/admin/invites"
                    icon="people"
                    title={t('Creators')}
                    text={t('Invite people and see who has signed in.')}
                />
            </section>
        </Layout>
    );
}

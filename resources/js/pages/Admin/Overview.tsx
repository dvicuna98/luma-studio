import { Link } from '@inertiajs/react';
import Icon, { type IconName } from '@/components/Icon';
import Layout from '@/components/Layout';
import { ButtonLink, Card, PageHeader, Stat } from '@/components/ui';
import { plural } from '@/lib/format';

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
    const packs = stats.waiting + stats.approved + stats.sent_back + stats.drafts;

    return (
        <Layout title="Overview">
            <PageHeader
                eyebrow="Owner"
                title="Overview"
                subtitle="What creators are making, and what is waiting for you."
                actions={
                    stats.waiting > 0 && (
                        <ButtonLink href="/admin/reviews" variant="accent" icon="inbox">
                            Review {plural(stats.waiting, 'pack')}
                        </ButtonLink>
                    )
                }
            />

            <section className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="waiting for review" value={stats.waiting} icon="inbox" tone="warn" />
                <Stat label="approved packs" value={stats.approved} icon="check" tone="good" />
                <Stat label="creators" value={stats.creators} icon="people" tone="accent" />
                <Stat label="sprites drawn" value={stats.sprites} icon="edit" />
            </section>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
                <Card className="animate-rise space-y-4">
                    <h2 className="text-lg font-medium">Packs by status</h2>
                    <Bar label="Drafts" value={stats.drafts} total={packs} tone="bg-ink-soft/60" />
                    <Bar label="In review" value={stats.waiting} total={packs} tone="bg-warn" />
                    <Bar label="Approved" value={stats.approved} total={packs} tone="bg-good" />
                    <Bar label="Sent back" value={stats.sent_back} total={packs} tone="bg-bad" />
                </Card>

                <Card className="animate-rise space-y-4">
                    <h2 className="text-lg font-medium">People</h2>
                    <Bar
                        label="Creators"
                        value={stats.creators}
                        total={stats.creators + stats.guests}
                        tone="bg-accent"
                    />
                    <Bar
                        label="Guests (signed in, not invited)"
                        value={stats.guests}
                        total={stats.creators + stats.guests}
                        tone="bg-ice"
                    />
                    <p className="pt-1 text-sm text-ink-soft">
                        {plural(stats.invites, 'invitation')} on the list. Guests can draw in one pack but cannot export
                        or send anything until you invite them.
                    </p>
                </Card>
            </div>

            <section className="stagger mt-6 grid gap-4 md:grid-cols-2">
                <Door
                    href="/admin/reviews"
                    icon="inbox"
                    title="Reviews"
                    text="Approve packs or send them back with a note."
                />
                <Door
                    href="/admin/invites"
                    icon="people"
                    title="Creators"
                    text="Invite people and see who has signed in."
                />
            </section>
        </Layout>
    );
}

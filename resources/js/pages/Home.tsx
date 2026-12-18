import { Link, usePage } from '@inertiajs/react';
import { useState } from 'react';
import Icon, { type IconName } from '@/components/Icon';
import Layout from '@/components/Layout';
import NewPackDialog from '@/components/NewPackDialog';
import PackCard from '@/components/PackCard';
import { Banner, Button, ButtonLink, EmptyState, PageHeader, Stat } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { slots } from '@/lib/catalog';
import type { PackSummary, SharedProps } from '@/types';

interface Props {
    packs: PackSummary[];
    stats: { packs: number; sprites: number; in_review: number; approved: number; changes_requested: number };
    limit: number;
}

function Shortcut({ href, icon, title, children }: { href: string; icon: IconName; title: string; children: string }) {
    return (
        <Link href={href} className="group soft lift flex items-start gap-4 p-5">
            <span className="groove flex size-11 shrink-0 items-center justify-center rounded-full text-accent transition-transform duration-300 group-hover:rotate-6">
                <Icon name={icon} size={20} />
            </span>
            <span className="min-w-0">
                <span className="flex items-center gap-1 text-sm font-medium">
                    {title}
                    <Icon
                        name="forward"
                        size={14}
                        className="opacity-0 transition-all duration-200 group-hover:translate-x-1 group-hover:opacity-100"
                    />
                </span>
                <span className="mt-0.5 block text-xs text-ink-soft">{children}</span>
            </span>
        </Link>
    );
}

export default function Home({ packs, stats, limit }: Props) {
    const { auth, accounts } = usePage<SharedProps>().props;
    const user = auth.user;
    const [creating, setCreating] = useState(false);
    const { t, tn } = useLanguage();
    const sentBack = packs.filter((pack) => pack.status === 'rejected');
    const full = stats.packs >= limit;
    const [helloBefore, helloAfter] = t('Hello, {name}').split('{name}');

    return (
        <Layout title={t('Home')}>
            <PageHeader
                eyebrow={t('Studio')}
                title={
                    // A visitor has no name to be greeted by.
                    user?.role === 'visitor' ? (
                        t('Welcome to the studio')
                    ) : (
                        <>
                            {helloBefore}
                            <span className="text-accent">{user?.name.split(' ')[0]}</span>
                            {helloAfter}
                        </>
                    )
                }
                subtitle={t('The launcher has {count} sprites waiting for your take on them.', {
                    count: slots.length,
                })}
                actions={
                    <Button
                        variant="accent"
                        icon="plus"
                        disabled={full}
                        data-tour="new-pack"
                        onClick={() => setCreating(true)}
                    >
                        {t('New pack')}
                    </Button>
                }
            />

            <div className="space-y-4">
                {!accounts && (
                    <Banner tone="info" title={t('This studio is open')}>
                        {t(
                            'There is no account here: your packs are kept for this browser. Download a pack as a .luma file to keep it safe, to open it with LUMA or to carry it to another browser.',
                        )}
                    </Banner>
                )}
                {accounts && user?.role === 'guest' && (
                    <Banner tone="info" title={t('You are trying the studio as a guest')}>
                        {t(
                            'You can draw in one pack. Exporting and sending packs for review open up once the owner invites your address.',
                        )}
                    </Banner>
                )}
                {sentBack.map((pack) => (
                    <Banner
                        key={pack.id}
                        tone="warn"
                        title={t('"{name}" came back with changes requested', { name: pack.name })}
                    >
                        {pack.review_note}{' '}
                        <Link href={`/packs/${pack.id}`} className="font-medium text-accent hover:underline">
                            {t('Open it')}
                        </Link>
                    </Banner>
                ))}
            </div>

            <section className={`stagger mt-6 grid gap-4 sm:grid-cols-2 ${accounts ? 'lg:grid-cols-4' : ''}`}>
                <Stat
                    label={tn(limit, 'of {count} pack', 'of {count} packs')}
                    value={stats.packs}
                    icon="packs"
                    tone="accent"
                />
                <Stat label={t('sprites drawn')} value={stats.sprites} icon="edit" />
                {accounts && (
                    <>
                        <Stat label={t('in review')} value={stats.in_review} icon="inbox" tone="warn" />
                        <Stat label={t('approved')} value={stats.approved} icon="check" tone="good" />
                    </>
                )}
            </section>

            <section className="mt-12">
                <div className="mb-4 flex items-end justify-between">
                    <h2 className="text-xl font-light">{t('Pick up where you left off')}</h2>
                    {packs.length > 0 && (
                        <ButtonLink href="/packs" variant="flat" size="sm">
                            {t('All packs')}
                        </ButtonLink>
                    )}
                </div>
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
                        {t('A pack holds your redesigns and new items. Start one and choose a sprite to draw.')}
                    </EmptyState>
                ) : (
                    <div className="stagger grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {packs.map((pack) => (
                            <PackCard key={pack.id} pack={pack} />
                        ))}
                    </div>
                )}
            </section>

            <section className="mt-12">
                <h2 className="mb-4 text-xl font-light">{t('Around the studio')}</h2>
                <div className="stagger grid gap-4 md:grid-cols-3">
                    <Shortcut href="/catalog" icon="catalog" title={t('Browse the catalog')}>
                        {t('Every sprite of the launcher with the size it must keep.')}
                    </Shortcut>
                    <Shortcut href="/guide" icon="guide" title={t('Read the guide')}>
                        {t("Sizes, colours, sets that go together and the editor's shortcuts.")}
                    </Shortcut>
                    {accounts ? (
                        <Shortcut href="/packs" icon="send" title={t('Send for review')}>
                            {t('Finished packs go to the owner, who approves them for the launcher.')}
                        </Shortcut>
                    ) : (
                        <Shortcut href="/packs" icon="download" title={t('Take a pack out')}>
                            {t('A finished pack downloads as a .luma file that LUMA opens on a phone.')}
                        </Shortcut>
                    )}
                </div>
            </section>

            {creating && <NewPackDialog onClose={() => setCreating(false)} />}
        </Layout>
    );
}

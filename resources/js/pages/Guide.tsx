import type { ReactNode } from 'react';
import { SHORTCUTS } from '@/components/editor/ShortcutsDialog';
import Icon, { type IconName } from '@/components/Icon';
import { useAccounts } from '@/hooks/useAccounts';
import { useLanguage } from '@/hooks/useLanguage';
import { tours } from '@/hooks/useTours';
import { msg } from '@/lib/i18n';
import { TOURS } from '@/lib/tours';
import Layout from '@/components/Layout';
import { Button, ButtonLink, Card, PageHeader } from '@/components/ui';
import { MAX_COLOURS } from '@/lib/artwork';
import { MAX_FRAMES } from '@/lib/film';

const STEPS: { icon: IconName; title: string; text: string }[] = [
    {
        icon: 'packs',
        title: msg('Start a pack'),
        text: msg('A pack is your set of sprites. Name it after its idea: a season, a mood, a place.'),
    },
    {
        icon: 'catalog',
        title: msg('Choose what to redraw'),
        text: msg('Pick launcher sprites to redesign, or add items the launcher does not have yet.'),
    },
    {
        icon: 'pencil',
        title: msg('Draw it'),
        text: msg("Each redesign starts from the launcher's own drawing. Paint over it, or import a picture."),
    },
    {
        icon: 'send',
        title: msg('Send it'),
        text: msg('When nothing is missing, export the pack or send it to the owner for review.'),
    },
];

/** The last step in an open studio, where nothing is sent: the pack leaves as a file. */
const TAKE_OUT: (typeof STEPS)[number] = {
    icon: 'download',
    title: msg('Take it out'),
    text: msg('When nothing is missing, download the pack as a .luma file and open it with LUMA.'),
};

function Rule({ icon, title, children }: { icon: IconName; title: string; children: ReactNode }) {
    return (
        <div className="flex gap-4">
            <span className="groove flex size-10 shrink-0 items-center justify-center rounded-full text-accent">
                <Icon name={icon} size={18} />
            </span>
            <div>
                <h3 className="text-sm font-medium">{title}</h3>
                <p className="mt-1 text-sm text-ink-soft">{children}</p>
            </div>
        </div>
    );
}

export default function Guide() {
    const { t } = useLanguage();
    const accounts = useAccounts();
    const steps = accounts ? STEPS : [...STEPS.slice(0, -1), TAKE_OUT];
    // Where an assistant reaches the studio: this very address.
    const site = typeof window === 'undefined' ? '' : window.location.origin;

    return (
        <Layout title={t('Guide')}>
            <PageHeader
                eyebrow={t('Guide')}
                title={t('How the studio works')}
                subtitle={t('What a pack needs before it can reach the launcher, and how to get around the editor.')}
                actions={
                    <ButtonLink href="/packs" variant="accent" icon="packs">
                        {t('Open my packs')}
                    </ButtonLink>
                }
            />

            <section className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {steps.map((step, index) => (
                    <div key={step.title} className="soft p-5">
                        <div className="mb-4 flex items-center justify-between">
                            <span className="groove flex size-11 items-center justify-center rounded-full text-accent">
                                <Icon name={step.icon} size={20} />
                            </span>
                            <span className="font-mono text-3xl font-light text-ink-soft/40">{index + 1}</span>
                        </div>
                        <h3 className="text-base font-medium">{t(step.title)}</h3>
                        <p className="mt-1 text-sm text-ink-soft">{t(step.text)}</p>
                    </div>
                ))}
            </section>

            <div className="soft mt-8 flex animate-rise flex-wrap items-center gap-4 p-5">
                <span className="groove flex size-11 shrink-0 items-center justify-center rounded-full text-accent">
                    <Icon name="help" size={20} />
                </span>
                <div className="min-w-0 flex-1">
                    <h2 className="text-base font-medium">{t('Rather be shown?')}</h2>
                    <p className="mt-0.5 text-sm text-ink-soft">
                        {t('{count} guided tours walk you through the studio and the editor, a minute each.', {
                            count: TOURS.length,
                        })}
                    </p>
                </div>
                <Button variant="accent" icon="sparkle" onClick={tours.openMenu}>
                    {t('Guided tours')}
                </Button>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
                <Card className="animate-rise space-y-6">
                    <h2 className="text-xl font-light">{t('The rules of a pack')}</h2>
                    <Rule icon="crop" title={t('Redesigns keep their size')}>
                        {t(
                            'A launcher sprite is redrawn at exactly its own width and height, so it fits where the original sat. New items choose their size, from 4 to 128 pixels a side.',
                        )}
                    </Rule>
                    <Rule icon="layers" title={t('Sets are redrawn whole')}>
                        {t(
                            'Some sprites belong together: the frames of an animation, the stages of a crop. Redesign one and the pack asks for the rest, so the launcher never mixes two styles.',
                        )}
                    </Rule>
                    <Rule icon="sparkle" title={t('Nothing is left empty')}>
                        {t('A sprite with no pixels cannot leave the studio. Draw it or remove it from the pack.')}
                    </Rule>
                    <Rule icon="play" title={t('What moves is drawn frame by frame')}>
                        {t(
                            "The windmill turns, the fire burns, trees lean in the wind and animals lower their heads: a few frames each. A redesign draws every frame the launcher shows, at the launcher's pace. An item of your own can have up to {max} frames, at the speed you choose.",
                            { max: MAX_FRAMES },
                        )}
                    </Rule>
                    <Rule icon="picker" title={t('Up to {max} colours a sprite', { max: MAX_COLOURS })}>
                        {t(
                            "Far more than pixel art needs. The launcher's own palette is one click away in the editor, and it keeps your sprites at home next to the rest.",
                        )}
                    </Rule>
                    <Rule icon="edit" title={t('Plain names')}>
                        {t('Names use letters, numbers, spaces, hyphens and underscores, between 2 and 32 characters.')}
                    </Rule>
                </Card>

                <Card className="animate-rise space-y-6">
                    {accounts ? (
                        <>
                            <h2 className="text-xl font-light">{t('Review')}</h2>
                            <Rule icon="send" title={t('Sending')}>
                                {t(
                                    'A sent pack is locked while it waits. You can take it back at any time to keep working on it.',
                                )}
                            </Rule>
                            <Rule icon="check" title={t('Approved')}>
                                {t('The owner accepted the pack for the launcher.')}
                            </Rule>
                            <Rule icon="alert" title={t('Changes requested')}>
                                {t('The pack comes back with a note saying what to change. Fix it and send it again.')}
                            </Rule>
                        </>
                    ) : (
                        <>
                            <h2 className="text-xl font-light">{t('Taking a pack out')}</h2>
                            <Rule icon="download" title={t('One file')}>
                                {t(
                                    "Download .luma, on a pack's page, gives you the whole pack as one file. It holds the pack's text and pictures and nothing else.",
                                )}
                            </Rule>
                            <Rule icon="play" title={t('Opening it')}>
                                {t(
                                    'Open the file with LUMA on a phone, or bring it in from Settings, Content packs. It arrives switched off, for you to switch on.',
                                )}
                            </Rule>
                            <Rule icon="alert" title={t('Kept for this browser')}>
                                {t(
                                    'There are no accounts here: the studio remembers this browser. Download the packs you want to keep, since clearing the browser forgets them.',
                                )}
                            </Rule>
                        </>
                    )}
                    <Rule icon="image" title={t('Importing pictures')}>
                        {t(
                            'In the editor, a picture is fitted to the sprite and its colours reduced in your browser. The picture itself is never uploaded; only the finished sprite is saved.',
                        )}
                    </Rule>
                </Card>
            </div>

            <Card className="mt-6 animate-rise">
                <div className="mb-6 flex items-center gap-3">
                    <span className="groove flex size-10 items-center justify-center rounded-full text-accent">
                        <Icon name="sparkle" size={18} />
                    </span>
                    <h2 className="text-xl font-light">{t('With an AI assistant')}</h2>
                </div>
                <div className="grid gap-6 lg:grid-cols-3">
                    <Rule icon="edit" title={t('It can read the rules')}>
                        {t(
                            'Give your assistant this address and it learns what a pack is, the size of every sprite and the limits of a .luma file.',
                        )}{' '}
                        <a href="/llms.txt" className="font-mono text-xs text-accent hover:underline">
                            {site}/llms.txt
                        </a>
                    </Rule>
                    <Rule icon="check" title={t('It can check a pack')}>
                        {t(
                            'Before you try a .luma file on your phone, it can ask the studio what LUMA would say to it. Nothing it sends is kept.',
                        )}
                    </Rule>
                    <Rule icon="layers" title={t('It can use the studio as tools')}>
                        {t(
                            'Assistants that speak MCP can add the studio as a connector, with no sign-in. It only reads: it cannot change your packs.',
                        )}{' '}
                        <code className="font-mono text-xs text-ink">{site}/mcp</code>
                    </Rule>
                </div>
            </Card>

            <Card className="mt-6 animate-rise">
                <div className="mb-6 flex items-center gap-3">
                    <span className="groove flex size-10 items-center justify-center rounded-full text-accent">
                        <Icon name="keyboard" size={18} />
                    </span>
                    <h2 className="text-xl font-light">{t('Editor shortcuts')}</h2>
                </div>
                <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                    {SHORTCUTS.map((group) => (
                        <section key={group.title}>
                            <h3 className="mb-2.5 text-xs font-semibold tracking-[0.12em] text-accent uppercase">
                                {t(group.title)}
                            </h3>
                            <dl className="space-y-2">
                                {group.keys.map(([keys, action]) => (
                                    <div key={keys} className="flex items-start justify-between gap-3 text-sm">
                                        <dt className="text-ink-soft">{t(action)}</dt>
                                        <dd className="shrink-0">
                                            <kbd className="groove rounded-[8px] px-2 py-0.5 font-mono text-[11px] whitespace-nowrap">
                                                {t(keys)}
                                            </kbd>
                                        </dd>
                                    </div>
                                ))}
                            </dl>
                        </section>
                    ))}
                </div>
            </Card>
        </Layout>
    );
}

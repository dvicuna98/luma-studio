import type { ReactNode } from 'react';
import { SHORTCUTS } from '@/components/editor/ShortcutsDialog';
import Icon, { type IconName } from '@/components/Icon';
import { tours } from '@/hooks/useTours';
import { TOURS } from '@/lib/tours';
import Layout from '@/components/Layout';
import { Button, ButtonLink, Card, PageHeader } from '@/components/ui';
import { MAX_COLOURS } from '@/lib/artwork';
import { MAX_FRAMES } from '@/lib/film';

const STEPS: { icon: IconName; title: string; text: string }[] = [
    {
        icon: 'packs',
        title: 'Start a pack',
        text: 'A pack is your set of sprites. Name it after its idea: a season, a mood, a place.',
    },
    {
        icon: 'catalog',
        title: 'Choose what to redraw',
        text: 'Pick launcher sprites to redesign, or add items the launcher does not have yet.',
    },
    {
        icon: 'pencil',
        title: 'Draw',
        text: "Each redesign starts from the launcher's own drawing. Paint over it, or import a picture.",
    },
    {
        icon: 'send',
        title: 'Send it',
        text: 'When nothing is missing, export the pack or send it to the owner for review.',
    },
];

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
    return (
        <Layout title="Guide">
            <PageHeader
                eyebrow="Guide"
                title="How the studio works"
                subtitle="What a pack needs before it can reach the launcher, and how to get around the editor."
                actions={
                    <ButtonLink href="/packs" variant="accent" icon="packs">
                        Open my packs
                    </ButtonLink>
                }
            />

            <section className="stagger grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {STEPS.map((step, index) => (
                    <div key={step.title} className="soft p-5">
                        <div className="mb-4 flex items-center justify-between">
                            <span className="groove flex size-11 items-center justify-center rounded-full text-accent">
                                <Icon name={step.icon} size={20} />
                            </span>
                            <span className="font-mono text-3xl font-light text-ink-soft/40">{index + 1}</span>
                        </div>
                        <h3 className="text-base font-medium">{step.title}</h3>
                        <p className="mt-1 text-sm text-ink-soft">{step.text}</p>
                    </div>
                ))}
            </section>

            <div className="soft mt-8 flex animate-rise flex-wrap items-center gap-4 p-5">
                <span className="groove flex size-11 shrink-0 items-center justify-center rounded-full text-accent">
                    <Icon name="help" size={20} />
                </span>
                <div className="min-w-0 flex-1">
                    <h2 className="text-base font-medium">Rather be shown?</h2>
                    <p className="mt-0.5 text-sm text-ink-soft">
                        {TOURS.length} guided tours walk you through the studio and the editor, a minute each.
                    </p>
                </div>
                <Button variant="accent" icon="sparkle" onClick={tours.openMenu}>
                    Guided tours
                </Button>
            </div>

            <div className="mt-8 grid gap-6 lg:grid-cols-2">
                <Card className="animate-rise space-y-6">
                    <h2 className="text-xl font-light">The rules of a pack</h2>
                    <Rule icon="crop" title="Redesigns keep their size">
                        A launcher sprite is redrawn at exactly its own width and height, so it fits where the original
                        sat. New items choose their size, from 4 to 128 pixels a side.
                    </Rule>
                    <Rule icon="layers" title="Sets are redrawn whole">
                        Some sprites belong together: the frames of an animation, the stages of a crop. Redesign one and
                        the pack asks for the rest, so the launcher never mixes two styles.
                    </Rule>
                    <Rule icon="sparkle" title="Nothing is left empty">
                        A sprite with no pixels cannot be exported or sent. Draw it or remove it from the pack.
                    </Rule>
                    <Rule icon="play" title="What moves is drawn frame by frame">
                        The windmill turns, the fire burns, trees lean in the wind and animals lower their heads: a few
                        frames each. A redesign draws every frame the launcher shows, at the launcher's pace. An item of
                        your own can have up to {MAX_FRAMES} frames, at the speed you choose.
                    </Rule>
                    <Rule icon="picker" title={`Up to ${MAX_COLOURS} colours a sprite`}>
                        Far more than pixel art needs. The launcher's own palette is one click away in the editor, and
                        it keeps your sprites at home next to the rest.
                    </Rule>
                    <Rule icon="edit" title="Plain names">
                        Names use letters, numbers, spaces, hyphens and underscores, between 2 and 32 characters.
                    </Rule>
                </Card>

                <Card className="animate-rise space-y-6">
                    <h2 className="text-xl font-light">Review</h2>
                    <Rule icon="send" title="Sending">
                        A sent pack is locked while it waits. You can take it back at any time to keep working on it.
                    </Rule>
                    <Rule icon="check" title="Approved">
                        The owner accepted the pack for the launcher.
                    </Rule>
                    <Rule icon="alert" title="Changes requested">
                        The pack comes back with a note saying what to change. Fix it and send it again.
                    </Rule>
                    <Rule icon="image" title="Importing pictures">
                        In the editor, a picture is fitted to the sprite and its colours reduced in your browser. The
                        picture itself is never uploaded; only the finished sprite is saved.
                    </Rule>
                </Card>
            </div>

            <Card className="mt-6 animate-rise">
                <div className="mb-6 flex items-center gap-3">
                    <span className="groove flex size-10 items-center justify-center rounded-full text-accent">
                        <Icon name="keyboard" size={18} />
                    </span>
                    <h2 className="text-xl font-light">Editor shortcuts</h2>
                </div>
                <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                    {SHORTCUTS.map((group) => (
                        <section key={group.title}>
                            <h3 className="mb-2.5 text-xs font-semibold tracking-[0.12em] text-accent uppercase">
                                {group.title}
                            </h3>
                            <dl className="space-y-2">
                                {group.keys.map(([keys, action]) => (
                                    <div key={keys} className="flex items-start justify-between gap-3 text-sm">
                                        <dt className="text-ink-soft">{action}</dt>
                                        <dd className="shrink-0">
                                            <kbd className="groove rounded-[8px] px-2 py-0.5 font-mono text-[11px] whitespace-nowrap">
                                                {keys}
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

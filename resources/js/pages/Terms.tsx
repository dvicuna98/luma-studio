import { router } from '@inertiajs/react';
import Layout from '@/components/Layout';
import { Banner, Button, Card, PageHeader } from '@/components/ui';

interface Props {
    version: number;
    accepted: boolean;
    accepted_at: string | null;
}

/** What a creator agrees to before a pack goes to review, in plain words. */
const TERMS: { title: string; body: string }[] = [
    {
        title: 'Your work stays yours',
        body: 'You keep the copyright in everything you draw in the studio. These terms only let the launcher use it.',
    },
    {
        title: 'What you allow',
        body: 'When you send a pack for review you allow the owner of LUMA, free of charge and for as long as the pack is offered, to use, adapt where needed to fit the launcher (such as resizing or recolouring for a theme), build into content pack apps, and hand out to players the pack and everything in it, and to show it when telling people about LUMA.',
    },
    {
        title: 'Your name',
        body: 'The launcher shows the credits you write with the pack. You may ask for your name to be left out.',
    },
    {
        title: 'Only your own work',
        body: 'Send only what you made yourself or have the right to give. No art, characters, logos or likenesses of others, and nothing traced or copied from another game, film or brand.',
    },
    {
        title: 'Changing your mind',
        body: 'You may take a pack back at any time before it is published. After that, ask the owner to stop offering it: apps already installed may keep it.',
    },
    {
        title: 'The owner may decline',
        body: 'The owner may decline, send back or stop offering any pack, and may change these terms; you will be asked to accept a new version before your next pack is sent.',
    },
];

export default function Terms({ version, accepted, accepted_at }: Props) {
    return (
        <Layout title="Contributor terms">
            <PageHeader title="Contributor terms" subtitle={`Version ${version}`} />
            <div className="max-w-3xl space-y-4">
                {accepted && (
                    <Banner tone="good" title="Accepted">
                        You accepted this version
                        {accepted_at ? ` on ${new Date(accepted_at).toLocaleDateString()}` : ''}.
                    </Banner>
                )}
                <Card>
                    <dl className="space-y-5">
                        {TERMS.map((term) => (
                            <div key={term.title}>
                                <dt className="font-medium">{term.title}</dt>
                                <dd className="mt-1 text-sm text-ink-soft">{term.body}</dd>
                            </div>
                        ))}
                    </dl>
                    {!accepted && (
                        <div className="mt-6 flex justify-end">
                            <Button variant="accent" icon="check" onClick={() => router.post('/terms')}>
                                I accept these terms
                            </Button>
                        </div>
                    )}
                </Card>
            </div>
        </Layout>
    );
}

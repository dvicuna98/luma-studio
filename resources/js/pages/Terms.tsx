import { router } from '@inertiajs/react';
import Layout from '@/components/Layout';
import { Banner, Button, Card, PageHeader } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';

interface Props {
    version: number;
    accepted: boolean;
    accepted_at: string | null;
}

/** What a creator agrees to before a pack goes to review, in plain words. */
const TERMS: { title: string; body: string }[] = [
    {
        title: msg('Your work stays yours'),
        body: msg(
            'You keep the copyright in everything you draw in the studio. These terms only let the launcher use it.',
        ),
    },
    {
        title: msg('What you allow'),
        body: msg(
            'When you send a pack for review you allow the owner of LUMA, free of charge and for as long as the pack is offered, to use, adapt where needed to fit the launcher (such as resizing or recolouring for a theme), build into content pack apps, and hand out to players the pack and everything in it, and to show it when telling people about LUMA.',
        ),
    },
    {
        title: msg('Your name'),
        body: msg('The launcher shows the credits you write with the pack. You may ask for your name to be left out.'),
    },
    {
        title: msg('Only your own work'),
        body: msg(
            'Send only what you made yourself or have the right to give. No art, characters, logos or likenesses of others, and nothing traced or copied from another game, film or brand.',
        ),
    },
    {
        title: msg('Changing your mind'),
        body: msg(
            'You may take a pack back at any time before it is published. After that, ask the owner to stop offering it: apps already installed may keep it.',
        ),
    },
    {
        title: msg('The owner may decline'),
        body: msg(
            'The owner may decline, send back or stop offering any pack, and may change these terms; you will be asked to accept a new version before your next pack is sent.',
        ),
    },
];

export default function Terms({ version, accepted, accepted_at }: Props) {
    const { t, date } = useLanguage();

    return (
        <Layout title={t('Contributor terms')}>
            <PageHeader title={t('Contributor terms')} subtitle={t('Version {version}', { version })} />
            <div className="max-w-3xl space-y-4">
                {accepted && (
                    <Banner tone="good" title={t('Accepted')}>
                        {accepted_at
                            ? t('You accepted this version on {date}.', { date: date(accepted_at) })
                            : t('You accepted this version.')}
                    </Banner>
                )}
                <Card>
                    <dl className="space-y-5">
                        {TERMS.map((term) => (
                            <div key={term.title}>
                                <dt className="font-medium">{t(term.title)}</dt>
                                <dd className="mt-1 text-sm text-ink-soft">{t(term.body)}</dd>
                            </div>
                        ))}
                    </dl>
                    {!accepted && (
                        <div className="mt-6 flex justify-end">
                            <Button variant="accent" icon="check" onClick={() => router.post('/terms')}>
                                {t('I accept these terms')}
                            </Button>
                        </div>
                    )}
                </Card>
            </div>
        </Layout>
    );
}

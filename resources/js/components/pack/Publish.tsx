import { Link, router, useForm } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { Banner, Button, Card } from '@/components/ui';
import { useAccounts } from '@/hooks/useAccounts';
import { useLanguage } from '@/hooks/useLanguage';
import type { PackAbilities, PackContent, PackSummary } from '@/types';

/** A translated sentence with `node` put in place of its `{hole}`, so the sentence stays whole in every language. */
function withHole(sentence: string, hole: string, node: ReactNode): ReactNode {
    const [before, after = ''] = sentence.split(`{${hole}}`);

    return (
        <>
            {before}
            {node}
            {after}
        </>
    );
}

/**
 * How a pack reaches players: who made it, what the owner says it brings, and the owner's switch that
 * hands it out. Once published, the owner builds it into an app with LUMA's build-pack tool. An open
 * studio has no owner and publishes nothing, so there the section holds the credits alone.
 */
export default function Publish({
    pack,
    content,
    can,
    termsAccepted,
}: {
    pack: PackSummary;
    content: PackContent;
    can: PackAbilities;
    termsAccepted: boolean;
}) {
    const { t, tm, date } = useLanguage();
    const accounts = useAccounts();
    const credits = useForm({ name: pack.name, description: pack.description ?? '', credits: content.credits ?? '' });
    const release = useForm({ release_notes: content.release_notes ?? '' });

    return (
        <div className="max-w-3xl animate-fade space-y-6">
            {accounts && !termsAccepted && (
                <Banner tone="warn" title={t('Contributor terms')}>
                    {withHole(
                        t(
                            'Before a pack goes to review, read and accept the {terms}: what you give the launcher, and what you keep.',
                        ),
                        'terms',
                        <Link href="/terms" className="font-medium text-accent hover:underline">
                            {t('contributor terms')}
                        </Link>,
                    )}
                </Banner>
            )}
            {content.catalog_version < content.current_catalog && (
                <Banner tone="warn" title={t('Drawn for an older launcher')}>
                    {t(
                        'The launcher has changed some of its sprites since this pack was drawn. Sprites whose size or frames no longer match are listed above; the pack is brought up to date when it next leaves the studio.',
                    )}
                </Banner>
            )}
            <Card>
                <h3 className="text-lg font-medium">{t('Credits')}</h3>
                <p className="mt-1 text-sm text-ink-soft">
                    {t('Shown with the pack in the launcher. One line each: who made what.')}
                </p>
                <form
                    className="mt-4 space-y-3"
                    onSubmit={(event) => {
                        event.preventDefault();
                        credits.put(`/packs/${pack.id}`, { preserveScroll: true });
                    }}
                >
                    <textarea
                        className="field min-h-28"
                        maxLength={1200}
                        placeholder={t('Ana: the cabin\nLuis: autumn trees')}
                        value={credits.data.credits}
                        onChange={(event) => credits.setData('credits', event.target.value)}
                        disabled={!can.update}
                    />
                    {credits.errors.credits && (
                        <span className="block text-xs text-bad">{tm(credits.errors.credits)}</span>
                    )}
                    {can.update && (
                        <div className="flex justify-end">
                            <Button type="submit" disabled={credits.processing}>
                                {t('Save credits')}
                            </Button>
                        </div>
                    )}
                </form>
            </Card>
            {accounts && (
                <Card>
                    <h3 className="text-lg font-medium">{t('Publishing')}</h3>
                    {pack.status === 'published' ? (
                        <p className="mt-1 text-sm text-ink-soft">
                            {content.published_at
                                ? t('Published on {date}.', { date: date(content.published_at) })
                                : t('Published.')}{' '}
                            {withHole(
                                t("Build it into an app with {script} in the launcher's repository and hand it out."),
                                'script',
                                <code className="font-mono">tools/content-pack/build-pack.sh</code>,
                            )}
                        </p>
                    ) : (
                        <p className="mt-1 text-sm text-ink-soft">
                            {t('Once the owner approves a pack, the owner publishes it with notes on what it brings.')}
                        </p>
                    )}
                    {content.release_notes && (
                        <p className="soft mt-3 p-3 text-sm whitespace-pre-line">{content.release_notes}</p>
                    )}
                    {can.publish && (
                        <form
                            className="mt-4 space-y-3"
                            onSubmit={(event) => {
                                event.preventDefault();
                                release.post(`/packs/${pack.id}/publication`, { preserveScroll: true });
                            }}
                        >
                            <textarea
                                className="field min-h-24"
                                maxLength={2000}
                                placeholder={t('What this pack brings')}
                                value={release.data.release_notes}
                                onChange={(event) => release.setData('release_notes', event.target.value)}
                            />
                            {release.errors.release_notes && (
                                <span className="block text-xs text-bad">{tm(release.errors.release_notes)}</span>
                            )}
                            <div className="flex justify-end gap-3">
                                {pack.status === 'published' && (
                                    <Button
                                        onClick={() =>
                                            router.delete(`/packs/${pack.id}/publication`, { preserveScroll: true })
                                        }
                                    >
                                        {t('Take back')}
                                    </Button>
                                )}
                                <Button type="submit" variant="accent" icon="send" disabled={release.processing}>
                                    {pack.status === 'published' ? t('Update notes') : t('Publish')}
                                </Button>
                            </div>
                        </form>
                    )}
                </Card>
            )}
        </div>
    );
}

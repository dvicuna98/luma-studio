import { Link, router, useForm } from '@inertiajs/react';
import { Banner, Button, Card } from '@/components/ui';
import type { PackAbilities, PackContent, PackSummary } from '@/types';

/**
 * How a pack reaches players: who made it, what the owner says it brings, and the owner's switch that
 * hands it out. Once published, the owner builds it into an app with LUMA's build-pack tool.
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
    const credits = useForm({ name: pack.name, description: pack.description ?? '', credits: content.credits ?? '' });
    const release = useForm({ release_notes: content.release_notes ?? '' });

    return (
        <div className="max-w-3xl animate-fade space-y-6">
            {!termsAccepted && (
                <Banner tone="warn" title="Contributor terms">
                    Before a pack goes to review, read and accept the{' '}
                    <Link href="/terms" className="font-medium text-accent hover:underline">
                        contributor terms
                    </Link>
                    : what you give the launcher, and what you keep.
                </Banner>
            )}
            {content.catalog_version < content.current_catalog && (
                <Banner tone="warn" title="Drawn for an older launcher">
                    The launcher has changed some of its sprites since this pack was drawn. Sprites whose size or frames
                    no longer match are listed above; the pack is brought up to date when it is next exported or sent.
                </Banner>
            )}
            <Card>
                <h3 className="text-lg font-medium">Credits</h3>
                <p className="mt-1 text-sm text-ink-soft">
                    Shown with the pack in the launcher. One line each: who made what.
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
                        placeholder={'Ana: the cabin\nLuis: autumn trees'}
                        value={credits.data.credits}
                        onChange={(event) => credits.setData('credits', event.target.value)}
                        disabled={!can.update}
                    />
                    {credits.errors.credits && <span className="block text-xs text-bad">{credits.errors.credits}</span>}
                    {can.update && (
                        <div className="flex justify-end">
                            <Button type="submit" disabled={credits.processing}>
                                Save credits
                            </Button>
                        </div>
                    )}
                </form>
            </Card>
            <Card>
                <h3 className="text-lg font-medium">Publishing</h3>
                {pack.status === 'published' ? (
                    <p className="mt-1 text-sm text-ink-soft">
                        Published
                        {content.published_at ? ` on ${new Date(content.published_at).toLocaleDateString()}` : ''}.
                        Build it into an app with <code className="font-mono">tools/content-pack/build-pack.sh</code> in
                        the launcher's repository and hand it out.
                    </p>
                ) : (
                    <p className="mt-1 text-sm text-ink-soft">
                        Once the owner approves a pack, the owner publishes it with notes on what it brings.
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
                            placeholder="What this pack brings"
                            value={release.data.release_notes}
                            onChange={(event) => release.setData('release_notes', event.target.value)}
                        />
                        {release.errors.release_notes && (
                            <span className="block text-xs text-bad">{release.errors.release_notes}</span>
                        )}
                        <div className="flex justify-end gap-3">
                            {pack.status === 'published' && (
                                <Button
                                    onClick={() =>
                                        router.delete(`/packs/${pack.id}/publication`, { preserveScroll: true })
                                    }
                                >
                                    Take back
                                </Button>
                            )}
                            <Button type="submit" variant="accent" icon="send" disabled={release.processing}>
                                {pack.status === 'published' ? 'Update notes' : 'Publish'}
                            </Button>
                        </div>
                    </form>
                )}
            </Card>
        </div>
    );
}

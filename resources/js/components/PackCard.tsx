import { Link } from '@inertiajs/react';
import { useLanguage } from '@/hooks/useLanguage';
import type { PackSummary, StoredArtwork } from '@/types';
import Icon from './Icon';
import SpriteThumb from './SpriteThumb';
import { StatusBadge } from './ui';

/** A few of a pack's drawings laid out like things on a shelf. */
export function PackCover({ covers }: { covers: StoredArtwork[] }) {
    const { t } = useLanguage();

    return (
        <div className="groove flex h-32 items-end justify-center gap-3 overflow-hidden rounded-[16px] px-4 pb-4">
            {covers.length === 0 ? (
                <span className="mb-6 flex flex-col items-center gap-1 text-xs text-ink-soft">
                    <Icon name="sparkle" size={22} />
                    {t('Nothing drawn yet')}
                </span>
            ) : (
                covers.map((cover, index) => (
                    <span
                        key={index}
                        className="transition-transform duration-300 ease-[var(--ease-emphasized)] group-hover:-translate-y-1.5"
                        style={{ transitionDelay: `${index * 40}ms` }}
                    >
                        <SpriteThumb art={cover} box={covers.length > 2 ? 56 : 80} />
                    </span>
                ))
            )}
        </div>
    );
}

export default function PackCard({ pack, href = `/packs/${pack.id}` }: { pack: PackSummary; href?: string }) {
    const { t, tn, ago } = useLanguage();

    return (
        <Link href={href} className="group soft lift block p-3">
            <PackCover covers={pack.covers} />
            <div className="px-2 pt-4 pb-2">
                <div className="flex items-start justify-between gap-3">
                    <h3 className="truncate text-base font-medium">{pack.name}</h3>
                    <StatusBadge status={pack.status} />
                </div>
                <p className="mt-1 line-clamp-1 min-h-5 text-sm text-ink-soft">
                    {pack.description ?? (pack.author ? t('by {author}', { author: pack.author }) : '')}
                </p>
                <div className="mt-3 flex items-center justify-between text-xs text-ink-soft">
                    <span>{tn(pack.sprites, '{count} sprite', '{count} sprites')}</span>
                    <span>{ago(pack.updated_at)}</span>
                </div>
            </div>
        </Link>
    );
}

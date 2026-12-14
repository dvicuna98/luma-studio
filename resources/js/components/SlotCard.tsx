import { useMemo, type ReactNode } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { filmOf, type Slot } from '@/lib/catalog';
import SpriteThumb from './SpriteThumb';

interface Props {
    slot: Slot;
    /** What sits under the name: an action, or a note. */
    children?: ReactNode;
    onClick?: () => void;
}

/** One of the launcher's sprites, with the size a redesign must keep. */
export default function SlotCard({ slot, children, onClick }: Props) {
    const art = useMemo(() => filmOf(slot), [slot]);
    const { t, tn } = useLanguage();
    const body = (
        <>
            <span className="groove flex h-28 items-center justify-center rounded-[14px]">
                <span className="transition-transform duration-300 ease-[var(--ease-emphasized)] group-hover:scale-110">
                    <SpriteThumb art={art} box={80} />
                </span>
            </span>
            <span className="mt-3 block truncate px-1 text-sm font-medium">{t(slot.label)}</span>
            <span className="block px-1 font-mono text-[11px] text-ink-soft">
                {slot.width}×{slot.height}px
                {slot.frames > 1 && ` · ${tn(slot.frames, '{count} frame', '{count} frames')}`}
            </span>
        </>
    );

    return (
        <div className="group soft lift flex flex-col p-2.5">
            {onClick ? (
                <button type="button" onClick={onClick} className="text-left">
                    {body}
                </button>
            ) : (
                body
            )}
            {children && <div className="mt-2 px-1 pb-1">{children}</div>}
        </div>
    );
}

import { useEffect, useMemo, useRef } from 'react';
import { usePlayback } from '@/hooks/usePlayback';
import { toRgba, type Artwork } from '@/lib/artwork';
import { decodeFilm, still as stillOf, type Film } from '@/lib/film';
import type { StoredArtwork } from '@/types';

interface Props {
    /** A drawing or a film being edited, or one as the server stores it. */
    art: Artwork | Film | StoredArtwork;
    /** The side of the square the drawing is fitted into, in CSS pixels. */
    box: number;
    /** Whether to show the chequered backdrop behind see-through cells. */
    backdrop?: boolean;
    /** Shows only this frame of a drawing that moves, instead of playing it. */
    frame?: number;
    className?: string;
}

function filmOf(art: Artwork | Film | StoredArtwork): Film {
    if ('pixels' in art) return decodeFilm(art);

    return 'cells' in art ? stillOf(art) : art;
}

function prefersStillness(): boolean {
    return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * A drawing shown at the largest whole-number scale that fits its box, so every pixel stays square. One
 * that moves plays, unless a single frame is asked for or the visitor prefers stillness.
 */
export default function SpriteThumb({ art, box, backdrop = false, frame, className = '' }: Props) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const film = useMemo(() => filmOf(art), [art]);
    const playing = usePlayback(film.holds, frame === undefined && !prefersStillness());
    const artwork = film.frames[Math.min(frame ?? playing, film.frames.length - 1)];
    const scale = Math.max(1, Math.floor(box / Math.max(artwork.width, artwork.height)));
    const fits = Math.max(artwork.width, artwork.height) <= box;

    useEffect(() => {
        const context = canvas.current?.getContext('2d');
        if (!context) return;

        context.putImageData(new ImageData(toRgba(artwork), artwork.width, artwork.height), 0, 0);
    }, [artwork]);

    return (
        <span
            className={`inline-flex items-center justify-center overflow-hidden ${backdrop ? 'checkerboard rounded-control' : ''} ${className}`}
            style={{ width: box, height: box }}
        >
            <canvas
                ref={canvas}
                width={artwork.width}
                height={artwork.height}
                className="pixelated"
                style={
                    fits
                        ? { width: artwork.width * scale, height: artwork.height * scale }
                        : { maxWidth: box, maxHeight: box }
                }
            />
        </span>
    );
}

import { useEffect, useMemo, useRef } from 'react';
import { decode, toRgba, type Artwork } from '@/lib/artwork';
import type { StoredArtwork } from '@/types';

interface Props {
    /** A drawing being edited, or one as the server stores it. */
    art: Artwork | StoredArtwork;
    /** The side of the square the drawing is fitted into, in CSS pixels. */
    box: number;
    /** Whether to show the chequered backdrop behind see-through cells. */
    backdrop?: boolean;
    className?: string;
}

function isStored(art: Artwork | StoredArtwork): art is StoredArtwork {
    return 'pixels' in art;
}

/** A drawing shown at the largest whole-number scale that fits its box, so every pixel stays square. */
export default function SpriteThumb({ art, box, backdrop = false, className = '' }: Props) {
    const canvas = useRef<HTMLCanvasElement>(null);
    const artwork = useMemo(
        () => (isStored(art) ? decode(art.width, art.height, art.palette, art.pixels) : art),
        [art],
    );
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

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { toRgba, type Artwork } from '@/lib/artwork';

interface Props {
    art: Artwork;
    className?: string;
    style?: CSSProperties;
}

/**
 * A drawing shown with every one of its pixels `--px` CSS pixels wide, so everything in a scene shares one
 * pixel size however large it is drawn. `--px` is set by whatever holds the scene.
 */
export default function Pixel({ art, className = '', style }: Props) {
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        canvas.current?.getContext('2d')?.putImageData(new ImageData(toRgba(art), art.width, art.height), 0, 0);
    }, [art]);

    return (
        <canvas
            ref={canvas}
            width={art.width}
            height={art.height}
            aria-hidden="true"
            className={`pixelated block ${className}`}
            style={{
                width: `calc(var(--px, 2) * ${art.width}px)`,
                height: `calc(var(--px, 2) * ${art.height}px)`,
                ...style,
            }}
        />
    );
}

/** A drawing that flips through its frames, like the launcher's campfire or its walking cat. */
export function PixelFrames({
    frames,
    every = 420,
    ...rest
}: Omit<Props, 'art'> & { frames: Artwork[]; every?: number }) {
    const [index, setIndex] = useState(0);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const timer = window.setInterval(() => setIndex((current) => (current + 1) % frames.length), every);

        return () => window.clearInterval(timer);
    }, [frames.length, every]);

    return <Pixel art={frames[index]} {...rest} />;
}

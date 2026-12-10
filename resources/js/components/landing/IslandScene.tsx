import { useMemo } from 'react';
import { filmOf, slotOf } from '@/lib/catalog';
import { islandArt, type Standing } from '@/lib/scenery';
import Pixel, { PixelFrames } from './Pixel';

/** The island's width in its own pixels, and the room kept above the grass for what stands on it. */
export const ISLAND_WIDTH = 200;
const HEADROOM = 62;

interface Resident extends Standing {
    /** The launcher sprite; one that the launcher keeps turning or burning does so here too. */
    sprite: string;
}

/** What stands on the island and where its feet are, in the island's pixels. */
export const RESIDENTS: readonly Resident[] = [
    { sprite: 'pine', x: 100, y: 21 },
    { sprite: 'windmill', x: 60, y: 31 },
    { sprite: 'house', x: 131, y: 41 },
    { sprite: 'flowers', x: 96, y: 46 },
    { sprite: 'treeWithFruit', x: 28, y: 53 },
    { sprite: 'cherryTree', x: 173, y: 55 },
    { sprite: 'campfire', x: 112, y: 62 },
    { sprite: 'sheep', x: 46, y: 64 },
    { sprite: 'cow', x: 152, y: 66 },
    { sprite: 'well', x: 84, y: 68 },
    { sprite: 'chicken', x: 124, y: 74 },
    { sprite: 'wheatRipe', x: 62, y: 79 },
    { sprite: 'sunflowerRipe', x: 137, y: 79 },
    { sprite: 'pumpkinRipe', x: 104, y: 92 },
    { sprite: 'catSitting', x: 100, y: 97 },
];

/** The sprites that never rest; the others move too seldom for the landing page to show it well. */
const RESTLESS = new Set(['campfire', 'windmill']);

/**
 * The launcher's island, afloat: a diamond of grass with the launcher's own sprites standing on it.
 * Its size follows `--px`, the width of one of its pixels.
 */
export default function IslandScene({ className = '' }: { className?: string }) {
    const ground = useMemo(() => islandArt(ISLAND_WIDTH), []);
    const residents = useMemo(
        () =>
            RESIDENTS.map((resident) => {
                const slot = slotOf(resident.sprite);
                const frames = slot ? [...filmOf(slot).frames] : [];

                return {
                    ...resident,
                    key: resident.sprite,
                    frames: RESTLESS.has(resident.sprite) ? frames : frames.slice(0, 1),
                };
            }).filter((resident) => resident.frames.length > 0),
        [],
    );

    return (
        <div
            aria-hidden="true"
            className={`relative shrink-0 ${className}`}
            style={{
                width: `calc(var(--px, 2) * ${ground.width}px)`,
                height: `calc(var(--px, 2) * ${ground.height + HEADROOM}px)`,
            }}
        >
            <Pixel art={ground} className="absolute left-0" style={{ top: `calc(var(--px, 2) * ${HEADROOM}px)` }} />

            {residents.map(({ key, frames, x, y }) => {
                const { width, height } = frames[0];
                const place = {
                    left: `calc(var(--px, 2) * ${Math.round(x - width / 2)}px)`,
                    top: `calc(var(--px, 2) * ${HEADROOM + y - height}px)`,
                    zIndex: y,
                };

                return frames.length > 1 ? (
                    <PixelFrames key={key} frames={frames} className="absolute" style={place} />
                ) : (
                    <Pixel key={key} art={frames[0]} className="absolute" style={place} />
                );
            })}
        </div>
    );
}

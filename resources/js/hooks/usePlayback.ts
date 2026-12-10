import { useEffect, useState } from 'react';
import { frameAt, untilNextFrame } from '@/lib/film';

/**
 * The frame of a film to show right now. Every film on the page keeps time by the same clock, so two
 * pictures of one animation never fall out of step.
 */
export function usePlayback(holds: readonly number[], playing = true): number {
    const pace = holds.join(',');
    const [frame, setFrame] = useState(0);

    useEffect(() => {
        const beats = pace.split(',').map(Number);
        if (!playing || beats.length <= 1) return setFrame(0);

        let timer = 0;
        const tick = () => {
            const now = performance.now();

            setFrame(frameAt(beats, now));
            // A millisecond past the change, so a timer that fires early does not show the old frame again.
            timer = window.setTimeout(tick, untilNextFrame(beats, now) + 1);
        };
        tick();

        return () => window.clearTimeout(timer);
    }, [pace, playing]);

    return playing && frame < holds.length ? frame : 0;
}

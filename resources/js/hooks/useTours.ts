import { useSyncExternalStore } from 'react';
import {
    NO_PROGRESS,
    parseProgress,
    tourById,
    withDone,
    withOffered,
    withQueued,
    type Tour,
    type TourArea,
    type TourProgress,
} from '@/lib/tours';

const KEY = 'luma-tours';

/** What the tour layer is showing, beyond a running tour. */
export type TourPanel =
    /** Every tour, opened from the help button. */
    | { kind: 'menu' }
    /** What to take next, shown when a tour ends. */
    | { kind: 'more'; finished: Tour }
    /** A tour was chosen that starts somewhere else. */
    | { kind: 'queued'; tour: Tour };

export interface TourState {
    progress: TourProgress;
    /** The running tour and the step it is on. */
    active: { tour: Tour; index: number } | null;
    panel: TourPanel | null;
}

const IDLE: TourState = { progress: NO_PROGRESS, active: null, panel: null };

// One state for the whole app, outside React, so a tour outlives the page it was started from.
let state: TourState = IDLE;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
    if (loaded || typeof localStorage === 'undefined') return;

    loaded = true;
    try {
        state = { ...state, progress: parseProgress(localStorage.getItem(KEY)) };
    } catch {
        // Storage can be switched off; the tours then start over on each visit.
    }
}

function update(next: Partial<TourState>) {
    const progressChanged = next.progress !== undefined && next.progress !== state.progress;

    state = { ...state, ...next };
    if (progressChanged) {
        try {
            localStorage.setItem(KEY, JSON.stringify(state.progress));
        } catch {
            // See `load`.
        }
    }
    listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
    load();
    listeners.add(listener);

    return () => listeners.delete(listener);
}

function snapshot() {
    load();

    return state;
}

export const tours = {
    /** Starts a tour here, or keeps it for later when it runs in another area. */
    start: (id: string, area: TourArea | null) => {
        const tour = tourById(id);
        if (!tour) return;

        if (tour.area !== area)
            return update({ active: null, panel: { kind: 'queued', tour }, progress: withQueued(state.progress, id) });

        // Another tour may still be waiting for its own area; only this one stops waiting.
        const waiting = state.progress.queued === id ? null : state.progress.queued;

        update({
            active: { tour, index: 0 },
            panel: null,
            progress: withQueued(withOffered(state.progress, id), waiting),
        });
    },
    next: () => {
        if (!state.active) return;

        const { tour, index } = state.active;
        if (index < tour.steps.length - 1) return update({ active: { tour, index: index + 1 } });

        update({ active: null, panel: { kind: 'more', finished: tour }, progress: withDone(state.progress, tour.id) });
    },
    back: () => {
        if (state.active && state.active.index > 0)
            update({ active: { tour: state.active.tour, index: state.active.index - 1 } });
    },
    /** Leaves the running tour without counting it as taken. */
    stop: () => update({ active: null }),
    /** Declines an offered tour, so it is not offered again. */
    decline: (id: string) => update({ progress: withOffered(state.progress, id) }),
    openMenu: () => update({ active: null, panel: { kind: 'menu' } }),
    closePanel: () => update({ panel: null }),
    /** Gives up on the tour that was waiting for another area. */
    forgetQueued: () => update({ panel: null, progress: withQueued(state.progress, null) }),
    /** Forgets everything, as on a first visit. */
    reset: () => update({ active: null, panel: null, progress: NO_PROGRESS }),
};

/** The tours' state, shared by every page. On the server nothing has been seen and nothing runs. */
export function useTours(): TourState {
    return useSyncExternalStore(subscribe, snapshot, () => IDLE);
}

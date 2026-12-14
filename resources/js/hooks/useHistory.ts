import { useCallback, useReducer } from 'react';

export interface HistoryEntry<T> {
    state: T;
    /** What was done to reach this state, in English: the history panel shows it translated. */
    label: string;
}

interface History<T> {
    entries: HistoryEntry<T>[];
    index: number;
}

type Action<T> =
    | { type: 'commit'; entry: HistoryEntry<T> }
    | { type: 'jump'; index: number }
    | { type: 'reset'; entry: HistoryEntry<T> };

const LIMIT = 120;

function reduce<T>(history: History<T>, action: Action<T>): History<T> {
    switch (action.type) {
        case 'commit': {
            const entries = [...history.entries.slice(0, history.index + 1), action.entry].slice(-LIMIT);

            return { entries, index: entries.length - 1 };
        }
        case 'jump':
            return { ...history, index: Math.min(history.entries.length - 1, Math.max(0, action.index)) };
        case 'reset':
            return { entries: [action.entry], index: 0 };
    }
}

/** A list of states to step back and forth through; committing after stepping back drops what came after. */
export function useHistory<T>(initial: T, label: string) {
    const [history, dispatch] = useReducer(reduce<T>, { entries: [{ state: initial, label }], index: 0 });

    const commit = useCallback((entryLabel: string, state: T) => {
        dispatch({ type: 'commit', entry: { state, label: entryLabel } });
    }, []);
    const jump = useCallback((index: number) => dispatch({ type: 'jump', index }), []);

    return {
        present: history.entries[history.index].state,
        entries: history.entries,
        index: history.index,
        canUndo: history.index > 0,
        canRedo: history.index < history.entries.length - 1,
        commit,
        jump,
        undo: () => jump(history.index - 1),
        redo: () => jump(history.index + 1),
    };
}

import { useMemo, useState } from 'react';
import { useHistory } from '@/hooks/useHistory';
import {
    copyPiece,
    fillMask,
    invertMask,
    maskBounds,
    rectMask,
    shapeMask,
    stamp,
    type Artwork,
    type Mask,
    type Piece,
    type Rect,
} from '@/lib/artwork';
import { canAddFrame, insertFrame, moveFrame, removeFrame, replaceFrame, withPace, type Film } from '@/lib/film';
import { msg } from '@/lib/i18n';
import { DEFAULT_OPTIONS, type ToolId, type ToolOptions } from './tools';

export interface Selection {
    mask: Mask;
    bounds: Rect;
}

/** A piece lifted off the drawing and not laid down yet. */
export interface Floating {
    /** The drawing without the piece. */
    base: Artwork;
    piece: Piece;
    x: number;
    y: number;
}

/** The film at one point of the history, and the frame that was being worked on. */
interface Snapshot extends Film {
    at: number;
}

const RECENT_COLOURS = 12;

/**
 * The state of the editor that is not about the screen: the film, its history, the frame being drawn, the
 * selection and the tools. Tools work on one frame at a time, which the rest of the editor sees as the drawing.
 */
export function useEditor(initial: Film) {
    const opened = useMemo<Snapshot>(() => ({ ...initial, at: 0 }), [initial]);
    const history = useHistory(opened, msg('Open'));
    const [saved, setSaved] = useState<Film>(opened);
    const [chosenFrame, setFrame] = useState(0);
    const film = history.present;
    const frame = Math.min(chosenFrame, film.frames.length - 1);
    const present = film.frames[frame];
    const [tool, pickTool] = useState<ToolId>('pencil');
    const [options, setOptions] = useState<ToolOptions>(DEFAULT_OPTIONS);
    const [primary, setPrimaryColour] = useState('#303648');
    const [secondary, setSecondary] = useState('#ffffff');
    const [recent, setRecent] = useState<string[]>([]);
    const [selection, setSelection] = useState<Selection | null>(null);
    const [floating, setFloating] = useState<Floating | null>(null);
    const [draft, setDraft] = useState<Artwork | null>(null);
    const [clipboard, setClipboard] = useState<Piece | null>(null);

    const settled = useMemo(
        () => (floating ? stamp(floating.base, floating.piece.art, floating.x, floating.y) : present),
        [floating, present],
    );
    /** The film as it would be saved right now. */
    const settledFilm = useMemo<Snapshot>(
        () => (floating ? { ...replaceFrame(film, frame, settled), at: frame } : film),
        [floating, film, frame, settled],
    );
    const mask = useMemo(
        () => (floating ? shapeMask(present, floating.piece, floating.x, floating.y) : (selection?.mask ?? null)),
        [floating, selection, present],
    );

    const selectMask = (next: Mask | null) => {
        const bounds = next && maskBounds(next, present.width);
        setSelection(next && bounds ? { mask: next, bounds } : null);
    };

    /** Records a new state of the frame being drawn. */
    const commit = (label: string, art: Artwork) => {
        history.commit(label, { ...replaceFrame(film, frame, art), at: frame });
    };

    /**
     * Lays the floating piece down, if there is one, and returns the drawing and selection to work on,
     * with the whole film as it then stands.
     */
    const settle = (): { art: Artwork; mask: Mask | null; film: Film } => {
        if (floating) {
            history.commit(msg('Move'), settledFilm);
            selectMask(mask);
            setFloating(null);
        }

        return { art: settled, mask, film: settledFilm };
    };

    /** Records a change to the frames themselves and moves to frame `at`. */
    const reel = (label: string, change: (film: Film) => Film, at: number) => {
        const next = change(settle().film);

        history.commit(label, { ...next, at });
        setFrame(at);
    };

    /** Steps to another point of the history, showing the frame that changed there. */
    const visit = (index: number, shown: number) => {
        const entry = history.entries[index];
        if (!entry) return;

        setFrame(history.entries[shown]?.state.at ?? entry.state.at);
        history.jump(index);
    };

    /** Records a change to the drawing; `change` receives the drawing and the selection. */
    const apply = (label: string, change: (art: Artwork, mask: Mask | null) => Artwork) => {
        if (floating) {
            selectMask(mask);
            setFloating(null);
        }
        commit(label, change(settled, mask));
    };

    /** Lifts the selection, or everything when nothing is selected, off the drawing. */
    const lift = (): Floating => {
        const art = present;
        const whole: Rect = { x: 0, y: 0, width: art.width, height: art.height };
        const lifted = selection ?? { mask: rectMask(art, whole), bounds: whole };

        return {
            base: fillMask(art, lifted.mask, null),
            piece: copyPiece(art, lifted.mask, lifted.bounds),
            x: lifted.bounds.x,
            y: lifted.bounds.y,
        };
    };

    const setPrimary = (colour: string) => {
        setPrimaryColour(colour);
        setRecent((colours) => [colour, ...colours.filter((other) => other !== colour)].slice(0, RECENT_COLOURS));
    };

    return {
        /** What the canvas shows: the stroke in progress, else the drawing with any floating piece on it. */
        art: draft ?? settled,
        /** The drawing as it would be saved right now. */
        settled,
        /** Every frame as it would be saved right now, and how long each is held. */
        film: settledFilm as Film,
        /** Which frame is being drawn. */
        frame,
        canAddFrame: canAddFrame(film),
        mask,
        selection,
        floating,
        history,
        tool,
        options,
        primary,
        secondary,
        recent,
        hasClipboard: clipboard !== null,
        isDirty: floating !== null || film !== saved,

        setDraft,
        setFloating,
        setSecondary,
        setPrimary,
        settle,
        apply,
        lift,
        commit,

        selectFrame: (index: number) => {
            if (index < 0 || index >= film.frames.length || index === frame) return;

            settle();
            setFrame(index);
        },
        /** Adds a copy of the frame being drawn right after it, to change into the next pose. */
        addFrame: () => {
            if (canAddFrame(film))
                reel(msg('New frame'), (current) => insertFrame(current, frame, current.frames[frame]), frame + 1);
        },
        removeFrame: () => {
            if (film.frames.length > 1)
                reel(msg('Delete frame'), (current) => removeFrame(current, frame), Math.max(0, frame - 1));
        },
        /** Swaps the frame being drawn with its neighbour, one step earlier or later. */
        moveFrame: (step: -1 | 1) => {
            const to = frame + step;
            if (to >= 0 && to < film.frames.length)
                reel(msg('Move frame'), (current) => moveFrame(current, frame, to), to);
        },
        /** Holds every frame for `millis`. */
        setPace: (millis: number) => {
            reel(msg('Speed'), (current) => withPace(current, millis), frame);
        },

        setTool: (next: ToolId) => {
            if (next !== 'move' && next !== 'hand' && next !== 'zoom') settle();
            pickTool(next);
        },
        setOption: <Key extends keyof ToolOptions>(key: Key, value: ToolOptions[Key]) => {
            setOptions((current) => ({ ...current, [key]: value }));
        },
        swapColours: () => {
            setPrimaryColour(secondary);
            setSecondary(primary);
        },

        select: selectMask,
        selectAll: () => {
            const { art } = settle();
            selectMask(rectMask(art, { x: 0, y: 0, width: art.width, height: art.height }));
        },
        deselect: () => {
            settle();
            setSelection(null);
        },
        invertSelection: () => {
            const current = settle();
            selectMask(current.mask ? invertMask(current.mask) : null);
        },

        copy: () => {
            const bounds = mask && maskBounds(mask, settled.width);
            if (mask && bounds) setClipboard(copyPiece(settled, mask, bounds));
        },
        cut: () => {
            const bounds = mask && maskBounds(mask, settled.width);
            if (!mask || !bounds) return;

            setClipboard(copyPiece(settled, mask, bounds));
            apply(msg('Cut'), (art, selected) => (selected ? fillMask(art, selected, null) : art));
        },
        paste: () => {
            if (!clipboard) return;

            const current = settle();
            const bounds = current.mask && maskBounds(current.mask, current.art.width);

            setFloating({ base: current.art, piece: clipboard, x: bounds?.x ?? 0, y: bounds?.y ?? 0 });
            pickTool('move');
        },
        clear: () => {
            apply(msg('Clear'), (art, selected) =>
                fillMask(art, selected ?? rectMask(art, { x: 0, y: 0, width: art.width, height: art.height }), null),
            );
        },
        /** Moves the selection, or everything, by whole pixels. */
        nudge: (dx: number, dy: number) => {
            const current = floating ?? lift();
            setFloating({ ...current, x: current.x + dx, y: current.y + dy });
        },
        /** Puts a lifted piece back where it came from, or drops a pasted one. */
        cancelFloating: () => {
            setFloating(null);
        },

        undo: () => {
            if (floating) setFloating(null);
            else visit(history.index - 1, history.index);
            setSelection(null);
        },
        redo: () => {
            if (floating) return;
            visit(history.index + 1, history.index + 1);
            setSelection(null);
        },
        jump: (index: number) => {
            setFloating(null);
            setSelection(null);
            visit(index, index);
        },
        /** Remembers `film` as what the server holds, so the editor knows when there is something to save. */
        markSaved: (film: Film) => {
            setSaved(film);
        },
    };
}

export type Editor = ReturnType<typeof useEditor>;

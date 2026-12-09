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

const RECENT_COLOURS = 12;

/** The state of the editor that is not about the screen: the drawing, its history, the selection and the tools. */
export function useEditor(initial: Artwork) {
    const history = useHistory(initial, 'Open');
    const [saved, setSaved] = useState(initial);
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
        () => (floating ? stamp(floating.base, floating.piece.art, floating.x, floating.y) : history.present),
        [floating, history.present],
    );
    const mask = useMemo(
        () =>
            floating ? shapeMask(history.present, floating.piece, floating.x, floating.y) : (selection?.mask ?? null),
        [floating, selection, history.present],
    );

    const selectMask = (next: Mask | null) => {
        const bounds = next && maskBounds(next, history.present.width);
        setSelection(next && bounds ? { mask: next, bounds } : null);
    };

    /** Lays the floating piece down, if there is one, and returns the drawing and selection to work on. */
    const settle = (): { art: Artwork; mask: Mask | null } => {
        if (floating) {
            history.commit('Move', settled);
            selectMask(mask);
            setFloating(null);
        }

        return { art: settled, mask };
    };

    /** Records a change to the drawing; `change` receives the drawing and the selection. */
    const apply = (label: string, change: (art: Artwork, mask: Mask | null) => Artwork) => {
        if (floating) {
            selectMask(mask);
            setFloating(null);
        }
        history.commit(label, change(settled, mask));
    };

    /** Lifts the selection, or everything when nothing is selected, off the drawing. */
    const lift = (): Floating => {
        const art = history.present;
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
        isDirty: floating !== null || history.present !== saved,

        setDraft,
        setFloating,
        setSecondary,
        setPrimary,
        settle,
        apply,
        lift,
        commit: history.commit,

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
            apply('Cut', (art, selected) => (selected ? fillMask(art, selected, null) : art));
        },
        paste: () => {
            if (!clipboard) return;

            const current = settle();
            const bounds = current.mask && maskBounds(current.mask, current.art.width);

            setFloating({ base: current.art, piece: clipboard, x: bounds?.x ?? 0, y: bounds?.y ?? 0 });
            pickTool('move');
        },
        clear: () => {
            apply('Clear', (art, selected) =>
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
            else history.undo();
            setSelection(null);
        },
        redo: () => {
            if (floating) return;
            history.redo();
            setSelection(null);
        },
        jump: (index: number) => {
            setFloating(null);
            setSelection(null);
            history.jump(index);
        },
        /** Remembers `art` as what the server holds, so the editor knows when there is something to save. */
        markSaved: (art: Artwork) => {
            setSaved(art);
        },
    };
}

export type Editor = ReturnType<typeof useEditor>;

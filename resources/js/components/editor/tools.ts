import type { IconName } from '@/components/Icon';

export type ToolId =
    | 'move'
    | 'marquee'
    | 'wand'
    | 'pencil'
    | 'eraser'
    | 'fill'
    | 'picker'
    | 'line'
    | 'rect'
    | 'ellipse'
    | 'shade'
    | 'hand'
    | 'zoom';

export interface Tool {
    id: ToolId;
    label: string;
    icon: IconName;
    /** The key that picks the tool. */
    key: string;
    /** What the tool does and what its modifiers change, shown in the options bar. */
    hint: string;
}

/** In the order the toolbar shows them; a gap follows each tool listed in `GROUP_ENDS`. */
export const TOOLS: Tool[] = [
    {
        id: 'move',
        label: 'Move',
        icon: 'move',
        key: 'v',
        hint: 'Drag to move the selection, or everything. Arrow keys nudge.',
    },
    {
        id: 'marquee',
        label: 'Marquee',
        icon: 'marquee',
        key: 'm',
        hint: 'Drag to select a rectangle. Click to deselect.',
    },
    { id: 'wand', label: 'Magic wand', icon: 'wand', key: 'w', hint: 'Click a colour to select the area it fills.' },
    {
        id: 'pencil',
        label: 'Pencil',
        icon: 'pencil',
        key: 'b',
        hint: 'Shift+click joins the last point with a line. Right button paints the second colour.',
    },
    { id: 'eraser', label: 'Eraser', icon: 'eraser', key: 'e', hint: 'Makes pixels see-through.' },
    {
        id: 'shade',
        label: 'Lighten / darken',
        icon: 'shade',
        key: 'd',
        hint: 'Shifts each pixel one shade. Right button does the opposite.',
    },
    { id: 'fill', label: 'Fill', icon: 'fill', key: 'g', hint: 'Fills an area of one colour.' },
    {
        id: 'picker',
        label: 'Eyedropper',
        icon: 'picker',
        key: 'i',
        hint: 'Picks a colour from the drawing. Hold Alt with any drawing tool for the same.',
    },
    { id: 'line', label: 'Line', icon: 'line', key: 'l', hint: 'Shift keeps it at 45° steps.' },
    { id: 'rect', label: 'Rectangle', icon: 'rect', key: 'u', hint: 'Shift makes a square.' },
    { id: 'ellipse', label: 'Ellipse', icon: 'ellipse', key: 'o', hint: 'Shift makes a circle.' },
    {
        id: 'hand',
        label: 'Hand',
        icon: 'hand',
        key: 'h',
        hint: 'Drag to move around. Holding Space does the same with any tool.',
    },
    {
        id: 'zoom',
        label: 'Zoom',
        icon: 'search',
        key: 'z',
        hint: 'Click to zoom in, Alt+click to zoom out. The wheel zooms too.',
    },
];

export const GROUP_ENDS: ToolId[] = ['wand', 'picker', 'ellipse'];

export function toolOf(id: ToolId): Tool {
    return TOOLS.find((tool) => tool.id === id) as Tool;
}

export interface ToolOptions {
    /** The side of the brush, in pixels. */
    size: number;
    /** Whether rectangles and ellipses are filled. */
    filled: boolean;
    /** Whether fill and the wand stop at other colours, or take the colour everywhere. */
    contiguous: boolean;
    mirrorX: boolean;
    mirrorY: boolean;
    pixelPerfect: boolean;
    /** Whether moving the whole drawing wraps it around the edges. */
    wrap: boolean;
}

export const DEFAULT_OPTIONS: ToolOptions = {
    size: 1,
    filled: false,
    contiguous: true,
    mirrorX: false,
    mirrorY: false,
    pixelPerfect: false,
    wrap: false,
};

export const MAX_BRUSH = 16;

/** Tools that paint while the pointer is dragged. */
export const DRAWING_TOOLS: ToolId[] = ['pencil', 'eraser', 'shade', 'line', 'rect', 'ellipse'];

/** What a finished gesture is called in the history. */
export const HISTORY_LABELS: Partial<Record<ToolId, string>> = {
    pencil: 'Pencil',
    eraser: 'Eraser',
    shade: 'Shade',
    fill: 'Fill',
    line: 'Line',
    rect: 'Rectangle',
    ellipse: 'Ellipse',
};

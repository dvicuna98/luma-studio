import type { IconName } from '@/components/Icon';
import { msg } from '@/lib/i18n';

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
    /** The English name, translated where it is shown. */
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
        label: msg('Move'),
        icon: 'move',
        key: 'v',
        hint: msg('Drag to move the selection, or everything. Arrow keys nudge.'),
    },
    {
        id: 'marquee',
        label: msg('Marquee'),
        icon: 'marquee',
        key: 'm',
        hint: msg('Drag to select a rectangle. Click to deselect.'),
    },
    {
        id: 'wand',
        label: msg('Magic wand'),
        icon: 'wand',
        key: 'w',
        hint: msg('Click a colour to select the area it fills.'),
    },
    {
        id: 'pencil',
        label: msg('Pencil'),
        icon: 'pencil',
        key: 'b',
        hint: msg('Shift+click joins the last point with a line. Right button paints the second colour.'),
    },
    { id: 'eraser', label: msg('Eraser'), icon: 'eraser', key: 'e', hint: msg('Makes pixels see-through.') },
    {
        id: 'shade',
        label: msg('Lighten / darken'),
        icon: 'shade',
        key: 'd',
        hint: msg('Shifts each pixel one shade. Right button does the opposite.'),
    },
    { id: 'fill', label: msg('Fill'), icon: 'fill', key: 'g', hint: msg('Fills an area of one colour.') },
    {
        id: 'picker',
        label: msg('Eyedropper'),
        icon: 'picker',
        key: 'i',
        hint: msg('Picks a colour from the drawing. Hold Alt with any drawing tool for the same.'),
    },
    { id: 'line', label: msg('Line'), icon: 'line', key: 'l', hint: msg('Shift keeps it at 45° steps.') },
    { id: 'rect', label: msg('Rectangle'), icon: 'rect', key: 'u', hint: msg('Shift makes a square.') },
    { id: 'ellipse', label: msg('Ellipse'), icon: 'ellipse', key: 'o', hint: msg('Shift makes a circle.') },
    {
        id: 'hand',
        label: msg('Hand'),
        icon: 'hand',
        key: 'h',
        hint: msg('Drag to move around. Holding Space does the same with any tool.'),
    },
    {
        id: 'zoom',
        label: msg('Zoom'),
        icon: 'search',
        key: 'z',
        hint: msg('Click to zoom in, Alt+click to zoom out. The wheel zooms too.'),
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

/** What a finished gesture is called in the history, in English, translated where the history is shown. */
export const HISTORY_LABELS: Partial<Record<ToolId, string>> = {
    pencil: msg('Pencil'),
    eraser: msg('Eraser'),
    shade: msg('Shade'),
    fill: msg('Fill'),
    line: msg('Line'),
    rect: msg('Rectangle'),
    ellipse: msg('Ellipse'),
};

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type PointerEvent, type Ref } from 'react';
import {
    at,
    inside,
    rectBetween,
    rectMask,
    region,
    toRgba,
    type Artwork,
    type Cell,
    type Mask,
    type Point,
} from '@/lib/artwork';
import { useTheme } from '@/hooks/useTheme';
import { clamp } from '@/lib/colour';
import { msg } from '@/lib/i18n';
import { applyGesture, snapSquare } from './stroke';
import { DRAWING_TOOLS, HISTORY_LABELS, type ToolId } from './tools';
import type { Editor, Floating } from './useEditor';

export interface StageView {
    grid: boolean;
    /** Repeats the drawing around itself, to check how it tiles. */
    tile: boolean;
    /** How strongly the launcher's own drawing shows over this one, from 0 to 1. */
    reference: number;
}

export interface StageHandle {
    zoomBy: (factor: number) => void;
    fit: () => void;
    actualSize: () => void;
}

interface Props {
    editor: Editor;
    view: StageView;
    /** The launcher's drawing of this sprite, when it has one. */
    reference: Artwork | null;
    /** The frame before the one being drawn, shown faintly under it; null when there is nothing to show. */
    onion: Artwork | null;
    readOnly: boolean;
    onHover: (point: Point | null) => void;
    onZoom: (zoom: number) => void;
    ref: Ref<StageHandle>;
}

interface Camera {
    /** Screen pixels per drawing pixel. */
    zoom: number;
    /** Where the drawing's top-left corner sits in the stage. */
    x: number;
    y: number;
}

type Drag =
    | { kind: 'paint'; tool: ToolId; base: Artwork; mask: Mask | null; path: Point[]; colour: Cell }
    | { kind: 'pan'; fromX: number; fromY: number; camera: Camera }
    | { kind: 'marquee'; from: Point }
    | { kind: 'move'; from: Point; floating: Floating }
    | { kind: 'pick'; secondary: boolean };

const MIN_ZOOM = 1;
const MAX_ZOOM = 64;
const MARGIN = 56;
const GRID_FROM_ZOOM = 6;

const bitmaps = new WeakMap<Artwork, HTMLCanvasElement>();

/** The drawing as a canvas of its own size, made once per drawing. */
/** How strongly the frame before shows through the see-through cells of the one being drawn. */
const ONION_ALPHA = 0.35;

function bitmapOf(art: Artwork): HTMLCanvasElement {
    let bitmap = bitmaps.get(art);

    if (!bitmap) {
        bitmap = document.createElement('canvas');
        bitmap.width = art.width;
        bitmap.height = art.height;
        bitmap.getContext('2d')?.putImageData(new ImageData(toRgba(art), art.width, art.height), 0, 0);
        bitmaps.set(art, bitmap);
    }

    return bitmap;
}

const outlines = new WeakMap<Mask, Path2D>();

/** The edge of a selection, in drawing pixels. */
function outlineOf(mask: Mask, width: number, height: number): Path2D {
    const cached = outlines.get(mask);
    if (cached) return cached;

    const path = new Path2D();
    {
        const selected = (x: number, y: number) =>
            x >= 0 && y >= 0 && x < width && y < height && mask[y * width + x] === 1;

        for (let y = 0; y < height; y++) {
            for (let x = 0; x < width; x++) {
                if (!selected(x, y)) continue;

                const edge = (fromX: number, fromY: number, toX: number, toY: number) => {
                    path.moveTo(fromX, fromY);
                    path.lineTo(toX, toY);
                };

                if (!selected(x, y - 1)) edge(x, y, x + 1, y);
                if (!selected(x, y + 1)) edge(x, y + 1, x + 1, y + 1);
                if (!selected(x - 1, y)) edge(x, y, x, y + 1);
                if (!selected(x + 1, y)) edge(x + 1, y, x + 1, y + 1);
            }
        }

        outlines.set(mask, path);
    }

    return path;
}

function chequers(canvasColour: string, checkColour: string): HTMLCanvasElement {
    const tile = document.createElement('canvas');
    tile.width = 16;
    tile.height = 16;

    const context = tile.getContext('2d') as CanvasRenderingContext2D;
    context.fillStyle = canvasColour;
    context.fillRect(0, 0, 16, 16);
    context.fillStyle = checkColour;
    context.fillRect(0, 0, 8, 8);
    context.fillRect(8, 8, 8, 8);

    return tile;
}

const CURSORS: Partial<Record<ToolId, string>> = { move: 'move', hand: 'grab', zoom: 'zoom-in', picker: 'copy' };

/** The canvas the drawing is edited on: it shows the drawing and turns the pointer into gestures. */
export default function Stage({ editor, view, reference, onion, readOnly, onHover, onZoom, ref }: Props) {
    const frame = useRef<HTMLDivElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const drag = useRef<Drag | null>(null);
    const lastPoint = useRef<Point | null>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });
    const [camera, setCamera] = useState<Camera>({ zoom: 8, x: 0, y: 0 });
    const [hover, setHover] = useState<Point | null>(null);
    const [marquee, setMarquee] = useState<[Point, Point] | null>(null);
    const [spaceHeld, setSpaceHeld] = useState(false);
    const [ants, setAnts] = useState(0);
    const { art, mask, tool, options } = editor;
    const fitted = useRef('');
    // The canvas takes its colours from the theme, so it is drawn again when the theme changes.
    const [theme] = useTheme();

    const fit = useCallback(() => {
        if (size.width === 0) return;

        const room = Math.min((size.width - MARGIN * 2) / art.width, (size.height - MARGIN * 2) / art.height);
        const zoom = clamp(room >= 1 ? Math.floor(room) : room, MIN_ZOOM, MAX_ZOOM);

        setCamera({ zoom, x: (size.width - art.width * zoom) / 2, y: (size.height - art.height * zoom) / 2 });
    }, [size, art.width, art.height]);

    const zoomAround = useCallback((factor: number, anchorX: number, anchorY: number) => {
        setCamera((current) => {
            const stepped = factor > 1 ? Math.ceil(current.zoom * factor) : Math.floor(current.zoom * factor);
            const zoom = clamp(stepped, MIN_ZOOM, MAX_ZOOM);
            const ratio = zoom / current.zoom;

            return { zoom, x: anchorX - (anchorX - current.x) * ratio, y: anchorY - (anchorY - current.y) * ratio };
        });
    }, []);

    useImperativeHandle(
        ref,
        () => ({
            zoomBy: (factor) => zoomAround(factor, size.width / 2, size.height / 2),
            fit,
            actualSize: () =>
                setCamera({ zoom: 1, x: (size.width - art.width) / 2, y: (size.height - art.height) / 2 }),
        }),
        [zoomAround, fit, size, art.width, art.height],
    );

    useEffect(() => {
        const element = frame.current;
        if (!element) return;

        const observer = new ResizeObserver(([entry]) => {
            setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
        });
        observer.observe(element);

        return () => observer.disconnect();
    }, []);

    // Fits the drawing once the stage knows its size, and again when another drawing is opened.
    useEffect(() => {
        const key = `${art.width}x${art.height}`;
        if (size.width > 0 && fitted.current !== key) {
            fitted.current = key;
            fit();
        }
    }, [size, art.width, art.height, fit]);

    useEffect(() => onZoom(camera.zoom), [camera.zoom, onZoom]);

    useEffect(() => {
        const element = frame.current;
        if (!element) return;

        const onWheel = (event: WheelEvent) => {
            event.preventDefault();
            const bounds = element.getBoundingClientRect();
            zoomAround(event.deltaY < 0 ? 1.25 : 0.8, event.clientX - bounds.left, event.clientY - bounds.top);
        };
        element.addEventListener('wheel', onWheel, { passive: false });

        return () => element.removeEventListener('wheel', onWheel);
    }, [zoomAround]);

    useEffect(() => {
        const isTyping = (target: EventTarget | null) =>
            target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement;
        const onDown = (event: KeyboardEvent) => {
            if (event.code === 'Space' && !isTyping(event.target)) {
                event.preventDefault();
                setSpaceHeld(true);
            }
        };
        const onUp = (event: KeyboardEvent) => {
            if (event.code === 'Space') setSpaceHeld(false);
        };

        window.addEventListener('keydown', onDown);
        window.addEventListener('keyup', onUp);

        return () => {
            window.removeEventListener('keydown', onDown);
            window.removeEventListener('keyup', onUp);
        };
    }, []);

    // The marching ants: the dashes of the selection's edge move while there is one.
    useEffect(() => {
        if (!mask && !marquee) return;

        const timer = window.setInterval(() => setAnts((offset) => (offset + 1) % 8), 110);

        return () => window.clearInterval(timer);
    }, [mask, marquee]);

    useEffect(() => {
        const element = canvas.current;
        const context = element?.getContext('2d');
        if (!element || !context || size.width === 0) return;

        const ratio = window.devicePixelRatio || 1;
        if (element.width !== Math.round(size.width * ratio) || element.height !== Math.round(size.height * ratio)) {
            element.width = Math.round(size.width * ratio);
            element.height = Math.round(size.height * ratio);
        }

        const style = getComputedStyle(element);
        const ink = style.getPropertyValue('--luma-ink').trim();
        const accent = style.getPropertyValue('--luma-accent').trim();
        const { zoom } = camera;
        const left = Math.round(camera.x);
        const top = Math.round(camera.y);
        const width = art.width * zoom;
        const height = art.height * zoom;
        const bitmap = bitmapOf(art);

        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, size.width, size.height);
        context.imageSmoothingEnabled = false;

        if (view.tile) {
            context.globalAlpha = 0.38;
            for (let row = -1; row <= 1; row++) {
                for (let column = -1; column <= 1; column++) {
                    if (row !== 0 || column !== 0)
                        context.drawImage(bitmap, left + column * width, top + row * height, width, height);
                }
            }
            context.globalAlpha = 1;
        }

        context.save();
        context.shadowColor = 'rgb(0 0 0 / 0.28)';
        context.shadowBlur = 24;
        context.shadowOffsetY = 8;
        context.fillStyle = style.getPropertyValue('--luma-canvas').trim();
        context.fillRect(left, top, width, height);
        context.restore();

        const pattern = context.createPattern(
            chequers(
                style.getPropertyValue('--luma-canvas').trim(),
                style.getPropertyValue('--luma-canvas-check').trim(),
            ),
            'repeat',
        );
        if (pattern) {
            context.save();
            context.translate(left, top);
            context.fillStyle = pattern;
            context.fillRect(0, 0, width, height);
            context.restore();
        }

        if (onion) {
            context.globalAlpha = ONION_ALPHA;
            context.drawImage(bitmapOf(onion), left, top, width, height);
            context.globalAlpha = 1;
        }

        context.drawImage(bitmap, left, top, width, height);

        if (reference && view.reference > 0) {
            context.globalAlpha = view.reference;
            context.drawImage(bitmapOf(reference), left, top, width, height);
            context.globalAlpha = 1;
        }

        if (view.grid && zoom >= GRID_FROM_ZOOM) {
            const firstColumn = Math.max(0, Math.floor(-left / zoom));
            const lastColumn = Math.min(art.width, Math.ceil((size.width - left) / zoom));
            const firstRow = Math.max(0, Math.floor(-top / zoom));
            const lastRow = Math.min(art.height, Math.ceil((size.height - top) / zoom));

            for (const strong of [false, true]) {
                context.beginPath();
                for (let column = firstColumn; column <= lastColumn; column++) {
                    if ((column % 8 === 0) !== strong) continue;
                    context.moveTo(left + column * zoom + 0.5, top);
                    context.lineTo(left + column * zoom + 0.5, top + height);
                }
                for (let row = firstRow; row <= lastRow; row++) {
                    if ((row % 8 === 0) !== strong) continue;
                    context.moveTo(left, top + row * zoom + 0.5);
                    context.lineTo(left + width, top + row * zoom + 0.5);
                }
                context.strokeStyle = ink;
                context.globalAlpha = strong ? 0.28 : 0.1;
                context.lineWidth = 1;
                context.stroke();
            }
            context.globalAlpha = 1;
        }

        if (options.mirrorX || options.mirrorY) {
            context.strokeStyle = accent;
            context.lineWidth = 1.5;
            context.setLineDash([6, 4]);
            context.beginPath();
            if (options.mirrorX) {
                context.moveTo(left + width / 2, top - 12);
                context.lineTo(left + width / 2, top + height + 12);
            }
            if (options.mirrorY) {
                context.moveTo(left - 12, top + height / 2);
                context.lineTo(left + width + 12, top + height / 2);
            }
            context.stroke();
            context.setLineDash([]);
        }

        const marchingStroke = (trace: () => void) => {
            context.lineWidth = 1;
            context.setLineDash([4, 4]);
            for (const [colour, offset] of [
                ['#ffffff', ants],
                ['#1b1d28', ants + 4],
            ] as const) {
                context.strokeStyle = colour;
                context.lineDashOffset = -offset;
                trace();
            }
            context.setLineDash([]);
        };

        if (mask) {
            const edge = outlineOf(mask, art.width, art.height);
            const scaled = new Path2D();
            scaled.addPath(edge, new DOMMatrix([zoom, 0, 0, zoom, left + 0.5, top + 0.5]));
            marchingStroke(() => context.stroke(scaled));
        }

        if (marquee) {
            const box = rectBetween(marquee[0], marquee[1]);
            marchingStroke(() =>
                context.strokeRect(
                    left + box.x * zoom + 0.5,
                    top + box.y * zoom + 0.5,
                    box.width * zoom,
                    box.height * zoom,
                ),
            );
        }

        if (hover && !readOnly && inside(art, hover[0], hover[1]) && drag.current?.kind !== 'pan') {
            const brush =
                tool === 'pencil' || tool === 'eraser' || tool === 'shade' || tool === 'line' || tool === 'rect'
                    ? options.size
                    : 1;
            const reach = Math.floor(brush / 2);

            context.lineWidth = 1;
            context.strokeStyle = '#ffffff';
            context.strokeRect(
                left + (hover[0] - reach) * zoom + 0.5,
                top + (hover[1] - reach) * zoom + 0.5,
                brush * zoom - 1,
                brush * zoom - 1,
            );
            context.strokeStyle = '#1b1d28';
            context.strokeRect(
                left + (hover[0] - reach) * zoom - 0.5,
                top + (hover[1] - reach) * zoom - 0.5,
                brush * zoom + 1,
                brush * zoom + 1,
            );
        }
    }, [art, mask, marquee, camera, size, view, reference, onion, hover, ants, options, tool, readOnly, theme]);

    const cellAt = (event: PointerEvent): Point => {
        const bounds = (frame.current as HTMLDivElement).getBoundingClientRect();

        return [
            Math.floor((event.clientX - bounds.left - Math.round(camera.x)) / camera.zoom),
            Math.floor((event.clientY - bounds.top - Math.round(camera.y)) / camera.zoom),
        ];
    };

    const pick = (point: Point, secondary: boolean) => {
        const colour = at(editor.settled, point[0], point[1]);
        if (colour === null) return;

        if (secondary) editor.setSecondary(colour);
        else editor.setPrimary(colour);
    };

    const paintWith = (current: Extract<Drag, { kind: 'paint' }>, constrain: boolean) =>
        applyGesture(current.base, {
            tool: current.tool,
            path: current.path,
            colour: current.colour,
            options,
            constrain,
            mask: current.mask,
        });

    const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button === 1 || spaceHeld || tool === 'hand') {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { kind: 'pan', fromX: event.clientX, fromY: event.clientY, camera };

            return;
        }
        if (event.button !== 0 && event.button !== 2) return;

        const point = cellAt(event);
        const secondary = event.button === 2;
        const bounds = event.currentTarget.getBoundingClientRect();

        if (tool === 'zoom') {
            zoomAround(event.altKey || secondary ? 0.5 : 2, event.clientX - bounds.left, event.clientY - bounds.top);

            return;
        }
        if (tool === 'picker' || (event.altKey && (DRAWING_TOOLS.includes(tool) || tool === 'fill'))) {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag.current = { kind: 'pick', secondary };
            pick(point, secondary);

            return;
        }
        if (readOnly) return;

        event.currentTarget.setPointerCapture(event.pointerId);

        if (tool === 'move') {
            const floating = editor.floating ?? editor.lift();
            editor.setFloating(floating);
            drag.current = { kind: 'move', from: point, floating };

            return;
        }
        if (tool === 'marquee') {
            editor.settle();
            drag.current = { kind: 'marquee', from: point };
            setMarquee([point, point]);

            return;
        }
        if (tool === 'wand') {
            const current = editor.settle();
            editor.select(
                inside(current.art, point[0], point[1])
                    ? region(current.art, point[0], point[1], options.contiguous)
                    : null,
            );

            return;
        }

        const { art: base, mask: selected } = editor.settle();
        const colour =
            tool === 'shade' ? (secondary ? null : editor.primary) : secondary ? editor.secondary : editor.primary;
        const joinsLast = event.shiftKey && lastPoint.current !== null && (tool === 'pencil' || tool === 'eraser');
        const current: Extract<Drag, { kind: 'paint' }> = {
            kind: 'paint',
            tool,
            base,
            mask: selected,
            colour,
            path: joinsLast ? [lastPoint.current as Point, point] : [point],
        };

        if (tool === 'fill') {
            editor.commit(msg('Fill'), paintWith(current, false));

            return;
        }

        drag.current = current;
        editor.setDraft(paintWith(current, event.shiftKey && !joinsLast));
    };

    const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
        const point = cellAt(event);
        const current = drag.current;

        if (hover?.[0] !== point[0] || hover?.[1] !== point[1]) {
            setHover(point);
            onHover(point);
        }
        if (!current) return;

        switch (current.kind) {
            case 'pan':
                setCamera({
                    ...current.camera,
                    x: current.camera.x + event.clientX - current.fromX,
                    y: current.camera.y + event.clientY - current.fromY,
                });
                break;
            case 'pick':
                pick(point, current.secondary);
                break;
            case 'move':
                editor.setFloating({
                    ...current.floating,
                    x: current.floating.x + point[0] - current.from[0],
                    y: current.floating.y + point[1] - current.from[1],
                });
                break;
            case 'marquee':
                setMarquee([current.from, event.shiftKey ? snapSquare(current.from, point) : point]);
                break;
            case 'paint': {
                const shape = current.tool === 'line' || current.tool === 'rect' || current.tool === 'ellipse';
                const last = current.path[current.path.length - 1];
                if (last[0] === point[0] && last[1] === point[1] && !shape) break;

                current.path = shape ? [current.path[0], point] : [...current.path, point];
                editor.setDraft(paintWith(current, event.shiftKey));
                break;
            }
        }
    };

    const onPointerUp = (event: PointerEvent<HTMLDivElement>) => {
        const current = drag.current;
        drag.current = null;
        if (!current) return;

        if (current.kind === 'paint') {
            editor.commit(HISTORY_LABELS[current.tool] ?? msg('Draw'), paintWith(current, event.shiftKey));
            editor.setDraft(null);
            lastPoint.current = current.path[current.path.length - 1];
        }
        if (current.kind === 'marquee' && marquee) {
            const [from, to] = marquee;
            const moved = from[0] !== to[0] || from[1] !== to[1];

            editor.select(moved ? rectMask(art, rectBetween(from, to)) : null);
            setMarquee(null);
        }
    };

    const cursor = spaceHeld ? 'grab' : (CURSORS[tool] ?? (readOnly ? 'default' : 'crosshair'));

    return (
        <div
            ref={frame}
            className="relative h-full w-full touch-none overflow-hidden select-none"
            style={{ cursor }}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={() => {
                setHover(null);
                onHover(null);
            }}
            onContextMenu={(event) => event.preventDefault()}
        >
            <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
        </div>
    );
}

import { Head, Link, router } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import FramesBar from '@/components/editor/FramesBar';
import { GlowPanel, IslandPreviewPanel } from '@/components/editor/LauncherPanels';
import ImportDialog from '@/components/editor/ImportDialog';
import MenuBar, { type Menu } from '@/components/editor/MenuBar';
import OptionsBar from '@/components/editor/OptionsBar';
import { ColourPanel, HistoryPanel, PreviewPanel, SwatchesPanel, ViewPanel } from '@/components/editor/panels';
import ShortcutsDialog from '@/components/editor/ShortcutsDialog';
import Stage, { type StageHandle } from '@/components/editor/Stage';
import Toolbar from '@/components/editor/Toolbar';
import { MAX_BRUSH, TOOLS } from '@/components/editor/tools';
import { useEditor } from '@/components/editor/useEditor';
import Icon from '@/components/Icon';
import { LanguageToggle, ThemeToggle, Toasts } from '@/components/Layout';
import TourHost, { TourButton } from '@/components/tour/TourHost';
import { Button, Chip, IconButton } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import {
    contentBounds,
    flip,
    mapCells,
    maskBounds,
    MAX_COLOURS,
    outline,
    replaceColour,
    rotateHalf,
    rotateQuarter,
    shift,
    toRgba,
    type Artwork,
    type Point,
} from '@/lib/artwork';
import { categoryLabel, filmOf, slotOf } from '@/lib/catalog';
import { clamp, shade } from '@/lib/colour';
import { coloursIn, decodeFilm, encodeFilm, replaceFrame, strip } from '@/lib/film';
import { msg } from '@/lib/i18n';
import type { PackSummary, Sprite } from '@/types';

interface Props {
    pack: PackSummary;
    sprite: Sprite;
    /** Every sprite of the pack, this one included, by name. */
    siblings: { id: number; name: string }[];
    editable: boolean;
    /** The pack's colours that stay bright at night. */
    glow_colours: string;
}

function downloadPng(art: Artwork, scale: number, name: string) {
    const source = document.createElement('canvas');
    source.width = art.width;
    source.height = art.height;
    source.getContext('2d')?.putImageData(new ImageData(toRgba(art), art.width, art.height), 0, 0);

    const target = document.createElement('canvas');
    target.width = art.width * scale;
    target.height = art.height * scale;

    const context = target.getContext('2d');
    if (!context) return;
    context.imageSmoothingEnabled = false;
    context.drawImage(source, 0, 0, target.width, target.height);

    target.toBlob((blob) => {
        if (!blob) return;

        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `${name}${scale > 1 ? `@${scale}x` : ''}.png`;
        link.click();
        URL.revokeObjectURL(link.href);
    });
}

export default function Edit(props: Props) {
    // Each sprite gets an editor of its own, so nothing of one drawing carries over to the next.
    return <Editor key={props.sprite.id} {...props} />;
}

function Editor({ pack, sprite, siblings, editable, glow_colours }: Props) {
    const { t, tn, tm } = useLanguage();
    const initial = useMemo(() => decodeFilm(sprite), [sprite]);
    const slot = slotOf(sprite.slot);
    // A launcher sprite goes by its slot's name, in the language in use; an item of one's own by the name it was given.
    const name = slot ? t(slot.label) : sprite.name;
    const original = useMemo(() => (slot ? filmOf(slot) : null), [slot]);
    const editor = useEditor(initial);
    const stage = useRef<StageHandle>(null);
    const [grid, setGrid] = useState(true);
    const [tile, setTile] = useState(false);
    const [reference, setReference] = useState(0);
    const [playing, setPlaying] = useState(true);
    const [onion, setOnion] = useState(false);
    const [zoom, setZoom] = useState(1);
    const [hover, setHover] = useState<Point | null>(null);
    const [saving, setSaving] = useState(false);
    const [problem, setProblem] = useState<string | null>(null);
    const [dialog, setDialog] = useState<'import' | 'shortcuts' | null>(null);

    const readOnly = !editable;
    const url = `/packs/${pack.id}/sprites/${sprite.id}`;
    const position = siblings.findIndex((sibling) => sibling.id === sprite.id);
    const previous = siblings[position - 1];
    const next = siblings[position + 1];
    const colourCount = useMemo(() => coloursIn(editor.film).length, [editor.film]);
    const frameCount = editor.film.frames.length;
    // A launcher sprite keeps the frames the launcher shows it in; an item of one's own takes what it is given.
    const fixedFrames = slot !== undefined;
    const originalFrame = original?.frames[editor.frame] ?? null;
    const onionFrame =
        onion && frameCount > 1 ? editor.film.frames[(editor.frame + frameCount - 1) % frameCount] : null;
    // What the preview plays: the film with the stroke in progress on the frame being drawn.
    const preview = useMemo(
        () => replaceFrame(editor.film, editor.frame, editor.art),
        [editor.film, editor.frame, editor.art],
    );
    const selectionBounds = editor.mask && maskBounds(editor.mask, sprite.width);

    const save = () => {
        if (readOnly || saving) return;
        if (colourCount > MAX_COLOURS)
            return setProblem(
                t('A sprite holds at most {max} colours; this one has {count}.', {
                    max: MAX_COLOURS,
                    count: colourCount,
                }),
            );

        const { film } = editor.settle();

        router.put(url, encodeFilm(film), {
            preserveScroll: true,
            preserveState: true,
            onStart: () => setSaving(true),
            onFinish: () => setSaving(false),
            onSuccess: () => {
                editor.markSaved(film);
                setProblem(null);
            },
            onError: (errors) =>
                setProblem(
                    errors.pixels ??
                        errors.palette ??
                        errors.frames ??
                        errors.holds ??
                        t('The drawing could not be saved.'),
                ),
        });
    };

    const centre = (art: Artwork) => {
        const bounds = contentBounds(art);
        if (!bounds) return art;

        return shift(
            art,
            Math.floor((art.width - bounds.width) / 2) - bounds.x,
            Math.floor((art.height - bounds.height) / 2) - bounds.y,
            false,
        );
    };
    const shadeAll = (steps: number) =>
        editor.apply(steps > 0 ? msg('Lighten') : msg('Darken'), (art, mask) =>
            mapCells(art, (cell, index) =>
                cell !== null && (mask === null || mask[index] === 1) ? shade(cell, steps) : cell,
            ),
        );

    const menus: Menu[] = [
        {
            label: t('File'),
            items: [
                { label: t('Save'), shortcut: 'Ctrl+S', disabled: readOnly || !editor.isDirty, run: save },
                { label: t('Import a picture…'), disabled: readOnly, run: () => setDialog('import') },
                null,
                { label: t('Download PNG'), run: () => downloadPng(editor.settled, 1, sprite.name) },
                { label: t('Download PNG, 8× larger'), run: () => downloadPng(editor.settled, 8, sprite.name) },
                {
                    label: t('Download every frame side by side'),
                    disabled: frameCount === 1,
                    run: () => downloadPng(strip(editor.film), 1, `${sprite.name}-frames`),
                },
                null,
                {
                    label:
                        frameCount > 1
                            ? t("Start this frame over from the launcher's")
                            : t("Start over from the launcher's drawing"),
                    disabled: readOnly || originalFrame === null,
                    run: () => originalFrame && editor.apply(msg("Launcher's drawing"), () => originalFrame),
                },
                { label: t('Back to the pack'), run: () => router.visit(`/packs/${pack.id}`) },
            ],
        },
        {
            label: t('Edit'),
            items: [
                {
                    label: t('Undo'),
                    shortcut: 'Ctrl+Z',
                    disabled: readOnly || (!editor.history.canUndo && !editor.floating),
                    run: editor.undo,
                },
                {
                    label: t('Redo'),
                    shortcut: 'Ctrl+Shift+Z',
                    disabled: readOnly || !editor.history.canRedo,
                    run: editor.redo,
                },
                null,
                { label: t('Cut'), shortcut: 'Ctrl+X', disabled: readOnly || !editor.mask, run: editor.cut },
                { label: t('Copy'), shortcut: 'Ctrl+C', disabled: !editor.mask, run: editor.copy },
                {
                    label: t('Paste'),
                    shortcut: 'Ctrl+V',
                    disabled: readOnly || !editor.hasClipboard,
                    run: editor.paste,
                },
                { label: t('Clear'), shortcut: 'Del', disabled: readOnly, run: editor.clear },
            ],
        },
        {
            label: t('Image'),
            items: [
                {
                    label: t('Flip left to right'),
                    disabled: readOnly,
                    run: () => editor.apply(msg('Flip'), (art) => flip(art, 'horizontal')),
                },
                {
                    label: t('Flip top to bottom'),
                    disabled: readOnly,
                    run: () => editor.apply(msg('Flip'), (art) => flip(art, 'vertical')),
                },
                { label: t('Turn 180°'), disabled: readOnly, run: () => editor.apply(msg('Turn'), rotateHalf) },
                {
                    label: t('Turn 90° (square sprites)'),
                    disabled: readOnly || sprite.width !== sprite.height,
                    run: () => editor.apply(msg('Turn'), rotateQuarter),
                },
                { label: t('Centre the drawing'), disabled: readOnly, run: () => editor.apply(msg('Centre'), centre) },
                null,
                {
                    label: t('Outline with the colour'),
                    disabled: readOnly,
                    run: () => editor.apply(msg('Outline'), (art) => outline(art, editor.primary)),
                },
                {
                    label: t('Replace the second colour with the first'),
                    disabled: readOnly,
                    run: () =>
                        editor.apply(msg('Replace colour'), (art, mask) =>
                            replaceColour(art, editor.secondary, editor.primary, mask),
                        ),
                },
                { label: t('Lighten'), disabled: readOnly, run: () => shadeAll(1) },
                { label: t('Darken'), disabled: readOnly, run: () => shadeAll(-1) },
            ],
        },
        {
            label: t('Frame'),
            items: [
                {
                    label: t('Frame before'),
                    shortcut: ',',
                    disabled: frameCount === 1,
                    run: () => editor.selectFrame((editor.frame + frameCount - 1) % frameCount),
                },
                {
                    label: t('Frame after'),
                    shortcut: '.',
                    disabled: frameCount === 1,
                    run: () => editor.selectFrame((editor.frame + 1) % frameCount),
                },
                null,
                {
                    label: t('Play the preview'),
                    shortcut: 'P',
                    checked: playing,
                    disabled: frameCount === 1,
                    run: () => setPlaying(!playing),
                },
                {
                    label: t('Onion skin'),
                    shortcut: 'Shift+O',
                    checked: onion,
                    disabled: frameCount === 1,
                    run: () => setOnion(!onion),
                },
                null,
                {
                    label: t('New frame from this one'),
                    disabled: readOnly || fixedFrames || !editor.canAddFrame,
                    run: editor.addFrame,
                },
                {
                    label: t('Move earlier'),
                    disabled: readOnly || fixedFrames || editor.frame === 0,
                    run: () => editor.moveFrame(-1),
                },
                {
                    label: t('Move later'),
                    disabled: readOnly || fixedFrames || editor.frame === frameCount - 1,
                    run: () => editor.moveFrame(1),
                },
                {
                    label: t('Delete frame'),
                    disabled: readOnly || fixedFrames || frameCount === 1,
                    run: editor.removeFrame,
                },
            ],
        },
        {
            label: t('Select'),
            items: [
                { label: t('All'), shortcut: 'Ctrl+A', disabled: readOnly, run: editor.selectAll },
                { label: t('Deselect'), shortcut: 'Ctrl+D', disabled: !editor.mask, run: editor.deselect },
                { label: t('Invert'), shortcut: 'Ctrl+Shift+I', disabled: !editor.mask, run: editor.invertSelection },
            ],
        },
        {
            label: t('View'),
            items: [
                { label: t('Zoom in'), shortcut: '+', run: () => stage.current?.zoomBy(1.5) },
                { label: t('Zoom out'), shortcut: '−', run: () => stage.current?.zoomBy(0.67) },
                { label: t('Fit the drawing'), shortcut: '0', run: () => stage.current?.fit() },
                { label: t('Real size'), shortcut: '1', run: () => stage.current?.actualSize() },
                null,
                { label: t('Pixel grid'), shortcut: 'Shift+G', checked: grid, run: () => setGrid(!grid) },
                { label: t('Repeat around (tiling)'), checked: tile, run: () => setTile(!tile) },
                null,
                { label: t('Keyboard shortcuts'), shortcut: '?', run: () => setDialog('shortcuts') },
            ],
        },
    ];

    const onKey = (event: KeyboardEvent) => {
        const target = event.target;
        const typing = target instanceof HTMLInputElement && target.type !== 'range' && target.type !== 'checkbox';
        const key = event.key.toLowerCase();
        const command = event.ctrlKey || event.metaKey;

        if (command && key === 's') {
            event.preventDefault();
            save();

            return;
        }
        if (typing || dialog !== null) return;

        if (command) {
            const actions: Record<string, () => void> = {
                z: event.shiftKey ? editor.redo : editor.undo,
                y: editor.redo,
                a: editor.selectAll,
                d: editor.deselect,
                i: event.shiftKey ? editor.invertSelection : () => {},
                c: editor.copy,
                x: editor.cut,
                v: editor.paste,
            };
            const action = actions[key];
            if (!action || (readOnly && key !== 'c')) return;

            event.preventDefault();
            action();

            return;
        }

        const arrows: Record<string, Point> = {
            arrowleft: [-1, 0],
            arrowright: [1, 0],
            arrowup: [0, -1],
            arrowdown: [0, 1],
        };
        const tool = TOOLS.find((candidate) => candidate.key === key);

        if (key === '?') setDialog('shortcuts');
        else if (key === '+' || key === '=') stage.current?.zoomBy(1.5);
        else if (key === '-') stage.current?.zoomBy(0.67);
        else if (key === '0') stage.current?.fit();
        else if (key === '1') stage.current?.actualSize();
        else if (key === 'g' && event.shiftKey) setGrid(!grid);
        else if (key === 'o' && event.shiftKey) setOnion(!onion);
        else if (key === 'p') setPlaying(!playing);
        else if (key === ',') editor.selectFrame((editor.frame + frameCount - 1) % frameCount);
        else if (key === '.') editor.selectFrame((editor.frame + 1) % frameCount);
        else if (key === 'x') editor.swapColours();
        else if (key === '[') editor.setOption('size', clamp(editor.options.size - 1, 1, MAX_BRUSH));
        else if (key === ']') editor.setOption('size', clamp(editor.options.size + 1, 1, MAX_BRUSH));
        else if (key === 'enter') editor.settle();
        else if (key === 'escape') {
            if (editor.floating) editor.cancelFloating();
            else editor.deselect();
        } else if (readOnly) {
            if (tool && (tool.id === 'hand' || tool.id === 'zoom' || tool.id === 'picker')) editor.setTool(tool.id);
        } else if ((key === 'delete' || key === 'backspace') && editor.mask) editor.clear();
        else if (arrows[key] && (editor.tool === 'move' || editor.mask)) {
            event.preventDefault();
            editor.nudge(arrows[key][0] * (event.shiftKey ? 8 : 1), arrows[key][1] * (event.shiftKey ? 8 : 1));
        } else if (tool) editor.setTool(tool.id);
    };

    // The listeners below are attached once and always call the latest handler.
    const leaveWarning = t('This drawing has changes that are not saved. Leave anyway?');
    const latest = useRef({ onKey, dirty: editor.isDirty, leaveWarning });
    latest.current = { onKey, dirty: editor.isDirty, leaveWarning };

    useEffect(() => {
        const handleKey = (event: KeyboardEvent) => latest.current.onKey(event);
        const warn = (event: BeforeUnloadEvent) => {
            if (latest.current.dirty) event.preventDefault();
        };
        const stopLeaving = router.on('before', (event) => {
            const leaving = event.detail.visit.method === 'get' && latest.current.dirty;
            if (leaving && !window.confirm(latest.current.leaveWarning)) event.preventDefault();
        });

        window.addEventListener('keydown', handleKey);
        window.addEventListener('beforeunload', warn);

        return () => {
            window.removeEventListener('keydown', handleKey);
            window.removeEventListener('beforeunload', warn);
            stopLeaving();
        };
    }, []);

    return (
        <div className="flex h-screen animate-fade flex-col gap-2.5 p-2.5">
            <Head title={`${name} · ${pack.name}`} />
            <Toasts />
            <TourHost />

            <header className="glass relative z-30 flex h-14 shrink-0 items-center gap-3 rounded-[18px]! px-3">
                <Link
                    href={`/packs/${pack.id}`}
                    title={t('Back to {name}', { name: pack.name })}
                    className="control size-9 shrink-0 rounded-[12px]!"
                >
                    <Icon name="back" size={17} />
                </Link>
                <div className="min-w-0 leading-tight">
                    <div className="truncate text-sm font-semibold">{name}</div>
                    <div className="truncate text-[11px] text-ink-soft">
                        {pack.name} · {t(categoryLabel(sprite.category))}
                    </div>
                </div>
                <Chip>
                    {sprite.width}×{sprite.height}
                    {frameCount > 1 && ` · ${tn(frameCount, '{count} frame', '{count} frames')}`}
                </Chip>

                <span className="mx-1 hidden h-6 w-px bg-ink/15 md:block" />
                <div className="hidden md:block" data-tour="editor-menus">
                    <MenuBar menus={menus} />
                </div>

                <div className="ml-auto flex items-center gap-2">
                    {siblings.length > 1 && (
                        <div className="hidden items-center gap-1 lg:flex">
                            {previous ? (
                                <Link
                                    href={`/packs/${pack.id}/sprites/${previous.id}`}
                                    title={t('Previous: {name}', { name: previous.name })}
                                    className="control control-flat size-8 rounded-[10px]!"
                                >
                                    <Icon name="back" size={15} />
                                </Link>
                            ) : (
                                <span className="size-8" />
                            )}
                            <span className="font-mono text-[11px] text-ink-soft">
                                {position + 1}/{siblings.length}
                            </span>
                            {next ? (
                                <Link
                                    href={`/packs/${pack.id}/sprites/${next.id}`}
                                    title={t('Next: {name}', { name: next.name })}
                                    className="control control-flat size-8 rounded-[10px]!"
                                >
                                    <Icon name="forward" size={15} />
                                </Link>
                            ) : (
                                <span className="size-8" />
                            )}
                        </div>
                    )}
                    {!readOnly && (
                        <>
                            <IconButton
                                icon="undo"
                                label={t('Undo (Ctrl+Z)')}
                                data-tour="editor-undo"
                                disabled={!editor.history.canUndo && !editor.floating}
                                onClick={editor.undo}
                            />
                            <IconButton
                                icon="redo"
                                label={t('Redo (Ctrl+Shift+Z)')}
                                disabled={!editor.history.canRedo}
                                onClick={editor.redo}
                            />
                            <IconButton
                                icon="image"
                                label={t('Import a picture')}
                                data-tour="editor-import"
                                onClick={() => setDialog('import')}
                            />
                        </>
                    )}
                    <IconButton
                        icon="keyboard"
                        label={t('Keyboard shortcuts (?)')}
                        onClick={() => setDialog('shortcuts')}
                    />
                    <TourButton />
                    <LanguageToggle />
                    <ThemeToggle />
                    {readOnly ? (
                        <Chip>{t('Read only')}</Chip>
                    ) : (
                        <Button
                            variant="accent"
                            data-tour="editor-save"
                            icon={editor.isDirty ? 'save' : 'check'}
                            disabled={!editor.isDirty || saving}
                            onClick={save}
                        >
                            {saving ? t('Saving…') : editor.isDirty ? t('Save') : t('Saved')}
                        </Button>
                    )}
                </div>
            </header>

            {!readOnly && <OptionsBar editor={editor} />}

            <div className="flex min-h-0 flex-1 gap-2.5">
                <Toolbar editor={editor} readOnly={readOnly} />

                <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    <div
                        data-tour="editor-stage"
                        className="groove relative min-h-0 min-w-0 flex-1 overflow-hidden rounded-[20px]!"
                    >
                        <Stage
                            ref={stage}
                            editor={editor}
                            view={{ grid, tile, reference }}
                            reference={originalFrame}
                            onion={onionFrame}
                            readOnly={readOnly}
                            onHover={setHover}
                            onZoom={setZoom}
                        />

                        {problem && (
                            <div className="glass absolute top-3 left-1/2 flex max-w-[90%] -translate-x-1/2 animate-toast items-center gap-2 rounded-full! px-4 py-2 text-sm text-bad">
                                <Icon name="alert" size={16} />
                                {tm(problem)}
                            </div>
                        )}

                        <div className="glass pointer-events-none absolute bottom-3 left-3 flex items-center gap-3 rounded-full! px-3.5 py-1.5 font-mono text-[11px] text-ink-soft">
                            <span className="w-14">{hover ? `${hover[0]}, ${hover[1]}` : '–, –'}</span>
                            {selectionBounds && (
                                <span className="text-accent">
                                    {t('{width}×{height} selected', {
                                        width: selectionBounds.width,
                                        height: selectionBounds.height,
                                    })}
                                </span>
                            )}
                            <span className={colourCount > MAX_COLOURS ? 'text-bad' : ''}>
                                {tn(colourCount, '{count} colour', '{count} colours')}
                            </span>
                        </div>

                        <div className="glass absolute right-3 bottom-3 flex items-center gap-1 rounded-full! p-1">
                            <button
                                type="button"
                                title={t('Zoom out (−)')}
                                className="control control-flat size-7 rounded-full!"
                                onClick={() => stage.current?.zoomBy(0.67)}
                            >
                                <Icon name="zoomOut" size={14} />
                            </button>
                            <button
                                type="button"
                                title={t('Fit the drawing (0)')}
                                className="w-14 text-center font-mono text-[11px] text-ink-soft hover:text-ink"
                                onClick={() => stage.current?.fit()}
                            >
                                {Math.round(zoom * 100)}%
                            </button>
                            <button
                                type="button"
                                title={t('Zoom in (+)')}
                                className="control control-flat size-7 rounded-full!"
                                onClick={() => stage.current?.zoomBy(1.5)}
                            >
                                <Icon name="zoomIn" size={14} />
                            </button>
                        </div>
                    </div>

                    {(frameCount > 1 || (!fixedFrames && !readOnly)) && (
                        <FramesBar
                            editor={editor}
                            readOnly={readOnly}
                            fixed={fixedFrames}
                            playing={playing}
                            onion={onion}
                            onPlaying={setPlaying}
                            onOnion={setOnion}
                        />
                    )}
                </div>

                <aside className="hidden w-72 shrink-0 space-y-2.5 overflow-y-auto pb-1 scroll-soft lg:block">
                    {!readOnly && <ColourPanel editor={editor} />}
                    {!readOnly && <SwatchesPanel editor={editor} />}
                    <PreviewPanel art={preview} original={original} frame={playing ? undefined : editor.frame} />
                    <IslandPreviewPanel
                        art={editor.art}
                        glow={glow_colours.split(',').filter(Boolean)}
                        startOn={sprite.look === 'snow' ? 'snow' : 'meadow'}
                    />
                    <GlowPanel
                        packId={pack.id}
                        colours={coloursIn(editor.film).map(({ colour }) => colour)}
                        glow={glow_colours.split(',').filter(Boolean)}
                        editable={editable}
                    />
                    <ViewPanel
                        grid={grid}
                        tile={tile}
                        reference={reference}
                        hasReference={originalFrame !== null}
                        onGrid={setGrid}
                        onTile={setTile}
                        onReference={setReference}
                    />
                    {!readOnly && <HistoryPanel editor={editor} />}
                </aside>
            </div>

            {dialog === 'shortcuts' && <ShortcutsDialog onClose={() => setDialog(null)} />}
            {dialog === 'import' && (
                <ImportDialog
                    width={sprite.width}
                    height={sprite.height}
                    onClose={() => setDialog(null)}
                    onApply={(art) => {
                        editor.apply(msg('Import picture'), () => art);
                        setDialog(null);
                    }}
                />
            )}
        </div>
    );
}

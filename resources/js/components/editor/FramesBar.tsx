import { useEffect, useState } from 'react';
import SpriteThumb from '@/components/SpriteThumb';
import { IconButton } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { usePlayback } from '@/hooks/usePlayback';
import { evenPace, MAX_FRAMES, MAX_HOLD, MIN_HOLD } from '@/lib/film';
import type { Editor } from './useEditor';

interface Props {
    editor: Editor;
    readOnly: boolean;
    /** Whether the launcher decides how many frames there are and how long each is held. */
    fixed: boolean;
    playing: boolean;
    onion: boolean;
    onPlaying: (playing: boolean) => void;
    onOnion: (onion: boolean) => void;
}

function seconds(millis: number): string {
    return `${Number((millis / 1000).toFixed(2))}s`;
}

/** The frames of the drawing in a row: pick the one to draw, watch them play, and add or drop frames. */
export default function FramesBar({ editor, readOnly, fixed, playing, onion, onPlaying, onOnion }: Props) {
    const { t } = useLanguage();
    const { film, frame } = editor;
    const count = film.frames.length;
    const moving = count > 1;
    const shown = usePlayback(film.holds, playing && moving);
    const pace = evenPace(film.holds);
    const [typed, setTyped] = useState(String(pace ?? ''));
    const canEdit = !readOnly && !fixed;

    useEffect(() => setTyped(String(pace ?? '')), [pace]);

    const setPace = () => {
        const millis = Number.parseInt(typed, 10);

        if (Number.isFinite(millis) && millis !== pace) editor.setPace(millis);
        else setTyped(String(pace ?? ''));
    };

    return (
        <div data-tour="editor-frames" className="glass flex shrink-0 items-center gap-3 rounded-[18px]! px-3 py-2">
            <IconButton
                icon={playing && moving ? 'pause' : 'play'}
                label={playing ? t('Pause the preview (P)') : t('Play the preview (P)')}
                size={32}
                disabled={!moving}
                pressed={playing && moving}
                onClick={() => onPlaying(!playing)}
            />

            <ol className="flex min-w-0 items-end gap-1.5 overflow-x-auto py-0.5 scroll-soft">
                {film.frames.map((art, index) => (
                    <li key={index} className="shrink-0 text-center">
                        <button
                            type="button"
                            title={
                                moving
                                    ? t('Frame {frame}, shown for {time}', {
                                          frame: index + 1,
                                          time: seconds(film.holds[index]),
                                      })
                                    : t('Frame {frame}', { frame: index + 1 })
                            }
                            aria-current={index === frame ? 'true' : undefined}
                            onClick={() => editor.selectFrame(index)}
                            className={`groove block rounded-[10px] p-1 transition-shadow ${
                                index === frame ? 'shadow-[0_0_0_2px_var(--luma-accent)]' : ''
                            } ${playing && moving && index === shown ? 'brightness-110' : ''}`}
                        >
                            <SpriteThumb art={art} box={44} backdrop />
                        </button>
                        <span
                            className={`mt-0.5 block font-mono text-[10px] ${
                                playing && moving && index === shown ? 'text-accent' : 'text-ink-soft'
                            }`}
                        >
                            {index + 1}
                            {moving && pace === null && ` · ${seconds(film.holds[index])}`}
                        </span>
                    </li>
                ))}
            </ol>

            {canEdit && (
                <div className="flex shrink-0 items-center gap-1">
                    <IconButton
                        icon="plus"
                        label={
                            editor.canAddFrame
                                ? t('New frame: a copy of this one, to change into the next pose')
                                : t('A sprite has at most {max} frames, and large ones fewer', { max: MAX_FRAMES })
                        }
                        size={32}
                        disabled={!editor.canAddFrame}
                        onClick={editor.addFrame}
                    />
                    <IconButton
                        icon="back"
                        label={t('Move this frame earlier')}
                        size={32}
                        disabled={frame === 0}
                        onClick={() => editor.moveFrame(-1)}
                    />
                    <IconButton
                        icon="forward"
                        label={t('Move this frame later')}
                        size={32}
                        disabled={frame === count - 1}
                        onClick={() => editor.moveFrame(1)}
                    />
                    <IconButton
                        icon="trash"
                        label={t('Delete this frame')}
                        size={32}
                        disabled={!moving}
                        onClick={editor.removeFrame}
                    />
                </div>
            )}

            <div className="ml-auto flex shrink-0 items-center gap-3">
                {moving && canEdit && (
                    <label className="flex items-center gap-1.5 text-[11px] text-ink-soft">
                        {t('Each frame')}
                        <input
                            type="number"
                            min={MIN_HOLD}
                            max={MAX_HOLD}
                            step={10}
                            value={typed}
                            placeholder={t('mixed')}
                            onChange={(event) => setTyped(event.target.value)}
                            onBlur={setPace}
                            onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
                            className="groove w-16 rounded-[8px] px-2 py-1 text-right font-mono text-[11px] text-ink"
                        />
                        ms
                    </label>
                )}
                {moving && !canEdit && (
                    <span className="hidden text-[11px] text-ink-soft sm:block">
                        {pace === null
                            ? t('Plays now and then, as in the launcher')
                            : t('{time} a frame', { time: seconds(pace) })}
                    </span>
                )}
                <IconButton
                    icon="layers"
                    label={t('Onion skin: see the frame before through this one (Shift+O)')}
                    size={32}
                    disabled={!moving}
                    pressed={onion && moving}
                    onClick={() => onOnion(!onion)}
                />
            </div>
        </div>
    );
}

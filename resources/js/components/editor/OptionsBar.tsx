import type { ReactNode } from 'react';
import Icon from '@/components/Icon';
import { Switch } from '@/components/ui';
import { MAX_BRUSH, toolOf, type ToolId } from './tools';
import type { Editor } from './useEditor';

const SIZED: ToolId[] = ['pencil', 'eraser', 'shade', 'line', 'rect'];
const MIRRORED: ToolId[] = ['pencil', 'eraser', 'shade', 'line', 'rect', 'ellipse'];

function Group({ children }: { children: ReactNode }) {
    return <div className="flex shrink-0 items-center gap-3 border-l border-ink/10 pl-4">{children}</div>;
}

/** The settings of the tool in use, in a strip above the canvas. */
export default function OptionsBar({ editor }: { editor: Editor }) {
    const { tool, options, setOption } = editor;
    const current = toolOf(tool);

    return (
        <div
            data-tour="editor-options"
            className="glass flex h-12 shrink-0 items-center gap-4 overflow-x-auto rounded-[16px]! px-4 scroll-soft"
        >
            <div className="flex shrink-0 items-center gap-2 text-sm font-medium text-accent">
                <Icon name={current.icon} size={17} />
                {current.label}
            </div>

            {SIZED.includes(tool) && (
                <Group>
                    <span className="text-xs font-medium text-ink-soft">Size</span>
                    <input
                        type="range"
                        className="slider w-28"
                        min={1}
                        max={MAX_BRUSH}
                        value={options.size}
                        onChange={(event) => setOption('size', Number(event.target.value))}
                        aria-label="Brush size"
                    />
                    <span className="w-9 font-mono text-xs">{options.size} px</span>
                </Group>
            )}

            {(tool === 'rect' || tool === 'ellipse') && (
                <Group>
                    <Switch label="Filled" checked={options.filled} onChange={(value) => setOption('filled', value)} />
                </Group>
            )}

            {(tool === 'fill' || tool === 'wand') && (
                <Group>
                    <Switch
                        label="Only touching pixels"
                        checked={options.contiguous}
                        onChange={(value) => setOption('contiguous', value)}
                    />
                </Group>
            )}

            {(tool === 'pencil' || tool === 'eraser') && (
                <Group>
                    <Switch
                        label="Pixel-perfect"
                        checked={options.pixelPerfect}
                        onChange={(value) => setOption('pixelPerfect', value)}
                    />
                </Group>
            )}

            {MIRRORED.includes(tool) && (
                <Group>
                    <span className="text-xs font-medium text-ink-soft">Mirror</span>
                    <button
                        type="button"
                        aria-pressed={options.mirrorX}
                        title="Mirror left and right"
                        onClick={() => setOption('mirrorX', !options.mirrorX)}
                        className="control size-8 rounded-[10px]!"
                    >
                        <Icon name="flipH" size={15} />
                    </button>
                    <button
                        type="button"
                        aria-pressed={options.mirrorY}
                        title="Mirror top and bottom"
                        onClick={() => setOption('mirrorY', !options.mirrorY)}
                        className="control size-8 rounded-[10px]!"
                    >
                        <Icon name="flipV" size={15} />
                    </button>
                </Group>
            )}

            <p className="ml-auto hidden shrink-0 pl-4 text-xs text-ink-soft xl:block">{current.hint}</p>
        </div>
    );
}

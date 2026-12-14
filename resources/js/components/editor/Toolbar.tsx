import { Fragment } from 'react';
import Icon from '@/components/Icon';
import { useLanguage } from '@/hooks/useLanguage';
import { GROUP_ENDS, TOOLS } from './tools';
import type { Editor } from './useEditor';

/** The column of tools, with the two colours in use below it. */
export default function Toolbar({ editor, readOnly }: { editor: Editor; readOnly: boolean }) {
    const { t } = useLanguage();
    const tools = readOnly
        ? TOOLS.filter((tool) => tool.id === 'hand' || tool.id === 'zoom' || tool.id === 'picker')
        : TOOLS;

    return (
        <aside
            data-tour="editor-tools"
            className="glass flex w-[58px] shrink-0 flex-col items-center gap-1.5 overflow-y-auto rounded-[20px]! p-2 scroll-soft"
        >
            {tools.map((tool) => (
                <Fragment key={tool.id}>
                    <button
                        type="button"
                        title={`${t(tool.label)} (${tool.key.toUpperCase()})`}
                        aria-label={t(tool.label)}
                        aria-pressed={editor.tool === tool.id}
                        onClick={() => editor.setTool(tool.id)}
                        className="control control-flat size-10 shrink-0 rounded-[12px]!"
                    >
                        <Icon name={tool.icon} size={19} />
                    </button>
                    {GROUP_ENDS.includes(tool.id) && <span className="my-0.5 h-px w-7 shrink-0 bg-ink/15" />}
                </Fragment>
            ))}

            <span className="my-0.5 h-px w-7 shrink-0 bg-ink/15" />

            <div className="relative mt-1 size-11 shrink-0">
                <span
                    title={t('Second colour {colour}', { colour: editor.secondary })}
                    className="absolute right-0 bottom-0 size-7 rounded-[8px] shadow-[inset_0_0_0_2px_var(--luma-card),0_0_0_1px_rgb(0_0_0/0.2)]"
                    style={{ background: editor.secondary }}
                />
                <span
                    title={t('Colour {colour}', { colour: editor.primary })}
                    className="absolute top-0 left-0 size-7 rounded-[8px] shadow-[inset_0_0_0_2px_var(--luma-card),0_0_0_1px_rgb(0_0_0/0.2)]"
                    style={{ background: editor.primary }}
                />
            </div>
            <button
                type="button"
                title={t('Swap colours (X)')}
                aria-label={t('Swap colours')}
                onClick={editor.swapColours}
                className="control control-flat size-8 shrink-0 rounded-[10px]!"
            >
                <Icon name="swap" size={15} />
            </button>
        </aside>
    );
}

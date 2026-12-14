import { Modal } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';
import { TOOLS } from './tools';

/** The editor's shortcuts by group, in English: where they are shown, titles, keys and actions go through `t()`. */
export const SHORTCUTS: { title: string; keys: [string, string][] }[] = [
    { title: msg('Tools'), keys: TOOLS.map((tool) => [tool.key.toUpperCase(), tool.label]) },
    {
        title: msg('Drawing'),
        keys: [
            [msg('[ and ]'), msg('Smaller and larger brush')],
            ['X', msg('Swap the two colours')],
            [msg('Alt + click'), msg('Pick a colour')],
            [msg('Right button'), msg('Paint with the second colour')],
            [msg('Shift + click'), msg('Line from the last point')],
            [msg('Shift + drag'), msg('Straight lines, squares and circles')],
        ],
    },
    {
        title: msg('Editing'),
        keys: [
            ['Ctrl + Z', msg('Undo')],
            ['Ctrl + Shift + Z', msg('Redo')],
            ['Ctrl + S', msg('Save')],
            ['Ctrl + A', msg('Select everything')],
            ['Ctrl + D', msg('Deselect')],
            ['Ctrl + Shift + I', msg('Invert the selection')],
            ['Ctrl + C / X / V', msg('Copy, cut and paste')],
            ['Delete', msg('Clear the selection')],
            [msg('Arrows'), msg('Move the selection by one pixel')],
            ['Enter / Esc', msg('Lay a moved piece down, or put it back')],
        ],
    },
    {
        title: msg('Frames'),
        keys: [
            [msg(', and .'), msg('The frame before and the one after')],
            ['P', msg('Play or pause the preview')],
            ['Shift + O', msg('Onion skin')],
        ],
    },
    {
        title: msg('View'),
        keys: [
            [msg('Wheel, + and −'), msg('Zoom')],
            ['0', msg('Fit the drawing')],
            ['1', msg('Real size')],
            [msg('Space + drag'), msg('Move around')],
            ['Shift + G', msg('Pixel grid')],
            ['?', msg('This list')],
        ],
    },
];

export default function ShortcutsDialog({ onClose }: { onClose: () => void }) {
    const { t } = useLanguage();

    return (
        <Modal title={t('Keyboard shortcuts')} onClose={onClose} width="max-w-3xl">
            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                {SHORTCUTS.map((group) => (
                    <section key={group.title}>
                        <h3 className="mb-2 text-xs font-semibold tracking-[0.12em] text-accent uppercase">
                            {t(group.title)}
                        </h3>
                        <dl className="space-y-1.5">
                            {group.keys.map(([keys, action]) => (
                                <div key={keys} className="flex items-center justify-between gap-4 text-sm">
                                    <dt className="text-ink-soft">{t(action)}</dt>
                                    <dd>
                                        <kbd className="groove rounded-[8px] px-2 py-0.5 font-mono text-[11px] whitespace-nowrap">
                                            {t(keys)}
                                        </kbd>
                                    </dd>
                                </div>
                            ))}
                        </dl>
                    </section>
                ))}
            </div>
        </Modal>
    );
}

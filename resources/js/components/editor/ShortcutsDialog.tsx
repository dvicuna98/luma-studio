import { Modal } from '@/components/ui';
import { TOOLS } from './tools';

export const SHORTCUTS: { title: string; keys: [string, string][] }[] = [
    { title: 'Tools', keys: TOOLS.map((tool) => [tool.key.toUpperCase(), tool.label]) },
    {
        title: 'Drawing',
        keys: [
            ['[ and ]', 'Smaller and larger brush'],
            ['X', 'Swap the two colours'],
            ['Alt + click', 'Pick a colour'],
            ['Right button', 'Paint with the second colour'],
            ['Shift + click', 'Line from the last point'],
            ['Shift + drag', 'Straight lines, squares and circles'],
        ],
    },
    {
        title: 'Editing',
        keys: [
            ['Ctrl + Z', 'Undo'],
            ['Ctrl + Shift + Z', 'Redo'],
            ['Ctrl + S', 'Save'],
            ['Ctrl + A', 'Select everything'],
            ['Ctrl + D', 'Deselect'],
            ['Ctrl + Shift + I', 'Invert the selection'],
            ['Ctrl + C / X / V', 'Copy, cut and paste'],
            ['Delete', 'Clear the selection'],
            ['Arrows', 'Move the selection by one pixel'],
            ['Enter / Esc', 'Lay a moved piece down, or put it back'],
        ],
    },
    {
        title: 'Frames',
        keys: [
            [', and .', 'The frame before and the one after'],
            ['P', 'Play or pause the preview'],
            ['Shift + O', 'Onion skin'],
        ],
    },
    {
        title: 'View',
        keys: [
            ['Wheel, + and −', 'Zoom'],
            ['0', 'Fit the drawing'],
            ['1', 'Real size'],
            ['Space + drag', 'Move around'],
            ['Shift + G', 'Pixel grid'],
            ['?', 'This list'],
        ],
    },
];

export default function ShortcutsDialog({ onClose }: { onClose: () => void }) {
    return (
        <Modal title="Keyboard shortcuts" onClose={onClose} width="max-w-3xl">
            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                {SHORTCUTS.map((group) => (
                    <section key={group.title}>
                        <h3 className="mb-2 text-xs font-semibold tracking-[0.12em] text-accent uppercase">
                            {group.title}
                        </h3>
                        <dl className="space-y-1.5">
                            {group.keys.map(([keys, action]) => (
                                <div key={keys} className="flex items-center justify-between gap-4 text-sm">
                                    <dt className="text-ink-soft">{action}</dt>
                                    <dd>
                                        <kbd className="groove rounded-[8px] px-2 py-0.5 font-mono text-[11px] whitespace-nowrap">
                                            {keys}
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

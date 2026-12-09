import { useEffect, useRef, useState } from 'react';

export interface MenuItem {
    label: string;
    shortcut?: string;
    disabled?: boolean;
    /** Shows a tick, for settings that are on. */
    checked?: boolean;
    run: () => void;
}

export interface Menu {
    label: string;
    /** `null` draws a line between groups of items. */
    items: (MenuItem | null)[];
}

/** File, Edit, Image… as in a desktop editor: click opens a menu, and moving along the bar switches it. */
export default function MenuBar({ menus }: { menus: Menu[] }) {
    const [open, setOpen] = useState<string | null>(null);
    const bar = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (open === null) return;

        const close = (event: MouseEvent | KeyboardEvent) => {
            if (event instanceof KeyboardEvent ? event.key === 'Escape' : !bar.current?.contains(event.target as Node))
                setOpen(null);
        };
        window.addEventListener('mousedown', close);
        window.addEventListener('keydown', close);

        return () => {
            window.removeEventListener('mousedown', close);
            window.removeEventListener('keydown', close);
        };
    }, [open]);

    return (
        <div ref={bar} className="flex items-center" role="menubar">
            {menus.map((menu) => (
                <div key={menu.label} className="relative">
                    <button
                        type="button"
                        role="menuitem"
                        aria-haspopup="true"
                        aria-expanded={open === menu.label}
                        onClick={() => setOpen(open === menu.label ? null : menu.label)}
                        onMouseEnter={() => open !== null && setOpen(menu.label)}
                        className={`rounded-[10px] px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                            open === menu.label ? 'groove text-accent' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
                        }`}
                    >
                        {menu.label}
                    </button>

                    {open === menu.label && (
                        <div
                            role="menu"
                            className="glass glass-thick absolute top-full left-0 z-50 mt-2 min-w-60 origin-top-left animate-pop rounded-[16px]! p-1.5"
                        >
                            {menu.items.map((item, index) =>
                                item === null ? (
                                    <div key={index} className="mx-2 my-1 h-px bg-ink/10" />
                                ) : (
                                    <button
                                        key={item.label}
                                        type="button"
                                        role="menuitem"
                                        disabled={item.disabled}
                                        onClick={() => {
                                            setOpen(null);
                                            item.run();
                                        }}
                                        className="flex w-full items-center gap-3 rounded-[10px] px-3 py-1.5 text-left text-[13px] transition-colors hover:bg-accent/15 disabled:opacity-40 disabled:hover:bg-transparent"
                                    >
                                        <span className="w-3 text-accent">{item.checked ? '✓' : ''}</span>
                                        <span className="flex-1">{item.label}</span>
                                        {item.shortcut && (
                                            <kbd className="font-mono text-[11px] text-ink-soft">{item.shortcut}</kbd>
                                        )}
                                    </button>
                                ),
                            )}
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

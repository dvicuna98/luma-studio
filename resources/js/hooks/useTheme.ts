import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const KEY = 'luma-theme';
const EVENT = 'luma-theme-change';

/** The light or dark mode in use, kept on the document so every page and canvas can read it. */
export function useTheme(): [Theme, () => void] {
    const [theme, setTheme] = useState<Theme>('light');

    useEffect(() => {
        const read = () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

        read();
        window.addEventListener(EVENT, read);

        return () => window.removeEventListener(EVENT, read);
    }, []);

    const toggle = () => {
        const next: Theme = theme === 'dark' ? 'light' : 'dark';

        document.documentElement.dataset.theme = next;
        localStorage.setItem(KEY, next);
        window.dispatchEvent(new Event(EVENT));
    };

    return [theme, toggle];
}

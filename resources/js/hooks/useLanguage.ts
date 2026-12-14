import { useCallback, useMemo, useSyncExternalStore } from 'react';
import {
    chooseLanguage,
    DEFAULT_LANGUAGE,
    translate,
    translateCount,
    translateMessage,
    type Catalog,
    type Language,
    type Values,
} from '@/lib/i18n';
import { timeAgo } from '@/lib/format';
import spanish from '@/lang/es';

const KEY = 'luma-language';

const CATALOGS: Record<Language, Catalog | null> = { en: null, es: spanish };

const listeners = new Set<() => void>();

/** The language the document is in, set before the first paint by the page shell. */
function current(): Language {
    if (typeof document === 'undefined') return DEFAULT_LANGUAGE;

    return chooseLanguage(document.documentElement.lang, []);
}

function subscribe(listener: () => void) {
    listeners.add(listener);

    return () => listeners.delete(listener);
}

/** Shows the studio in `language` from now on, and remembers it for the next visit. */
export function setLanguage(language: Language) {
    document.documentElement.lang = language;
    try {
        localStorage.setItem(KEY, language);
    } catch {
        // Storage can be switched off; the language then follows the browser on the next visit.
    }
    listeners.forEach((listener) => listener());
}

export interface Translator {
    language: Language;
    /** A phrase written in English, in the language in use. */
    t: (text: string, values?: Values) => string;
    /** The phrase for `count`: `one` for exactly one, `many` otherwise. Both get `{count}`. */
    tn: (count: number, one: string, many: string, values?: Values) => string;
    /** A finished phrase from the server, such as an error, in the language in use. */
    tm: (text: string) => string;
    /** A date in the way the language writes it. */
    date: (value: string | Date) => string;
    /** How long ago `value` was: "3 hours ago". */
    ago: (value: string) => string;
}

/** The language in use and what translates into it. Every component that shows words reads them through this. */
export function useLanguage(): Translator {
    const language = useSyncExternalStore(subscribe, current, () => DEFAULT_LANGUAGE);
    const catalog = CATALOGS[language];

    const t = useCallback((text: string, values?: Values) => translate(catalog, text, values), [catalog]);
    const tn = useCallback(
        (count: number, one: string, many: string, values?: Values) =>
            translateCount(catalog, count, one, many, values),
        [catalog],
    );
    const tm = useCallback((text: string) => translateMessage(catalog, text), [catalog]);
    const date = useCallback(
        (value: string | Date) => new Date(value).toLocaleDateString(language, { dateStyle: 'medium' }),
        [language],
    );

    const ago = useCallback((value: string) => timeAgo(value, language), [language]);

    return useMemo(() => ({ language, t, tn, tm, date, ago }), [language, t, tn, tm, date, ago]);
}

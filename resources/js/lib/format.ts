import type { Language } from './i18n';

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
];

/** "3 hours ago", measured from `now`, in the way `language` says it. */
export function timeAgo(date: string, language: Language = 'en', now: Date = new Date()): string {
    const seconds = Math.round((new Date(date).getTime() - now.getTime()) / 1000);
    const formatter = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });

    for (const [unit, size] of UNITS) {
        if (Math.abs(seconds) >= size) return formatter.format(Math.round(seconds / size), unit);
    }

    return formatter.format(0, 'second');
}

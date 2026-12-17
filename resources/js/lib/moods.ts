import { msg } from '@/lib/i18n';

/** What a phrase may be about and a landscape may suit, by the names the launcher knows them by. */
export const MOODS = [
    { value: 'longing', label: msg('Longing') },
    { value: 'bonds', label: msg('Bonds') },
    { value: 'loneliness', label: msg('Loneliness') },
    { value: 'courage', label: msg('Courage') },
    { value: 'selfDoubt', label: msg('Self-doubt') },
    { value: 'comparison', label: msg('Comparison') },
    { value: 'hurt', label: msg('Hurt') },
    { value: 'weariness', label: msg('Weariness') },
    { value: 'change', label: msg('Change') },
    { value: 'purpose', label: msg('Purpose') },
    { value: 'screen', label: msg('The screen') },
    { value: 'time', label: msg('Time') },
    { value: 'adventure', label: msg('Adventure') },
    { value: 'wonder', label: msg('Wonder') },
] as const;

export type Mood = (typeof MOODS)[number]['value'];

/** The English name of `mood`, to translate where it is shown. */
export function moodLabel(mood: string): string {
    return MOODS.find((entry) => entry.value === mood)?.label ?? mood;
}

/** The moods a landscape keeps, which the server writes separated by commas. */
export function moodsOf(list: string): Mood[] {
    const kept = list.split(',');

    return MOODS.map((mood) => mood.value).filter((mood) => kept.includes(mood));
}

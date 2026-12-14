/**
 * The studio's languages. English is written in place, in the code, and is the key of its own translation:
 * a catalog maps each English phrase to the phrase another language shows instead.
 */

export type Language = 'en' | 'es';

export const LANGUAGES: readonly { code: Language; name: string }[] = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Español' },
];

export const DEFAULT_LANGUAGE: Language = 'en';

/** What fills the `{name}` holes of a phrase. */
export type Values = Readonly<Record<string, string | number>>;

/** Every English phrase of the studio and what one language says instead. */
export type Catalog = Readonly<Record<string, string>>;

/**
 * Marks a phrase for translation where it is written, for phrases kept in data and translated where they are shown.
 * The catalog test reads these marks, so every marked phrase must have a translation.
 */
export function msg<T extends string>(text: T): T {
    return text;
}

/** Fills the `{name}` holes of a phrase. A hole with no value stays as it is written. */
export function interpolate(text: string, values?: Values): string {
    if (!values) return text;

    return text.replace(/\{(\w+)\}/g, (hole, name: string) => (name in values ? String(values[name]) : hole));
}

/** A phrase in the language of `catalog`, or the English one when the catalog does not have it. */
export function translate(catalog: Catalog | null, text: string, values?: Values): string {
    return interpolate(catalog?.[text] ?? text, values);
}

/** The phrase for `count`, of the two a language has: one, and more than one (or none). */
export function translateCount(
    catalog: Catalog | null,
    count: number,
    one: string,
    many: string,
    values?: Values,
): string {
    return translate(catalog, count === 1 ? one : many, { count, ...values });
}

interface Template {
    pattern: RegExp;
    holes: string[];
    translation: string;
    /** How much of the phrase is written out rather than filled in. */
    fixed: number;
}

const templates = new WeakMap<Catalog, Template[]>();

function templatesOf(catalog: Catalog): Template[] {
    let found = templates.get(catalog);
    if (found) return found;

    found = Object.entries(catalog)
        .filter(([english]) => /\{\w+\}/.test(english))
        .map(([english, translation]) => {
            const holes: string[] = [];
            const source = english
                .split(/(\{\w+\})/)
                .map((part) => {
                    const hole = /^\{(\w+)\}$/.exec(part);
                    if (!hole) return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

                    holes.push(hole[1]);

                    return '(.+?)';
                })
                .join('');

            return {
                pattern: new RegExp(`^${source}$`),
                holes,
                translation,
                fixed: english.replace(/\{\w+\}/g, '').length,
            };
        })
        // The phrase with the most fixed words is the closest fit, so a loose one such as "{a} of {b}" comes last.
        .sort((a, b) => b.fixed - a.fixed);
    templates.set(catalog, found);

    return found;
}

/**
 * A finished phrase from the server, such as a validation error, in the language of `catalog`.
 * The server writes English with its values already in place, so a phrase with holes is found by its shape.
 */
export function translateMessage(catalog: Catalog | null, text: string): string {
    if (!catalog) return text;
    if (text in catalog) return catalog[text];

    for (const template of templatesOf(catalog)) {
        const match = template.pattern.exec(text);
        if (!match) continue;

        const values = Object.fromEntries(template.holes.map((hole, index) => [hole, match[index + 1]]));

        return interpolate(template.translation, values);
    }

    return text;
}

/** The language to show: the one chosen before, else the first the browser asks for that the studio has. */
export function chooseLanguage(saved: string | null, preferred: readonly string[]): Language {
    const known = (code: string | null | undefined): Language | null => {
        const base = code?.toLowerCase().split('-')[0];

        return LANGUAGES.find((language) => language.code === base)?.code ?? null;
    };

    return known(saved) ?? preferred.map(known).find((language) => language !== null) ?? DEFAULT_LANGUAGE;
}

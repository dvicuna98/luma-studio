import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vite-plus/test';
import spanish from '@/lang/es';
import admin from '@/lang/es/admin';
import catalogNames from '@/lang/es/catalog';
import common from '@/lang/es/common';
import editor from '@/lang/es/editor';
import landing from '@/lang/es/landing';
import landscapes from '@/lang/es/landscapes';
import pack from '@/lang/es/pack';
import server from '@/lang/es/server';
import tours from '@/lang/es/tours';
import raw from '../../catalog/luma.json';
import { chooseLanguage, interpolate, translate, translateCount, translateMessage, type Catalog } from './i18n';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));

const catalog: Catalog = {
    Save: 'Guardar',
    '{count} sprite': '{count} sprite',
    '{count} sprites': '{count} sprites',
    'Frame {frame} of "{name}" is empty.': 'El fotograma {frame} de "{name}" está vacío.',
    'Each side must be between {min} and {max} pixels.': 'Cada lado debe medir entre {min} y {max} píxeles.',
};

describe('translating a phrase', () => {
    test('shows the translation, or the English phrase when there is none', () => {
        expect(translate(catalog, 'Save')).toBe('Guardar');
        expect(translate(catalog, 'Cancel')).toBe('Cancel');
        expect(translate(null, 'Save')).toBe('Save');
    });

    test('fills holes and leaves a hole without a value as written', () => {
        expect(interpolate('Delete "{name}"?', { name: 'Sky' })).toBe('Delete "Sky"?');
        expect(interpolate('{a} and {b}', { a: 1 })).toBe('1 and {b}');
    });

    test('picks one or many by the count', () => {
        expect(translateCount(catalog, 1, '{count} sprite', '{count} sprites')).toBe('1 sprite');
        expect(translateCount(catalog, 0, '{count} sprite', '{count} sprites')).toBe('0 sprites');
        expect(translateCount(catalog, 3, '{count} sprite', '{count} sprites')).toBe('3 sprites');
    });

    test('finds a finished server message by its shape and keeps its values', () => {
        expect(translateMessage(catalog, 'Frame 2 of "old tree" is empty.')).toBe(
            'El fotograma 2 de "old tree" está vacío.',
        );
        expect(translateMessage(catalog, 'Each side must be between 4 and 64 pixels.')).toBe(
            'Cada lado debe medir entre 4 y 64 píxeles.',
        );
        expect(translateMessage(catalog, 'Something new.')).toBe('Something new.');
        expect(translateMessage(null, 'Save')).toBe('Save');
    });

    test('takes the closest fit when a looser phrase also matches', () => {
        const loose: Catalog = { '{a} of {b}': '{a} de {b}', 'Frame {frame} of {name}': 'Fotograma {frame} de {name}' };

        expect(translateMessage(loose, 'Frame 2 of tree')).toBe('Fotograma 2 de tree');
        expect(translateMessage(loose, 'Leaves of tree')).toBe('Leaves de tree');
    });
});

describe('choosing the language', () => {
    test('keeps the one chosen before', () => {
        expect(chooseLanguage('es', ['en-US'])).toBe('es');
        expect(chooseLanguage('en', ['es-PE'])).toBe('en');
    });

    test('else takes the first the browser asks for that the studio has', () => {
        expect(chooseLanguage(null, ['es-PE', 'en'])).toBe('es');
        expect(chooseLanguage(null, ['fr-FR', 'es'])).toBe('es');
        expect(chooseLanguage('de', ['fr'])).toBe('en');
    });
});

/** Every file of `folder` whose name passes `keep`, walking into folders. */
function filesIn(folder: string, keep: (path: string) => boolean): string[] {
    return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
        const path = join(folder, entry.name);
        if (entry.isDirectory()) return filesIn(path, keep);

        return keep(path) ? [path] : [];
    });
}

const LITERAL = String.raw`'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)"`;

function unescape(text: string): string {
    return text.replace(/\\(.)/g, (_, character: string) => (character === 'n' ? '\n' : character));
}

/** The phrases the frontend gives `t`, `tn` and `msg`, with where each is written. */
function frontendPhrases(): Map<string, string> {
    const phrases = new Map<string, string>();
    const skip = ['vendor', 'lang', 'lib/i18n.ts', 'hooks/useLanguage.ts'];
    const files = filesIn(join(ROOT, 'resources/js'), (path) => {
        const where = relative(join(ROOT, 'resources/js'), path).replaceAll('\\', '/');

        return /\.tsx?$/.test(path) && !path.endsWith('.test.ts') && !skip.some((part) => where.startsWith(part));
    });

    for (const file of files) {
        const source = readFileSync(file, 'utf8');
        const where = relative(ROOT, file).replaceAll('\\', '/');
        const add = (text: string) => phrases.set(unescape(text), where);

        for (const match of source.matchAll(new RegExp(String.raw`\b(?:t|msg)\(\s*(?:${LITERAL})`, 'g')))
            add(match[1] ?? match[2]);
        for (const start of source.matchAll(/\btn\(/g)) {
            const call = source.slice(start.index, start.index + 400);
            const pair = new RegExp(String.raw`(?:${LITERAL})\s*,\s*(?:${LITERAL})`).exec(call);
            if (!pair) continue;

            add(pair[1] ?? pair[2]);
            add(pair[3] ?? pair[4]);
        }
    }

    return phrases;
}

/** Sentences the server sends people: validation errors, toasts and pack problems. */
function serverMessages(): Map<string, string> {
    const messages = new Map<string, string>();
    const files = filesIn(join(ROOT, 'src'), (path) => path.endsWith('.rs'));

    for (const file of files) {
        const source = readFileSync(file, 'utf8');
        const where = relative(ROOT, file).replaceAll('\\', '/');
        if (FOR_PROGRAMS.some((part) => where.startsWith(part))) continue;

        for (const match of source.matchAll(/(?<![\w#])"((?:\\.|[^"\\])*)"/g)) {
            const text = unescape(match[1]);
            if (/^["A-Z][^\n]* [^\n]*[.?!]$/.test(text) && !SERVER_ONLY.has(text)) messages.set(text, where);
        }
    }

    return messages;
}

/** Code that answers programs, not people in a browser: what it says is English for an assistant or a script to act on. */
const FOR_PROGRAMS = ['src/machines/', 'src/http/handlers/machines.rs'];

/** Sentences in the server's code that never reach a person in the browser: log lines, console output and the like. */
const SERVER_ONLY = new Set<string>([
    'FIREBASE_PROJECT_ID is not set, so nobody can sign in.',
    // What the `messages` console command tells the owner.
    'No open messages.',
]);

/** A phrase with each of its holes written `{}`, so `{frame}` in Rust and `{frame}` here compare whatever their names. */
function shape(text: string): string {
    return text.replace(/\{\w*\}/g, '{}');
}

function holes(text: string): string[] {
    return [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
}

describe('the Spanish catalog', () => {
    test('has every phrase the frontend shows', () => {
        const missing = [...frontendPhrases()]
            .filter(([phrase]) => !(phrase in spanish))
            .map(([phrase, where]) => `${where}: ${phrase}`);

        expect(missing).toEqual([]);
    });

    test('has every message the server sends', () => {
        const shapes = new Set(Object.keys(spanish).map(shape));
        const missing = [...serverMessages()]
            .filter(([message]) => !shapes.has(shape(message)))
            .map(([message, where]) => `${where}: ${message}`);

        expect(missing).toEqual([]);
    });

    test("has the name of every sprite and category of the launcher's catalog", () => {
        const { slots, categories } = raw as { slots: { label: string }[]; categories: { label: string }[] };
        const missing = [...slots, ...categories].map((entry) => entry.label).filter((label) => !(label in spanish));

        expect(missing).toEqual([]);
    });

    test('keeps the holes of every phrase', () => {
        const wrong = Object.entries(spanish)
            .filter(([english, translation]) => holes(english).join() !== holes(translation).join())
            .map(([english, translation]) => `${english} → ${translation}`);

        expect(wrong).toEqual([]);
    });

    test('gives a phrase the same translation in every part of the studio', () => {
        const parts: Record<string, Catalog> = {
            common,
            server,
            catalogNames,
            landing,
            tours,
            admin,
            editor,
            pack,
            landscapes,
        };
        const seen = new Map<string, { part: string; translation: string }>();
        const clashes: string[] = [];

        for (const [part, entries] of Object.entries(parts)) {
            for (const [english, translation] of Object.entries(entries)) {
                const before = seen.get(english);
                if (before && before.translation !== translation)
                    clashes.push(`${english}: ${before.part} "${before.translation}", ${part} "${translation}"`);
                seen.set(english, { part, translation });
            }
        }

        expect(clashes).toEqual([]);
    });

    test('translates every phrase it holds', () => {
        expect(Object.entries(spanish).filter(([, translation]) => translation.trim() === '')).toEqual([]);
    });
});

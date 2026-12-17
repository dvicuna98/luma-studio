import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import { Button, Card, Chip, Field } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { moodLabel, MOODS } from '@/lib/moods';
import type { PackLandscape, PackSummary, PackThought } from '@/types';

/** The longest phrase the launcher has room for. */
const LONGEST = 80;

interface Props {
    pack: PackSummary;
    thoughts: PackThought[];
    /** The landscapes a phrase can be written for. */
    landscapes: PackLandscape[];
    /** The only landscape to write for, by its key: the one whose page this is. */
    only?: PackLandscape;
    editable: boolean;
    /** Called with a phrase to try in the preview. */
    onTry?: (text: string) => void;
}

function PhraseForm({
    pack,
    thought,
    landscapes,
    only,
    onDone,
}: Pick<Props, 'pack' | 'landscapes' | 'only'> & { thought?: PackThought; onDone?: () => void }) {
    const { t, tm, language } = useLanguage();
    const nameOf = (landscape: PackLandscape) => landscape.names[language] ?? landscape.names.en;
    const form = useForm({
        mood: thought?.mood ?? only?.moods.split(',')[0] ?? '',
        text: thought?.texts.en ?? '',
        text_es: thought?.texts.es ?? '',
        landscape: thought ? (thought.landscape ?? '') : (only?.key ?? ''),
    });
    const counted = (text: string) => t('{count} of {most}', { count: text.length, most: LONGEST });

    return (
        <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(event) => {
                event.preventDefault();
                const options = {
                    preserveScroll: true,
                    preserveState: true,
                    onSuccess: () => {
                        if (thought) onDone?.();
                        else form.setData((data) => ({ ...data, text: '', text_es: '' }));
                    },
                };
                if (thought) form.put(`/packs/${pack.id}/thoughts/${thought.id}`, options);
                else form.post(`/packs/${pack.id}/thoughts`, options);
            }}
        >
            <Field
                label={t('Phrase in English')}
                maxLength={LONGEST}
                value={form.data.text}
                onChange={(event) => form.setData('text', event.target.value)}
                error={form.errors.text}
                hint={counted(form.data.text)}
            />
            <Field
                label={t('Phrase in Spanish (optional)')}
                maxLength={LONGEST}
                value={form.data.text_es}
                onChange={(event) => form.setData('text_es', event.target.value)}
                error={form.errors.text_es}
                hint={counted(form.data.text_es)}
            />
            <label className="block text-xs font-medium text-ink-soft">
                {t('What it is about')}
                <select
                    className="field mt-1.5"
                    value={form.data.mood}
                    onChange={(event) => form.setData('mood', event.target.value)}
                >
                    <option value="" disabled>
                        {t('Choose a mood')}
                    </option>
                    {MOODS.map((mood) => (
                        <option key={mood.value} value={mood.value}>
                            {t(mood.label)}
                        </option>
                    ))}
                </select>
                {form.errors.mood && <span className="mt-1 block text-bad">{tm(form.errors.mood)}</span>}
            </label>
            <label className="block text-xs font-medium text-ink-soft">
                {t('Where it is said')}
                <select
                    className="field mt-1.5"
                    value={form.data.landscape}
                    onChange={(event) => form.setData('landscape', event.target.value)}
                >
                    <option value="">{t('Before any landscape of its mood')}</option>
                    {(only ? [only] : landscapes).map((landscape) => (
                        <option key={landscape.id} value={landscape.key}>
                            {t('Only before "{name}"', { name: nameOf(landscape) })}
                        </option>
                    ))}
                </select>
                {form.errors.landscape && <span className="mt-1 block text-bad">{tm(form.errors.landscape)}</span>}
            </label>
            <div className="flex justify-end gap-2 sm:col-span-2">
                {thought && <Button onClick={onDone}>{t('Cancel')}</Button>}
                <Button
                    type="submit"
                    variant="accent"
                    icon={thought ? 'check' : 'plus'}
                    disabled={form.processing || !form.data.mood || !form.data.text.trim()}
                >
                    {thought ? t('Save') : t('Add the phrase')}
                </Button>
            </div>
        </form>
    );
}

/** The pack's phrases: what whoever sits before a landscape says, each about a mood. */
export default function Phrases({ pack, thoughts, landscapes, only, editable, onTry }: Props) {
    const { t, language } = useLanguage();
    const [editing, setEditing] = useState<number | null>(null);
    const placeOf = (thought: PackThought) => {
        const landscape = landscapes.find((each) => each.key === thought.landscape);
        return landscape ? (landscape.names[language] ?? landscape.names.en) : t('Any landscape of its mood');
    };
    const shown = only ? thoughts.filter((thought) => thought.landscape === only.key) : thoughts;

    return (
        <Card>
            <div data-tour="phrases">
                <h3 className="text-lg font-medium">{only ? t('Phrases of this landscape') : t('Phrases')}</h3>
                <p className="mt-1 text-sm text-ink-soft">
                    {only
                        ? t(
                              'Someone who keeps this landscape for good reads only these, one a day. Seven make a week without repeating; with none, they read any phrase of its moods.',
                          )
                        : t(
                              "Each day says one phrase, and the landscape of its mood goes behind it. Yours take turns with the launcher's own.",
                          )}
                </p>
                {editable && (
                    <div className="mt-4">
                        <PhraseForm key={only?.key ?? 'any'} pack={pack} landscapes={landscapes} only={only} />
                    </div>
                )}
            </div>
            {shown.length > 0 && (
                <ul className="mt-5 space-y-2">
                    {shown.map((thought) => (
                        <li key={thought.id} className="soft-sm p-3 text-sm">
                            {editing === thought.id ? (
                                <PhraseForm
                                    pack={pack}
                                    thought={thought}
                                    landscapes={landscapes}
                                    only={only}
                                    onDone={() => setEditing(null)}
                                />
                            ) : (
                                <div className="flex flex-wrap items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p>{thought.texts[language] ?? thought.texts.en}</p>
                                        {thought.texts.es && (
                                            <p className="text-xs text-ink-soft">
                                                {language === 'es' ? thought.texts.en : thought.texts.es}
                                            </p>
                                        )}
                                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                                            <Chip>{t(moodLabel(thought.mood))}</Chip>
                                            {!only && <Chip>{placeOf(thought)}</Chip>}
                                        </div>
                                    </div>
                                    <div className="flex gap-3 text-xs">
                                        {onTry && (
                                            <button
                                                type="button"
                                                className="font-medium text-accent hover:underline"
                                                onClick={() => onTry(thought.texts[language] ?? thought.texts.en)}
                                            >
                                                {t('Read it there')}
                                            </button>
                                        )}
                                        {editable && (
                                            <>
                                                <button
                                                    type="button"
                                                    className="font-medium text-accent hover:underline"
                                                    onClick={() => setEditing(thought.id)}
                                                >
                                                    {t('Edit')}
                                                </button>
                                                <button
                                                    type="button"
                                                    className="text-ink-soft hover:text-bad"
                                                    onClick={() => {
                                                        if (window.confirm(t('Remove this phrase?')))
                                                            router.delete(`/packs/${pack.id}/thoughts/${thought.id}`, {
                                                                preserveScroll: true,
                                                                preserveState: true,
                                                            });
                                                    }}
                                                >
                                                    {t('Remove')}
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </Card>
    );
}

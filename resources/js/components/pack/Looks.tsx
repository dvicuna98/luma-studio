import { router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import Pictures, { PictureSelect } from '@/components/pack/Pictures';
import { Button, Card, EmptyState, Field, Segmented } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { slots } from '@/lib/catalog';
import { msg } from '@/lib/i18n';
import type { PackContent, PackLook, PackSummary, Sprite } from '@/types';

/** The colours of the ground a look may set, with what each is, as the launcher names them. */
const GROUND: { role: string; label: string; meadow: string }[] = [
    { role: 'grass', label: msg('Grass'), meadow: '#7fae42' },
    { role: 'grassDark', label: msg('Grass in shade'), meadow: '#5f8f36' },
    { role: 'grassLight', label: msg('Grass in sun'), meadow: '#9cc656' },
    { role: 'grassEdge', label: msg('Edge of the grass'), meadow: '#4e7b2f' },
    { role: 'soil', label: msg('Soil'), meadow: '#c58848' },
    { role: 'soilDark', label: msg('Soil in shade'), meadow: '#9f6a39' },
    { role: 'path', label: msg('Path'), meadow: '#d6a058' },
    { role: 'pathDark', label: msg('Path in shade'), meadow: '#b98444' },
];

/** The launcher's own look a drawing can be made for besides the pack's, by its key. */
const SNOW = msg('snow');

interface LookData {
    key: string;
    name: string;
    name_es: string;
    base: 'meadow' | 'snow';
    ground: Record<string, string>;
    wallpaper: string | null;
}

function dataOf(look: PackLook | null): LookData {
    return {
        key: look?.key ?? '',
        name: look?.names.en ?? '',
        name_es: look?.names.es ?? '',
        base: look?.base ?? 'meadow',
        ground: look?.ground ?? {},
        wallpaper: look?.wallpaper ?? null,
    };
}

function LookForm({
    pack,
    content,
    look,
    onDone,
}: {
    pack: PackSummary;
    content: PackContent;
    look: PackLook | null;
    onDone: () => void;
}) {
    const { t, tm } = useLanguage();
    const form = useForm(dataOf(look));
    const submit = () => {
        const ground = Object.entries(form.data.ground)
            .map(([role, colour]) => `${role}=${colour}`)
            .join(',');
        form.transform((data) => ({ ...data, ground, wallpaper: data.wallpaper ?? '' }));
        const options = { preserveScroll: true, onSuccess: onDone };
        if (look) form.put(`/packs/${pack.id}/looks/${look.id}`, options);
        else form.post(`/packs/${pack.id}/looks`, options);
    };

    return (
        <form
            className="mt-4 grid gap-4 sm:grid-cols-2"
            onSubmit={(event) => {
                event.preventDefault();
                submit();
            }}
        >
            <Field
                label={t('Key')}
                maxLength={24}
                placeholder="autumn"
                disabled={look !== null}
                value={form.data.key}
                onChange={(event) => form.setData('key', event.target.value)}
                error={form.errors.key}
                hint={t('Lower-case letters, numbers and hyphens. It names the look inside the launcher.')}
            />
            <div>
                <span className="mb-1.5 block text-xs font-medium text-ink-soft">{t('Behaves like')}</span>
                <Segmented
                    label={t('Behaves like')}
                    size="sm"
                    value={form.data.base}
                    onChange={(base) => form.setData('base', base)}
                    options={[
                        { value: 'meadow', label: t('Meadow') },
                        { value: 'snow', label: t('Snow (swept paths, snowy caps)') },
                    ]}
                />
            </div>
            <Field
                label={t('Name (English)')}
                maxLength={24}
                value={form.data.name}
                onChange={(event) => form.setData('name', event.target.value)}
                error={form.errors.name}
            />
            <Field
                label={t('Name (Spanish, optional)')}
                maxLength={24}
                value={form.data.name_es}
                onChange={(event) => form.setData('name_es', event.target.value)}
                error={form.errors.name_es}
            />
            <div className="sm:col-span-2">
                <span className="mb-1.5 block text-xs font-medium text-ink-soft">
                    {t('Colours of the ground (leave any as the base has it)')}
                </span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {GROUND.map(({ role, label, meadow }) => {
                        const value = form.data.ground[role];
                        return (
                            <label key={role} className="soft flex items-center gap-2 p-2 text-xs">
                                <input
                                    type="color"
                                    value={value ?? meadow}
                                    aria-label={t(label)}
                                    onChange={(event) =>
                                        form.setData('ground', { ...form.data.ground, [role]: event.target.value })
                                    }
                                />
                                <span className="flex-1">{t(label)}</span>
                                {value && (
                                    <button
                                        type="button"
                                        className="text-ink-soft hover:text-bad"
                                        onClick={() => {
                                            const { [role]: _, ...rest } = form.data.ground;
                                            form.setData('ground', rest);
                                        }}
                                    >
                                        ×
                                    </button>
                                )}
                            </label>
                        );
                    })}
                </div>
                {form.errors.ground && <span className="mt-1 block text-xs text-bad">{tm(form.errors.ground)}</span>}
            </div>
            <PictureSelect
                label={t('Wallpaper on the immersive theme (optional)')}
                pictures={content.pictures}
                value={form.data.wallpaper}
                onChange={(path) => form.setData('wallpaper', path)}
                error={form.errors.wallpaper}
            />
            <div className="flex items-end justify-end gap-3">
                <Button onClick={onDone}>{t('Cancel')}</Button>
                <Button type="submit" variant="accent" disabled={form.processing}>
                    {look ? t('Save') : t('Add look')}
                </Button>
            </div>
        </form>
    );
}

/** Redraws a launcher sprite for one look: winter, or one of the pack's own looks. */
function RedrawForLook({ pack, looks, sprites }: { pack: PackSummary; looks: string[]; sprites: Sprite[] }) {
    const { t } = useLanguage();
    const [slot, setSlot] = useState(slots[0]?.key ?? '');
    const [look, setLook] = useState(looks[0] ?? 'snow');
    const taken = sprites.some((sprite) => sprite.slot === slot && sprite.look === look);

    return (
        <Card>
            <h3 className="text-lg font-medium">{t('A drawing for one look')}</h3>
            <p className="mt-1 text-sm text-ink-soft">
                {t(
                    "The launcher lays snow on its own sprites in winter; a drawing for “snow” replaces that. A drawing for one of the pack's looks shows only while the island wears it.",
                )}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                <label className="block text-xs font-medium text-ink-soft">
                    {t('Sprite')}
                    <select className="field mt-1.5" value={slot} onChange={(event) => setSlot(event.target.value)}>
                        {slots.map((option) => (
                            <option key={option.key} value={option.key}>
                                {t(option.label)}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="block text-xs font-medium text-ink-soft">
                    {t('Look')}
                    <select className="field mt-1.5" value={look} onChange={(event) => setLook(event.target.value)}>
                        {['snow', ...looks].map((option) => (
                            <option key={option} value={option}>
                                {option === 'snow' ? t(SNOW) : option}
                            </option>
                        ))}
                    </select>
                </label>
                <Button
                    icon="pencil"
                    disabled={taken}
                    onClick={() => router.post(`/packs/${pack.id}/sprites`, { slot, look })}
                >
                    {taken ? t('In the pack') : t('Redraw')}
                </Button>
            </div>
        </Card>
    );
}

export default function Looks({
    pack,
    content,
    sprites,
    editable,
}: {
    pack: PackSummary;
    content: PackContent;
    sprites: Sprite[];
    editable: boolean;
}) {
    const { t } = useLanguage();
    const [editing, setEditing] = useState<PackLook | 'new' | null>(null);

    return (
        <div className="max-w-4xl space-y-6 animate-fade">
            <Card>
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-medium">{t('Looks for the island')}</h3>
                        <p className="mt-1 text-sm text-ink-soft">
                            {t(
                                "A look dresses the island: the colours of its ground, its own drawings and, on the immersive theme, a wallpaper. Players wear it from the island's shop of looks, for free.",
                            )}
                        </p>
                    </div>
                    {editable && editing === null && (
                        <Button icon="plus" onClick={() => setEditing('new')}>
                            {t('New look')}
                        </Button>
                    )}
                </div>
                {editing === 'new' && (
                    <LookForm pack={pack} content={content} look={null} onDone={() => setEditing(null)} />
                )}
                {content.looks.length === 0 && editing === null ? (
                    <EmptyState icon="sparkle" title={t('No looks yet')}>
                        {t('Add one to give the island a season or a mood of its own.')}
                    </EmptyState>
                ) : (
                    <ul className="mt-4 space-y-3">
                        {content.looks.map((look) => (
                            <li key={look.id} className="soft p-3">
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="flex gap-1">
                                        {Object.values(look.ground).map((colour) => (
                                            <span
                                                key={colour}
                                                className="size-4 rounded-full"
                                                style={{ background: colour }}
                                            />
                                        ))}
                                    </span>
                                    <span className="font-medium">{look.names.en}</span>
                                    <span className="font-mono text-xs text-ink-soft">
                                        {look.key} · {look.base === 'snow' ? t('Snow') : t('Meadow')}
                                        {look.wallpaper ? ` · ${look.wallpaper}` : ''}
                                    </span>
                                    {editable && (
                                        <span className="ml-auto flex gap-3 text-xs">
                                            <button
                                                type="button"
                                                className="font-medium text-accent hover:underline"
                                                onClick={() => setEditing(look)}
                                            >
                                                {t('Edit')}
                                            </button>
                                            <button
                                                type="button"
                                                className="text-ink-soft hover:text-bad"
                                                onClick={() => {
                                                    if (
                                                        window.confirm(
                                                            t(
                                                                'Remove the look "{name}" and the drawings made for it?',
                                                                {
                                                                    name: look.names.en,
                                                                },
                                                            ),
                                                        )
                                                    )
                                                        router.delete(`/packs/${pack.id}/looks/${look.id}`, {
                                                            preserveScroll: true,
                                                        });
                                                }}
                                            >
                                                {t('Remove')}
                                            </button>
                                        </span>
                                    )}
                                </div>
                                {editing !== 'new' && editing?.id === look.id && (
                                    <LookForm
                                        pack={pack}
                                        content={content}
                                        look={look}
                                        onDone={() => setEditing(null)}
                                    />
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </Card>
            {editable && <RedrawForLook pack={pack} looks={content.looks.map((look) => look.key)} sprites={sprites} />}
            <Pictures pack={pack} pictures={content.pictures} editable={editable} />
        </div>
    );
}

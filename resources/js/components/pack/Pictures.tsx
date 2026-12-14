import { router, useForm } from '@inertiajs/react';
import { Button, Card, Field } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import type { PackPicture, PackSummary } from '@/types';

/** The address a picture of the pack is shown from. */
export function pictureUrl(pack: PackSummary, picture: PackPicture): string {
    return `/packs/${pack.id}/pictures/${picture.id}`;
}

/** The pictures the pack carries, to upload and remove: wallpapers and scene backdrops. */
export default function Pictures({
    pack,
    pictures,
    editable,
}: {
    pack: PackSummary;
    pictures: PackPicture[];
    editable: boolean;
}) {
    const { t, tm } = useLanguage();
    const form = useForm<{ picture: File | null; name: string }>({ picture: null, name: '' });

    return (
        <Card>
            <h3 className="text-lg font-medium">{t('Pictures')}</h3>
            <p className="mt-1 text-sm text-ink-soft">
                {t(
                    'Wallpapers for looks and themes, and backdrops for scenes. PNG or WebP, up to 4 MB. A backdrop is a PNG from 160 to 320 pixels wide and 100 to 400 tall, drawn one pixel to a pixel.',
                )}
            </p>
            {pictures.length > 0 && (
                <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {pictures.map((picture) => (
                        <li key={picture.id} className="soft p-2 text-xs">
                            <img
                                src={pictureUrl(pack, picture)}
                                alt={picture.path}
                                className="h-24 w-full rounded-[10px] object-contain [image-rendering:pixelated]"
                            />
                            <span className="mt-1.5 block truncate font-mono">{picture.path}</span>
                            <span className="block text-ink-soft">
                                {picture.width}×{picture.height}
                            </span>
                            {editable && (
                                <button
                                    type="button"
                                    className="mt-1 text-ink-soft hover:text-bad"
                                    onClick={() => {
                                        if (window.confirm(t('Remove {name}?', { name: picture.path })))
                                            router.delete(pictureUrl(pack, picture), { preserveScroll: true });
                                    }}
                                >
                                    {t('Remove')}
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
            {editable && (
                <form
                    className="mt-5 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
                    onSubmit={(event) => {
                        event.preventDefault();
                        form.post(`/packs/${pack.id}/pictures`, {
                            forceFormData: true,
                            preserveScroll: true,
                            onSuccess: () => form.reset(),
                        });
                    }}
                >
                    <label className="block text-xs font-medium text-ink-soft">
                        {t('File')}
                        <input
                            type="file"
                            accept="image/png,image/webp"
                            className="mt-1.5 block w-full text-sm"
                            onChange={(event) => form.setData('picture', event.target.files?.[0] ?? null)}
                        />
                        {form.errors.picture && <span className="mt-1 block text-bad">{tm(form.errors.picture)}</span>}
                    </label>
                    <Field
                        label={t('Name')}
                        maxLength={40}
                        placeholder="autumn"
                        value={form.data.name}
                        onChange={(event) => form.setData('name', event.target.value)}
                        error={form.errors.name}
                    />
                    <Button type="submit" icon="image" disabled={form.processing || !form.data.picture}>
                        {t('Upload')}
                    </Button>
                </form>
            )}
        </Card>
    );
}

/** A choice among the pack's pictures, or none. */
export function PictureSelect({
    label,
    pictures,
    value,
    onChange,
    error,
    filter = () => true,
}: {
    label: string;
    pictures: PackPicture[];
    value: string | null;
    onChange: (path: string | null) => void;
    error?: string;
    filter?: (picture: PackPicture) => boolean;
}) {
    const { t, tm } = useLanguage();

    return (
        <label className="block text-xs font-medium text-ink-soft">
            {label}
            <select
                className="field mt-1.5"
                value={value ?? ''}
                onChange={(event) => onChange(event.target.value || null)}
            >
                <option value="">{t('None')}</option>
                {pictures.filter(filter).map((picture) => (
                    <option key={picture.id} value={picture.path}>
                        {picture.path} ({picture.width}×{picture.height})
                    </option>
                ))}
            </select>
            {error && <span className="mt-1 block text-bad">{tm(error)}</span>}
        </label>
    );
}

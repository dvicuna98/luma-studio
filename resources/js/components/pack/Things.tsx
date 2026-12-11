import { Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import SpriteThumb from '@/components/SpriteThumb';
import { Button, Card, EmptyState, Field, Segmented, Switch } from '@/components/ui';
import type { ItemKind, PackContent, PackItem, PackSummary, Sprite } from '@/types';

const KINDS: { value: ItemKind; label: string; about: string }[] = [
    { value: 'crop', label: 'Crop', about: 'Planted on a ploughed plot and picked once.' },
    { value: 'tree', label: 'Tree', about: 'Gives again and again.' },
    { value: 'animal', label: 'Animal', about: 'Gives again and again, and wanders a little.' },
    { value: 'decor', label: 'Decoration', about: 'Stands where it is put.' },
];

interface ItemData {
    key: string;
    name: string;
    name_es: string;
    kind: ItemKind;
    price: number;
    sell: number;
    xp: number;
    level: number;
    grow_minutes: number;
    regrow_minutes: number;
    turns: boolean;
    size: number;
}

type NumberField = 'price' | 'sell' | 'xp' | 'level' | 'grow_minutes' | 'regrow_minutes' | 'size';

function dataOf(item: PackItem | null): ItemData {
    return {
        key: item?.key ?? '',
        name: item?.names.en ?? '',
        name_es: item?.names.es ?? '',
        kind: item?.kind ?? 'crop',
        price: item?.price ?? 20,
        sell: item?.sell ?? 8,
        xp: item?.xp ?? 2,
        level: item?.level ?? 1,
        grow_minutes: item?.grow_minutes ?? 10,
        regrow_minutes: item?.regrow_minutes ?? 0,
        turns: item?.turns ?? false,
        size: 32,
    };
}

function ItemForm({ pack, item, onDone }: { pack: PackSummary; item: PackItem | null; onDone: () => void }) {
    const form = useForm(dataOf(item));
    const grows = form.data.kind !== 'decor';
    const gives = form.data.kind === 'tree' || form.data.kind === 'animal';
    const number = (field: NumberField, label: string, min: number, max: number, hint?: string) => (
        <Field
            label={label}
            type="number"
            min={min}
            max={max}
            value={form.data[field]}
            onChange={(event) => form.setData(field, Number(event.target.value))}
            error={form.errors[field]}
            hint={hint}
        />
    );

    return (
        <form
            className="mt-4 grid gap-4 sm:grid-cols-3"
            onSubmit={(event) => {
                event.preventDefault();
                const options = { preserveScroll: true, onSuccess: onDone };
                if (item) form.put(`/packs/${pack.id}/items/${item.id}`, options);
                else form.post(`/packs/${pack.id}/items`, options);
            }}
        >
            <Field
                label="Key"
                maxLength={24}
                placeholder="lavender"
                disabled={item !== null}
                value={form.data.key}
                onChange={(event) => form.setData('key', event.target.value)}
                error={form.errors.key}
            />
            <Field
                label="Name (English)"
                maxLength={24}
                value={form.data.name}
                onChange={(event) => form.setData('name', event.target.value)}
                error={form.errors.name}
            />
            <Field
                label="Name (Spanish, optional)"
                maxLength={24}
                value={form.data.name_es}
                onChange={(event) => form.setData('name_es', event.target.value)}
                error={form.errors.name_es}
            />
            <div className="sm:col-span-3">
                <span className="mb-1.5 block text-xs font-medium text-ink-soft">Kind</span>
                {item ? (
                    <span className="text-sm">{KINDS.find((kind) => kind.value === item.kind)?.label}</span>
                ) : (
                    <Segmented
                        label="Kind"
                        size="sm"
                        value={form.data.kind}
                        onChange={(kind) => form.setData('kind', kind)}
                        options={KINDS.map(({ value, label }) => ({ value, label }))}
                    />
                )}
                <span className="mt-1 block text-xs text-ink-soft">
                    {KINDS.find((kind) => kind.value === form.data.kind)?.about}
                </span>
            </div>
            {number('price', 'Price (coins)', 0, 5000)}
            {grows && number('sell', 'A harvest sells for', 0, 5000)}
            {number('xp', 'Experience per harvest', 0, 100)}
            {number('level', 'Sold from level', 1, 30)}
            {grows && number('grow_minutes', 'Minutes to grow', 1, 1440)}
            {gives && number('regrow_minutes', 'Minutes to give again', 1, 1440)}
            {!item && number('size', 'Drawing size (px)', 16, 48, 'Icons are always 16×16.')}
            <div className="flex items-end">
                <Switch
                    checked={form.data.turns}
                    onChange={(turns) => form.setData('turns', turns)}
                    label="Can be turned around"
                />
            </div>
            <div className="flex items-end justify-end gap-3 sm:col-span-3">
                <Button onClick={onDone}>Cancel</Button>
                <Button type="submit" variant="accent" disabled={form.processing}>
                    {item ? 'Save' : 'Add and draw'}
                </Button>
            </div>
        </form>
    );
}

export default function Things({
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
    const [editing, setEditing] = useState<PackItem | 'new' | null>(null);
    const drawingsOf = (item: PackItem) => sprites.filter((sprite) => sprite.slot?.startsWith(`item:${item.key}:`));

    return (
        <div className="max-w-4xl animate-fade space-y-6">
            <Card>
                <div className="flex items-center justify-between gap-3">
                    <div>
                        <h3 className="text-lg font-medium">New things for the island</h3>
                        <p className="mt-1 text-sm text-ink-soft">
                            Crops, trees, animals and decorations for the island's store, with what they cost and give.
                            Each comes with blank drawings to fill in: its store icon, and how it stands on the island.
                        </p>
                    </div>
                    {editable && editing === null && (
                        <Button icon="plus" onClick={() => setEditing('new')}>
                            New thing
                        </Button>
                    )}
                </div>
                {editing === 'new' && <ItemForm pack={pack} item={null} onDone={() => setEditing(null)} />}
                {content.items.length === 0 && editing === null ? (
                    <EmptyState icon="sparkle" title="No new things yet">
                        Add a crop, a tree, an animal or a decoration of your own.
                    </EmptyState>
                ) : (
                    <ul className="mt-4 space-y-3">
                        {content.items.map((item) => (
                            <li key={item.id} className="soft p-3">
                                <div className="flex flex-wrap items-center gap-3">
                                    <span className="font-medium">{item.names.en}</span>
                                    <span className="font-mono text-xs text-ink-soft">
                                        {item.key} · {item.kind} · {item.price} coins · level {item.level}
                                    </span>
                                    {editable && (
                                        <span className="ml-auto flex gap-3 text-xs">
                                            <button
                                                type="button"
                                                className="font-medium text-accent hover:underline"
                                                onClick={() => setEditing(item)}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                className="text-ink-soft hover:text-bad"
                                                onClick={() => {
                                                    if (window.confirm(`Remove "${item.names.en}" and its drawings?`))
                                                        router.delete(`/packs/${pack.id}/items/${item.id}`, {
                                                            preserveScroll: true,
                                                        });
                                                }}
                                            >
                                                Remove
                                            </button>
                                        </span>
                                    )}
                                </div>
                                <div className="mt-3 flex flex-wrap gap-3">
                                    {drawingsOf(item).map((sprite) => (
                                        <Link
                                            key={sprite.id}
                                            href={`/packs/${pack.id}/sprites/${sprite.id}`}
                                            className="groove flex w-24 flex-col items-center rounded-[12px] p-2 text-[11px]"
                                        >
                                            <SpriteThumb art={sprite} box={48} />
                                            <span className="mt-1">{sprite.slot?.split(':')[2]}</span>
                                        </Link>
                                    ))}
                                </div>
                                {editing !== 'new' && editing?.id === item.id && (
                                    <ItemForm pack={pack} item={item} onDone={() => setEditing(null)} />
                                )}
                            </li>
                        ))}
                    </ul>
                )}
            </Card>
        </div>
    );
}

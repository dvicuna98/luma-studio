import { useForm } from '@inertiajs/react';
import { Button, Field, Modal } from './ui';

export default function NewPackDialog({ onClose }: { onClose: () => void }) {
    const form = useForm({ name: '', description: '' });

    return (
        <Modal title="New pack" onClose={onClose}>
            <form
                className="space-y-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post('/packs');
                }}
            >
                <Field
                    label="Name"
                    autoFocus
                    maxLength={32}
                    placeholder="Autumn island"
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    error={form.errors.name}
                    hint="2 to 32 letters, numbers, spaces, hyphens or underscores."
                />
                <Field
                    label="What is it about? (optional)"
                    maxLength={200}
                    placeholder="Warm colours and falling leaves"
                    value={form.data.description}
                    onChange={(event) => form.setData('description', event.target.value)}
                    error={form.errors.description}
                />
                <div className="flex justify-end gap-3 pt-2">
                    <Button onClick={onClose}>Cancel</Button>
                    <Button type="submit" variant="accent" icon="plus" disabled={form.processing}>
                        Create pack
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

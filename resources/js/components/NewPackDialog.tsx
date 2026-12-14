import { useForm } from '@inertiajs/react';
import { useLanguage } from '@/hooks/useLanguage';
import { Button, Field, Modal } from './ui';

export default function NewPackDialog({ onClose }: { onClose: () => void }) {
    const form = useForm({ name: '', description: '' });
    const { t } = useLanguage();

    return (
        <Modal title={t('New pack')} onClose={onClose}>
            <form
                className="space-y-4"
                onSubmit={(event) => {
                    event.preventDefault();
                    form.post('/packs');
                }}
            >
                <Field
                    label={t('Name')}
                    autoFocus
                    maxLength={32}
                    placeholder={t('Autumn island')}
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    error={form.errors.name}
                    hint={t('2 to 32 letters, numbers, spaces, hyphens or underscores.')}
                />
                <Field
                    label={t('What is it about? (optional)')}
                    maxLength={200}
                    placeholder={t('Warm colours and falling leaves')}
                    value={form.data.description}
                    onChange={(event) => form.setData('description', event.target.value)}
                    error={form.errors.description}
                />
                <div className="flex justify-end gap-3 pt-2">
                    <Button onClick={onClose}>{t('Cancel')}</Button>
                    <Button type="submit" variant="accent" icon="plus" disabled={form.processing}>
                        {t('Create pack')}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

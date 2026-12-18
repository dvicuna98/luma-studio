import { useForm } from '@inertiajs/react';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import Icon from '@/components/Icon';
import { Button, Field, Segmented } from '@/components/ui';
import { useAccounts } from '@/hooks/useAccounts';
import { useLanguage } from '@/hooks/useLanguage';
import { artworkOf, slotOf } from '@/lib/catalog';
import { msg } from '@/lib/i18n';
import Pixel from './Pixel';

export type MessageKind = 'suggestion' | 'bug' | 'artist';

/** The longest texts the server keeps; the forms stop people there instead of refusing them afterwards. */
const LIMITS = { name: 60, email: 255, subject: 120, body: 2000, steps: 2000, link: 300 };

const EMPTY = {
    kind: 'suggestion' as MessageKind,
    name: '',
    email: '',
    subject: '',
    body: '',
    steps: '',
    link: '',
    website: '',
};

function useMessage(kind: MessageKind, subject = '') {
    const form = useForm({ ...EMPTY, kind, subject });
    const [sent, setSent] = useState(false);
    const { tm } = useLanguage();

    /** What the server found wrong with `field`, in the language in use. */
    const error = (field: keyof typeof EMPTY) => {
        const text = form.errors[field];

        return text ? tm(text) : undefined;
    };

    const send = (event: FormEvent) => {
        event.preventDefault();
        form.post('/messages', {
            preserveScroll: true,
            onSuccess: () => {
                form.reset();
                setSent(true);
            },
        });
    };

    return { form, sent, send, error, again: () => setSent(false) };
}

interface AreaProps {
    label: string;
    value: string;
    onChange: (value: string) => void;
    limit: number;
    rows?: number;
    placeholder?: string;
    error?: string;
    required?: boolean;
}

/** A field for longer text that says how much room is left as it fills up. */
function Area({ label, value, onChange, limit, rows = 4, placeholder, error, required }: AreaProps) {
    const id = useId();
    const left = limit - value.length;

    return (
        <label className="block" htmlFor={id}>
            <span className="mb-1.5 flex justify-between text-xs font-medium text-ink-soft">
                {label}
                {left <= 200 && <span className={`font-mono ${left <= 20 ? 'text-warn' : ''}`}>{left}</span>}
            </span>
            <textarea
                id={id}
                className="field h-auto! resize-y py-3 leading-relaxed"
                rows={rows}
                maxLength={limit}
                placeholder={placeholder}
                required={required}
                value={value}
                aria-invalid={error ? true : undefined}
                onChange={(event) => onChange(event.target.value)}
            />
            {error && <span className="mt-1.5 block animate-fade text-xs text-bad">{error}</span>}
        </label>
    );
}

/** A field no person sees or reaches. A script that fills in every field gives itself away with it. */
function Decoy({ value, onChange }: { value: string; onChange: (value: string) => void }) {
    const { t } = useLanguage();

    return (
        <div className="absolute -left-[200vw] size-px overflow-hidden" aria-hidden="true">
            <label>
                {t('Leave this empty')}
                <input
                    type="text"
                    name="website"
                    tabIndex={-1}
                    autoComplete="off"
                    value={value}
                    onChange={(event) => onChange(event.target.value)}
                />
            </label>
        </div>
    );
}

function Thanks({
    sprite,
    title,
    children,
    onAgain,
}: {
    sprite: string;
    title: string;
    children: ReactNode;
    onAgain: () => void;
}) {
    const slot = slotOf(sprite);
    const { t } = useLanguage();

    return (
        <div className="flex animate-pop flex-col items-center px-4 py-10 text-center" role="status">
            <span className="groove mb-5 flex size-20 items-center justify-center rounded-full [--px:4]">
                {slot && <Pixel art={artworkOf(slot)} className="animate-[bob_2.4s_ease-in-out_infinite]" />}
            </span>
            <h3 className="text-xl font-light">{title}</h3>
            <p className="mt-2 max-w-sm text-sm text-ink-soft">{children}</p>
            <Button className="mt-6" onClick={onAgain}>
                {t('Write another')}
            </Button>
        </div>
    );
}

const FEEDBACK: Record<'suggestion' | 'bug', { subject: string; body: string; hint: string; send: string }> = {
    suggestion: {
        subject: msg('Your idea in a line'),
        body: msg('What would you like LUMA to do, and when would you use it?'),
        hint: msg('A pond for the island'),
        send: msg('Send suggestion'),
    },
    bug: {
        subject: msg('What went wrong, in a line'),
        body: msg('What happened, and what did you expect instead? Your phone and Android version help.'),
        hint: msg('The cat walks off the island'),
        send: msg('Report bug'),
    },
};

/** Suggestions and bug reports. A bug asks for the steps that make it happen again. */
export function FeedbackForm() {
    const { form, sent, send, error, again } = useMessage('suggestion');
    const { t } = useLanguage();
    const kind = form.data.kind === 'bug' ? 'bug' : 'suggestion';
    const copy = FEEDBACK[kind];

    if (sent) {
        return (
            <Thanks sprite="heart" title={t('Thank you')} onAgain={again}>
                {t('Your message is in. Every one is read by a person, and the good ones end up in the launcher.')}
            </Thanks>
        );
    }

    return (
        <form className="relative space-y-5" onSubmit={send}>
            <Segmented
                label={t('Kind of feedback')}
                value={kind}
                onChange={(value) => form.setData((data) => ({ ...data, kind: value, steps: '' }))}
                options={[
                    { value: 'suggestion', label: t('A suggestion') },
                    { value: 'bug', label: t('A bug') },
                ]}
            />

            <Field
                label={t(copy.subject)}
                placeholder={t(copy.hint)}
                maxLength={LIMITS.subject}
                required
                value={form.data.subject}
                onChange={(event) => form.setData('subject', event.target.value)}
                error={error('subject')}
            />
            <Area
                label={kind === 'bug' ? t('What happened') : t('Tell us more')}
                placeholder={t(copy.body)}
                limit={LIMITS.body}
                required
                value={form.data.body}
                onChange={(value) => form.setData('body', value)}
                error={error('body')}
            />
            {kind === 'bug' && (
                <div className="animate-fade">
                    <Area
                        label={t('How to make it happen again')}
                        placeholder={t('1. Open the island\n2. Tap…\n3. See…')}
                        limit={LIMITS.steps}
                        value={form.data.steps}
                        onChange={(value) => form.setData('steps', value)}
                        error={error('steps')}
                    />
                </div>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
                <Field
                    label={t('Your name (optional)')}
                    maxLength={LIMITS.name}
                    autoComplete="name"
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    error={error('name')}
                />
                <Field
                    label={t('Email (optional)')}
                    type="email"
                    maxLength={LIMITS.email}
                    autoComplete="email"
                    hint={t('Only if you would like an answer.')}
                    value={form.data.email}
                    onChange={(event) => form.setData('email', event.target.value)}
                    error={error('email')}
                />
            </div>
            <Decoy value={form.data.website} onChange={(value) => form.setData('website', value)} />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="flex items-center gap-2 text-xs text-ink-soft">
                    <Icon name="info" size={14} />
                    {t('Plain text only. Please leave out passwords and private details.')}
                </p>
                <Button type="submit" variant="accent" icon="send" disabled={form.processing}>
                    {form.processing ? t('Sending…') : t(copy.send)}
                </Button>
            </div>
        </form>
    );
}

/** An artist asking to publish from the studio: who they are and where their work can be seen. */
export function ArtistForm() {
    // The subject is for the owner's inbox, so it stays in English whatever the artist reads.
    const { form, sent, send, error, again } = useMessage('artist', 'Artist application');
    const { t } = useLanguage();
    const accounts = useAccounts();

    if (sent) {
        return (
            <Thanks sprite="star" title={t('Welcome aboard, almost')} onAgain={again}>
                {accounts
                    ? t(
                          'We will look at your work and write to the address you gave. Meanwhile the studio is open: sign in and start a pack as a guest.',
                      )
                    : t(
                          'We will look at your work and write to the address you gave. Meanwhile the studio is open: no account needed to start a pack.',
                      )}
            </Thanks>
        );
    }

    return (
        <form className="relative space-y-5" onSubmit={send}>
            <div className="grid gap-5 sm:grid-cols-2">
                <Field
                    label={t('Your name')}
                    maxLength={LIMITS.name}
                    autoComplete="name"
                    required
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    error={error('name')}
                />
                <Field
                    label={t('Email')}
                    type="email"
                    maxLength={LIMITS.email}
                    autoComplete="email"
                    required
                    hint={accounts ? t('Use the one you will sign in with.') : t('Where we write back to you.')}
                    value={form.data.email}
                    onChange={(event) => form.setData('email', event.target.value)}
                    error={error('email')}
                />
            </div>
            <Field
                label={t('Where can we see your work? (optional)')}
                type="url"
                placeholder="https://"
                maxLength={LIMITS.link}
                value={form.data.link}
                onChange={(event) => form.setData('link', event.target.value)}
                error={error('link')}
            />
            <Area
                label={t('About you and your pixels')}
                placeholder={t('What you like to draw, and what you would redraw first on the island.')}
                limit={LIMITS.body}
                required
                value={form.data.body}
                onChange={(value) => form.setData('body', value)}
                error={error('body')}
            />
            <Decoy value={form.data.website} onChange={(value) => form.setData('website', value)} />

            <div className="flex justify-end pt-1">
                <Button type="submit" variant="accent" icon="sparkle" disabled={form.processing}>
                    {form.processing ? t('Sending…') : t('Ask to join')}
                </Button>
            </div>
        </form>
    );
}

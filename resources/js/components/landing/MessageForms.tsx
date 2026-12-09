import { useForm } from '@inertiajs/react';
import { useId, useState, type FormEvent, type ReactNode } from 'react';
import Icon from '@/components/Icon';
import { Button, Field, Segmented } from '@/components/ui';
import { artworkOf, slotOf } from '@/lib/catalog';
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

    return { form, sent, send, again: () => setSent(false) };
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
    return (
        <div className="absolute -left-[200vw] size-px overflow-hidden" aria-hidden="true">
            <label>
                Leave this empty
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

    return (
        <div className="flex animate-pop flex-col items-center px-4 py-10 text-center" role="status">
            <span className="groove mb-5 flex size-20 items-center justify-center rounded-full [--px:4]">
                {slot && <Pixel art={artworkOf(slot)} className="animate-[bob_2.4s_ease-in-out_infinite]" />}
            </span>
            <h3 className="text-xl font-light">{title}</h3>
            <p className="mt-2 max-w-sm text-sm text-ink-soft">{children}</p>
            <Button className="mt-6" onClick={onAgain}>
                Write another
            </Button>
        </div>
    );
}

const FEEDBACK: Record<'suggestion' | 'bug', { subject: string; body: string; hint: string; send: string }> = {
    suggestion: {
        subject: 'Your idea in a line',
        body: 'What would you like LUMA to do, and when would you use it?',
        hint: 'A pond for the island',
        send: 'Send suggestion',
    },
    bug: {
        subject: 'What went wrong, in a line',
        body: 'What happened, and what did you expect instead? Your phone and Android version help.',
        hint: 'The cat walks off the island',
        send: 'Report bug',
    },
};

/** Suggestions and bug reports. A bug asks for the steps that make it happen again. */
export function FeedbackForm() {
    const { form, sent, send, again } = useMessage('suggestion');
    const kind = form.data.kind === 'bug' ? 'bug' : 'suggestion';
    const copy = FEEDBACK[kind];

    if (sent) {
        return (
            <Thanks sprite="heart" title="Thank you" onAgain={again}>
                Your message is in. Every one is read by a person, and the good ones end up in the launcher.
            </Thanks>
        );
    }

    return (
        <form className="relative space-y-5" onSubmit={send}>
            <Segmented
                label="Kind of feedback"
                value={kind}
                onChange={(value) => form.setData((data) => ({ ...data, kind: value, steps: '' }))}
                options={[
                    { value: 'suggestion', label: 'A suggestion' },
                    { value: 'bug', label: 'A bug' },
                ]}
            />

            <Field
                label={copy.subject}
                placeholder={copy.hint}
                maxLength={LIMITS.subject}
                required
                value={form.data.subject}
                onChange={(event) => form.setData('subject', event.target.value)}
                error={form.errors.subject}
            />
            <Area
                label={kind === 'bug' ? 'What happened' : 'Tell us more'}
                placeholder={copy.body}
                limit={LIMITS.body}
                required
                value={form.data.body}
                onChange={(value) => form.setData('body', value)}
                error={form.errors.body}
            />
            {kind === 'bug' && (
                <div className="animate-fade">
                    <Area
                        label="How to make it happen again"
                        placeholder={'1. Open the island\n2. Tap…\n3. See…'}
                        limit={LIMITS.steps}
                        value={form.data.steps}
                        onChange={(value) => form.setData('steps', value)}
                        error={form.errors.steps}
                    />
                </div>
            )}
            <div className="grid gap-5 sm:grid-cols-2">
                <Field
                    label="Your name (optional)"
                    maxLength={LIMITS.name}
                    autoComplete="name"
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    error={form.errors.name}
                />
                <Field
                    label="Email (optional)"
                    type="email"
                    maxLength={LIMITS.email}
                    autoComplete="email"
                    hint="Only if you would like an answer."
                    value={form.data.email}
                    onChange={(event) => form.setData('email', event.target.value)}
                    error={form.errors.email}
                />
            </div>
            <Decoy value={form.data.website} onChange={(value) => form.setData('website', value)} />

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="flex items-center gap-2 text-xs text-ink-soft">
                    <Icon name="info" size={14} />
                    Plain text only. Please leave out passwords and private details.
                </p>
                <Button type="submit" variant="accent" icon="send" disabled={form.processing}>
                    {form.processing ? 'Sending…' : copy.send}
                </Button>
            </div>
        </form>
    );
}

/** An artist asking to publish from the studio: who they are and where their work can be seen. */
export function ArtistForm() {
    const { form, sent, send, again } = useMessage('artist', 'Artist application');

    if (sent) {
        return (
            <Thanks sprite="star" title="Welcome aboard, almost" onAgain={again}>
                We will look at your work and write to the address you gave. Meanwhile the studio is open: sign in and
                start a pack as a guest.
            </Thanks>
        );
    }

    return (
        <form className="relative space-y-5" onSubmit={send}>
            <div className="grid gap-5 sm:grid-cols-2">
                <Field
                    label="Your name"
                    maxLength={LIMITS.name}
                    autoComplete="name"
                    required
                    value={form.data.name}
                    onChange={(event) => form.setData('name', event.target.value)}
                    error={form.errors.name}
                />
                <Field
                    label="Email"
                    type="email"
                    maxLength={LIMITS.email}
                    autoComplete="email"
                    required
                    hint="Use the one you will sign in with."
                    value={form.data.email}
                    onChange={(event) => form.setData('email', event.target.value)}
                    error={form.errors.email}
                />
            </div>
            <Field
                label="Where can we see your work? (optional)"
                type="url"
                placeholder="https://"
                maxLength={LIMITS.link}
                value={form.data.link}
                onChange={(event) => form.setData('link', event.target.value)}
                error={form.errors.link}
            />
            <Area
                label="About you and your pixels"
                placeholder="What you like to draw, and what you would redraw first on the island."
                limit={LIMITS.body}
                required
                value={form.data.body}
                onChange={(value) => form.setData('body', value)}
                error={form.errors.body}
            />
            <Decoy value={form.data.website} onChange={(value) => form.setData('website', value)} />

            <div className="flex justify-end pt-1">
                <Button type="submit" variant="accent" icon="sparkle" disabled={form.processing}>
                    {form.processing ? 'Sending…' : 'Ask to join'}
                </Button>
            </div>
        </form>
    );
}

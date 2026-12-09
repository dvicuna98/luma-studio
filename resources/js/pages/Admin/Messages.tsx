import { router } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import Icon, { type IconName } from '@/components/Icon';
import Layout from '@/components/Layout';
import { Button, EmptyState, PageHeader, Segmented } from '@/components/ui';
import { timeAgo } from '@/lib/format';

type Kind = 'suggestion' | 'bug' | 'artist';
type Status = 'open' | 'done';

interface Message {
    id: number;
    kind: Kind;
    status: Status;
    name: string | null;
    email: string | null;
    subject: string;
    body: string;
    steps: string | null;
    link: string | null;
    created_at: string;
}

type Filter = 'open' | 'done' | 'all';

const KINDS: Record<Kind, { label: string; icon: IconName; tone: string }> = {
    suggestion: { label: 'Suggestion', icon: 'sparkle', tone: 'text-accent' },
    bug: { label: 'Bug', icon: 'alert', tone: 'text-bad' },
    artist: { label: 'Artist', icon: 'pencil', tone: 'text-good' },
};

/** A bug report laid out as an issue, ready to paste into a tracker. */
export function asIssue(message: Pick<Message, 'subject' | 'body' | 'steps' | 'created_at'>): string {
    const steps = message.steps ? `\n\n## Steps to reproduce\n\n${message.steps}` : '';

    return `# ${message.subject}\n\n## What happened\n\n${message.body}${steps}\n\n_Reported from the landing page on ${message.created_at.slice(0, 10)}._\n`;
}

/** Only a web address is ever made into a link; anything else stays text. */
const isWebAddress = (link: string) => /^https?:\/\//i.test(link);

function Card({ message, invited }: { message: Message; invited: boolean }) {
    const [copied, setCopied] = useState(false);
    const kind = KINDS[message.kind];
    const open = message.status === 'open';
    const path = `/admin/messages/${message.id}`;

    const copy = async () => {
        await navigator.clipboard.writeText(asIssue(message));
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1800);
    };

    return (
        <li className={`soft p-6 transition-opacity duration-300 ${open ? '' : 'opacity-60'}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3.5">
                    <span
                        className={`groove flex size-10 shrink-0 items-center justify-center rounded-full ${kind.tone}`}
                    >
                        <Icon name={kind.icon} size={18} />
                    </span>
                    <div className="min-w-0">
                        <h2 className="font-medium break-words">{message.subject}</h2>
                        <div className="text-xs text-ink-soft">
                            <span className={kind.tone}>{kind.label}</span> · {message.name ?? 'Someone'}
                            {message.email && (
                                <>
                                    {' · '}
                                    <a href={`mailto:${message.email}`} className="hover:underline">
                                        {message.email}
                                    </a>
                                </>
                            )}{' '}
                            · {timeAgo(message.created_at)}
                        </div>
                    </div>
                </div>
                <div className="flex flex-wrap gap-2">
                    {message.kind === 'bug' && (
                        <Button size="sm" icon={copied ? 'check' : 'copy'} onClick={() => void copy()}>
                            {copied ? 'Copied' : 'Copy as issue'}
                        </Button>
                    )}
                    {message.kind === 'artist' && message.email && !invited && (
                        <Button
                            size="sm"
                            icon="plus"
                            onClick={() =>
                                router.post('/admin/invites', {
                                    email: message.email,
                                    note: (message.name ?? '').slice(0, 120),
                                })
                            }
                        >
                            Invite
                        </Button>
                    )}
                    <Button
                        size="sm"
                        variant={open ? 'accent' : 'soft'}
                        icon={open ? 'check' : 'undo'}
                        onClick={() => router.put(path, { status: open ? 'done' : 'open' }, { preserveScroll: true })}
                    >
                        {open ? 'Done' : 'Reopen'}
                    </Button>
                    <Button
                        size="sm"
                        variant="danger"
                        icon="trash"
                        aria-label="Delete message"
                        title="Delete message"
                        onClick={() => {
                            if (window.confirm('Delete this message for good?'))
                                router.delete(path, { preserveScroll: true });
                        }}
                    />
                </div>
            </div>

            <p className="mt-4 text-sm leading-relaxed break-words whitespace-pre-wrap">{message.body}</p>
            {message.steps && (
                <div className="groove mt-4 rounded-card p-4">
                    <div className="mb-1.5 text-xs font-semibold tracking-[0.12em] text-ink-soft uppercase">
                        To make it happen again
                    </div>
                    <p className="font-mono text-xs leading-relaxed break-words whitespace-pre-wrap">{message.steps}</p>
                </div>
            )}
            {message.link &&
                (isWebAddress(message.link) ? (
                    <a
                        href={message.link}
                        target="_blank"
                        rel="noopener noreferrer nofollow"
                        className="mt-4 inline-flex max-w-full items-center gap-2 text-sm text-accent hover:underline"
                    >
                        <Icon name="eye" size={15} className="shrink-0" />
                        <span className="truncate">{message.link}</span>
                    </a>
                ) : (
                    <p className="mt-4 text-sm break-all text-ink-soft">{message.link}</p>
                ))}
        </li>
    );
}

export default function Messages({ messages, invited }: { messages: Message[]; invited: string[] }) {
    const [filter, setFilter] = useState<Filter>('open');
    const [kind, setKind] = useState<Kind | 'any'>('any');
    const invitedSet = useMemo(() => new Set(invited), [invited]);
    const count = (status: Status) => messages.filter((message) => message.status === status).length;
    const shown = messages.filter(
        (message) => (filter === 'all' || message.status === filter) && (kind === 'any' || message.kind === kind),
    );

    return (
        <Layout title="Messages">
            <PageHeader
                eyebrow="Owner"
                title="Messages"
                subtitle="What visitors wrote from the landing page: ideas, bug reports and artists asking to join."
            />

            <div className="mb-6 flex flex-wrap items-center gap-3">
                <Segmented<Filter>
                    label="Status"
                    value={filter}
                    onChange={setFilter}
                    options={[
                        { value: 'open', label: 'Open', count: count('open') },
                        { value: 'done', label: 'Done', count: count('done') },
                        { value: 'all', label: 'All', count: messages.length },
                    ]}
                />
                <Segmented<Kind | 'any'>
                    label="Kind"
                    size="sm"
                    value={kind}
                    onChange={setKind}
                    options={[
                        { value: 'any', label: 'Everything' },
                        { value: 'suggestion', label: 'Suggestions' },
                        { value: 'bug', label: 'Bugs' },
                        { value: 'artist', label: 'Artists' },
                    ]}
                />
            </div>

            {shown.length === 0 ? (
                <EmptyState icon="inbox" title={messages.length === 0 ? 'No messages yet' : 'Nothing here'}>
                    {messages.length === 0
                        ? 'When someone writes from the landing page, it shows up here.'
                        : 'No message matches these filters.'}
                </EmptyState>
            ) : (
                <ul className="stagger space-y-4">
                    {shown.map((message) => (
                        <Card
                            key={message.id}
                            message={message}
                            invited={message.email !== null && invitedSet.has(message.email)}
                        />
                    ))}
                </ul>
            )}
        </Layout>
    );
}

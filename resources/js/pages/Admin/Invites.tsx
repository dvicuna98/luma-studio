import { router, useForm } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import Layout from '@/components/Layout';
import { Button, Card, EmptyState, Field, PageHeader, Segmented } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';
import type { Role } from '@/types';

interface Invite {
    id: number;
    email: string;
    note: string | null;
    created_at: string;
}

interface Person {
    id: number;
    name: string;
    email: string;
    role: Role;
    created_at: string;
}

type Tab = 'invites' | 'people';

const ROLES: Record<Role, { label: string; tone: string }> = {
    admin: { label: msg('Owner'), tone: 'text-accent' },
    creator: { label: msg('Creator'), tone: 'text-good' },
    guest: { label: msg('Guest'), tone: 'text-ink-soft' },
    // Someone who drew while the studio was open and has not signed in since.
    visitor: { label: msg('Visitor'), tone: 'text-ink-soft' },
};

function Avatar({ name }: { name: string }) {
    return (
        <span className="groove flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-medium text-accent uppercase">
            {name.slice(0, 1)}
        </span>
    );
}

export default function Invites({ invites, users }: { invites: Invite[]; users: Person[] }) {
    const { t, tm, ago } = useLanguage();
    const form = useForm({ email: '', note: '' });
    const [tab, setTab] = useState<Tab>('invites');
    const invited = useMemo(() => new Set(invites.map((invite) => invite.email)), [invites]);
    const joined = useMemo(() => new Set(users.map((user) => user.email)), [users]);

    const invite = (email: string) => router.post('/admin/invites', { email }, { preserveScroll: true });

    return (
        <Layout title={t('Creators')}>
            <PageHeader
                eyebrow={t('Owner')}
                title={t('Creators')}
                subtitle={t(
                    'Only invited addresses can export packs or send them for review. Anyone else who signs in is a guest.',
                )}
            />

            <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
                <Card className="h-fit animate-rise">
                    <h2 className="text-lg font-medium">{t('Invite someone')}</h2>
                    <p className="mt-1 text-sm text-ink-soft">
                        {t('They become a creator the moment they sign in with this address.')}
                    </p>
                    <form
                        className="mt-5 space-y-4"
                        onSubmit={(event) => {
                            event.preventDefault();
                            form.post('/admin/invites', { preserveScroll: true, onSuccess: () => form.reset() });
                        }}
                    >
                        <Field
                            label={t('Email')}
                            type="email"
                            placeholder="artist@example.com"
                            value={form.data.email}
                            onChange={(event) => form.setData('email', event.target.value)}
                            error={form.errors.email && tm(form.errors.email)}
                        />
                        <Field
                            label={t('Note (optional)')}
                            maxLength={120}
                            placeholder={t('Who they are')}
                            value={form.data.note}
                            onChange={(event) => form.setData('note', event.target.value)}
                            error={form.errors.note && tm(form.errors.note)}
                        />
                        <Button
                            type="submit"
                            variant="accent"
                            icon="plus"
                            className="w-full"
                            disabled={form.processing}
                        >
                            {t('Add invitation')}
                        </Button>
                    </form>
                </Card>

                <div>
                    <div className="mb-4">
                        <Segmented<Tab>
                            label={t('List')}
                            value={tab}
                            onChange={setTab}
                            options={[
                                { value: 'invites', label: t('Invitations'), count: invites.length },
                                { value: 'people', label: t('Signed in'), count: users.length },
                            ]}
                        />
                    </div>

                    {tab === 'invites' &&
                        (invites.length === 0 ? (
                            <EmptyState icon="people" title={t('Nobody is invited yet')}>
                                {t('Add an address on the left to let someone publish.')}
                            </EmptyState>
                        ) : (
                            <ul className="stagger space-y-3">
                                {invites.map((entry) => (
                                    <li key={entry.id} className="soft flex items-center gap-4 p-4">
                                        <Avatar name={entry.email} />
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate text-sm font-medium">{entry.email}</div>
                                            <div className="truncate text-xs text-ink-soft">
                                                {entry.note ? `${entry.note} · ` : ''}
                                                {t('invited {when}', { when: ago(entry.created_at) })}
                                            </div>
                                        </div>
                                        <span
                                            className={`text-xs font-medium ${joined.has(entry.email) ? 'text-good' : 'text-ink-soft'}`}
                                        >
                                            {joined.has(entry.email) ? t('Signed in') : t('Not yet')}
                                        </span>
                                        <Button
                                            size="sm"
                                            variant="danger"
                                            icon="trash"
                                            onClick={() => {
                                                if (
                                                    window.confirm(
                                                        t(
                                                            'Remove the invitation of {email}? They go back to being a guest.',
                                                            {
                                                                email: entry.email,
                                                            },
                                                        ),
                                                    )
                                                ) {
                                                    router.delete(`/admin/invites/${entry.id}`, {
                                                        preserveScroll: true,
                                                    });
                                                }
                                            }}
                                        >
                                            {t('Remove')}
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        ))}

                    {tab === 'people' &&
                        (users.length === 0 ? (
                            <EmptyState icon="people" title={t('Nobody has signed in yet')} />
                        ) : (
                            <ul className="stagger space-y-3">
                                {users.map((user) => (
                                    <li key={user.id} className="soft flex items-center gap-4 p-4">
                                        <Avatar name={user.name} />
                                        <div className="min-w-0 flex-1">
                                            <div className="truncate text-sm font-medium">{user.name}</div>
                                            <div className="truncate text-xs text-ink-soft">
                                                {user.email} · {t('joined {when}', { when: ago(user.created_at) })}
                                            </div>
                                        </div>
                                        <span
                                            className={`groove rounded-full px-2.5 py-1 text-[11px] font-medium ${ROLES[user.role].tone}`}
                                        >
                                            {t(ROLES[user.role].label)}
                                        </span>
                                        {user.role === 'guest' && !invited.has(user.email) && (
                                            <Button size="sm" icon="plus" onClick={() => invite(user.email)}>
                                                {t('Invite')}
                                            </Button>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        ))}
                </div>
            </div>
        </Layout>
    );
}

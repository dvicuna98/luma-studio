import { Head } from '@inertiajs/react';
import { Logo } from '@/components/Layout';
import { ButtonLink } from '@/components/ui';

const TITLES: Record<number, string> = {
    403: 'This is not yours to open',
    404: 'Nothing lives here',
    409: 'That can no longer be done',
    419: 'The page sat open too long',
    429: 'Slow down a little',
    500: 'Something broke on our side',
    503: 'Back in a moment',
};

export default function Error({ error }: { error: { status: number; message?: string } }) {
    const title = TITLES[error.status] ?? 'Something went wrong';

    return (
        <div className="flex min-h-screen items-center justify-center p-6">
            <Head title={title} />
            <div className="glass max-w-md animate-pop p-10 text-center">
                <div className="mx-auto mb-6 flex size-16 animate-[bob_3s_ease-in-out_infinite] items-center justify-center">
                    <Logo size={56} />
                </div>
                <div className="font-mono text-sm text-accent">{error.status}</div>
                <h1 className="mt-1 text-2xl font-light">{title}</h1>
                <p className="mt-2 text-sm text-ink-soft">The page you asked for could not be shown.</p>
                <ButtonLink href="/" variant="accent" icon="home" className="mt-7">
                    Back home
                </ButtonLink>
            </div>
        </div>
    );
}

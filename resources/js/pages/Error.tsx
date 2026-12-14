import { Head } from '@inertiajs/react';
import { Logo } from '@/components/Layout';
import { ButtonLink } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';

const TITLES: Record<number, string> = {
    403: msg('This is not yours to open'),
    404: msg('Nothing lives here'),
    409: msg('That can no longer be done'),
    419: msg('The page sat open too long'),
    429: msg('Slow down a little'),
    500: msg('Something broke on our side'),
    503: msg('Back in a moment'),
};

export default function Error({ error }: { error: { status: number; message?: string } }) {
    const { t } = useLanguage();
    const title = t(TITLES[error.status] ?? msg('Something went wrong'));

    return (
        <div className="flex min-h-screen items-center justify-center p-6">
            <Head title={title} />
            <div className="glass max-w-md animate-pop p-10 text-center">
                <div className="mx-auto mb-6 flex size-16 animate-[bob_3s_ease-in-out_infinite] items-center justify-center">
                    <Logo size={56} />
                </div>
                <div className="font-mono text-sm text-accent">{error.status}</div>
                <h1 className="mt-1 text-2xl font-light">{title}</h1>
                <p className="mt-2 text-sm text-ink-soft">{t('The page you asked for could not be shown.')}</p>
                <ButtonLink href="/" variant="accent" icon="home" className="mt-7">
                    {t('Back home')}
                </ButtonLink>
            </div>
        </div>
    );
}

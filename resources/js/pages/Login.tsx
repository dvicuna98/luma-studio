import { Head, useForm } from '@inertiajs/react';
import { useMemo, useState } from 'react';
import Icon from '@/components/Icon';
import { LanguageToggle, Logo, ThemeToggle } from '@/components/Layout';
import SpriteThumb from '@/components/SpriteThumb';
import { Button, Field } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { artworkOf, categories, slots } from '@/lib/catalog';
import { isConfigured, signInWithGoogle } from '@/lib/firebase';
import { msg } from '@/lib/i18n';

/** A few of the launcher's sprites drifting about, two from each category. */
function Showcase() {
    const picks = useMemo(
        () =>
            categories
                .flatMap((category) => slots.filter((slot) => slot.category === category.key).slice(0, 2))
                .slice(0, 12)
                .map((slot) => ({ key: slot.key, art: artworkOf(slot) })),
        [],
    );

    return (
        <div className="grid grid-cols-4 gap-4" aria-hidden="true">
            {picks.map((pick, index) => (
                <div
                    key={pick.key}
                    className="soft flex aspect-square animate-[bob_4s_ease-in-out_infinite] items-center justify-center rounded-[20px]"
                    style={{ animationDelay: `${(index % 5) * -0.8}s` }}
                >
                    <SpriteThumb art={pick.art} box={64} />
                </div>
            ))}
        </div>
    );
}

export default function Login({ devLogin }: { devLogin: boolean }) {
    const google = useForm({ id_token: '' });
    const dev = useForm({ email: '' });
    const [failure, setFailure] = useState<string | null>(null);
    const [waiting, setWaiting] = useState(false);
    const { t, tm } = useLanguage();
    const problem = failure ? t(failure) : google.errors.id_token && tm(google.errors.id_token);

    const signIn = async () => {
        setFailure(null);
        setWaiting(true);

        try {
            const token = await signInWithGoogle();
            google.transform(() => ({ id_token: token }));
            google.post('/login', { onFinish: () => setWaiting(false) });
        } catch {
            setWaiting(false);
            setFailure(msg('The sign-in window was closed before finishing.'));
        }
    };

    return (
        <div className="relative flex min-h-screen items-center justify-center p-5">
            <Head title={t('Sign in')} />
            <div className="absolute top-5 right-5 flex items-center gap-2">
                <LanguageToggle />
                <ThemeToggle />
            </div>

            <div className="grid w-full max-w-5xl animate-page items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
                <section className="hidden lg:block">
                    <div className="mb-8 flex items-center gap-3">
                        <Logo size={40} />
                        <span className="text-xl font-semibold tracking-wide">LUMA Studio</span>
                    </div>
                    <h1 className="text-5xl leading-[1.1] font-light tracking-tight">
                        {t('Draw the island,')}
                        <br />
                        <span className="text-accent">{t('pixel by pixel.')}</span>
                    </h1>
                    <p className="mt-5 max-w-md text-ink-soft">
                        {t(
                            'Redesign every sprite of the LUMA launcher at its exact size, add items of your own, and send the pack for review.',
                        )}
                    </p>
                    <div className="mt-10 max-w-md">
                        <Showcase />
                    </div>
                </section>

                <section className="glass mx-auto w-full max-w-md p-8 sm:p-10">
                    <div className="mb-6 flex items-center gap-3 lg:hidden">
                        <Logo size={32} />
                        <span className="text-lg font-semibold tracking-wide">LUMA Studio</span>
                    </div>
                    <h2 className="text-2xl font-light">{t('Welcome')}</h2>
                    <p className="mt-1.5 text-sm text-ink-soft">
                        {t('Sign in to open your packs. Publishing is by invitation for now.')}
                    </p>

                    <Button
                        variant="accent"
                        size="lg"
                        icon="sparkle"
                        className="mt-7 w-full"
                        disabled={!isConfigured || waiting || google.processing}
                        onClick={() => void signIn()}
                    >
                        {waiting ? t('Waiting for Google…') : t('Continue with Google')}
                    </Button>

                    {!isConfigured && (
                        <p className="mt-3 flex items-start gap-2 text-xs text-ink-soft">
                            <Icon name="info" size={14} className="mt-0.5 shrink-0" />
                            {t(
                                'Google sign-in is not set up yet: the Firebase settings are missing from the environment.',
                            )}
                        </p>
                    )}
                    {problem && <p className="mt-3 animate-fade text-sm text-bad">{problem}</p>}

                    {devLogin && (
                        <form
                            className="mt-8 border-t border-ink/10 pt-6"
                            onSubmit={(event) => {
                                event.preventDefault();
                                dev.post('/dev-login');
                            }}
                        >
                            <div className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-[0.12em] text-warn uppercase">
                                <Icon name="alert" size={14} />
                                {t('Developer sign-in')}
                            </div>
                            <div className="flex items-start gap-3">
                                <Field
                                    className="flex-1"
                                    type="email"
                                    placeholder="you@example.com"
                                    aria-label={t('Email')}
                                    value={dev.data.email}
                                    onChange={(event) => dev.setData('email', event.target.value)}
                                    error={dev.errors.email && tm(dev.errors.email)}
                                    hint={t('Only on this machine, while developing.')}
                                />
                                <Button type="submit" disabled={dev.processing}>
                                    {t('Enter')}
                                </Button>
                            </div>
                        </form>
                    )}
                </section>
            </div>
        </div>
    );
}

import { Head, Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { LanguageToggle, Logo, ThemeToggle } from '@/components/Layout';
import { useAccounts } from '@/hooks/useAccounts';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';

/** The day this text last changed, shown to readers and worth updating with it. */
export const UPDATED = new Date(2026, 11, 9);

interface Access {
    what: string;
    why: string;
    leaves: string;
}

/** Everything the launcher can be allowed to read, and where that information goes. */
export const ACCESS: readonly Access[] = [
    {
        what: msg('Installed apps'),
        why: msg('To show them on the home screen and in the drawer, and to open them.'),
        leaves: msg('Never leaves the phone.'),
    },
    {
        what: msg('Contacts (optional)'),
        why: msg('So the search can find people as well as apps.'),
        leaves: msg('Never leaves the phone.'),
    },
    {
        what: msg('Calendar (optional)'),
        why: msg('So the living scene can mention an appointment that is about to start.'),
        leaves: msg('Never leaves the phone.'),
    },
    {
        what: msg('Notifications (optional)'),
        why: msg('To show a badge with the number of notifications on an app’s icon.'),
        leaves: msg('Never leaves the phone. Their content is not stored.'),
    },
    {
        what: msg('Usage statistics (optional)'),
        why: msg('So the living scene can remark on screen time and on how often the phone is unlocked.'),
        leaves: msg('Never leaves the phone.'),
    },
    {
        what: msg('Approximate location (optional)'),
        why: msg('So the sky of the living scene follows the weather and the daylight where you are.'),
        leaves: msg(
            'Coordinates rounded to about 10 km are sent to Open-Meteo to ask for the forecast. Nothing that identifies you goes with them.',
        ),
    },
    {
        what: msg('Photos (optional)'),
        why: msg('To choose pictures for the hidden folder’s gallery.'),
        leaves: msg('Never leaves the phone.'),
    },
    {
        what: msg('Fingerprint or face'),
        why: msg('To unlock the app lock and the hidden folder.'),
        leaves: msg('Handled by Android. LUMA only learns whether it matched.'),
    },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
    return (
        <section className="mt-12">
            <h2 className="text-2xl font-light tracking-tight">{title}</h2>
            <div className="mt-4 space-y-4 leading-relaxed text-ink-soft">{children}</div>
        </section>
    );
}

export default function Privacy() {
    const { t, date } = useLanguage();
    const accounts = useAccounts();
    const [writeBefore, writeAfter] = t(
        'To have your studio account, your packs or a message you sent deleted, or to ask anything about this page, write through the {link}.',
    ).split('{link}');

    return (
        <div className="min-h-screen">
            <Head title={t('Privacy policy')} />

            <header className="px-3 pt-3 sm:px-5">
                <nav className="glass mx-auto flex max-w-3xl items-center gap-2 rounded-[22px]! px-3 py-2">
                    <Link href="/about" className="mr-auto flex items-center gap-2.5 rounded-control px-2 py-1">
                        <Logo />
                        <span className="text-sm font-semibold tracking-[0.2em]">LUMA</span>
                    </Link>
                    <LanguageToggle />
                    <ThemeToggle />
                </nav>
            </header>

            <main className="mx-auto max-w-3xl animate-page px-5 pt-14 pb-24">
                <div className="mb-3 text-xs font-semibold tracking-[0.18em] text-accent uppercase">
                    {t('Last updated {date}', { date: date(UPDATED) })}
                </div>
                <h1 className="text-4xl leading-tight font-light tracking-tight sm:text-5xl">{t('Privacy policy')}</h1>
                <p className="mt-5 text-lg text-ink-soft">
                    {t(
                        'LUMA is a home screen for Android, and LUMA Studio is the website where its pixel art is drawn. This page says what each of them reads, what they keep and what leaves your device. The short version: the launcher has no account, no ads and no analytics, and almost everything it reads stays on your phone.',
                    )}
                </p>

                <Section title={t('The launcher')}>
                    <p>
                        {t(
                            'A launcher has to know which apps are installed to do its job. Everything else below is optional: each one is asked for when you turn on the feature that needs it, and LUMA works without it.',
                        )}
                    </p>
                    <ul className="space-y-3">
                        {ACCESS.map((access) => (
                            <li key={access.what} className="soft p-5">
                                <h3 className="font-medium text-ink">{t(access.what)}</h3>
                                <p className="mt-1 text-sm">{t(access.why)}</p>
                                <p className="mt-1 text-sm text-ink">{t(access.leaves)}</p>
                            </li>
                        ))}
                    </ul>
                    <p>
                        {t(
                            'Your layout, your settings and the state of your island are stored on the phone. If you have Android’s backup turned on, Android may copy them to your own Google account; the app lock code is left out of that backup. A backup file you export from the settings goes wherever you save it.',
                        )}
                    </p>
                    <p>
                        {t(
                            'Purchases are handled by Google Play. LUMA learns which items you own and never sees your payment details.',
                        )}
                    </p>
                </Section>

                <Section title={t('The studio')}>
                    <p>
                        {accounts
                            ? t(
                                  'Signing in uses your Google account through Firebase Authentication. The studio keeps your name, your email address and the identifier of that account, along with the packs you draw. A session cookie keeps you signed in; there are no advertising or tracking cookies.',
                              )
                            : t(
                                  'The studio is open: there is no account and nothing to sign in to. A cookie lets it recognise your browser, so the packs you draw stay yours; it keeps those packs and nothing about who you are. There are no advertising or tracking cookies.',
                              )}
                    </p>
                    <p>
                        {t(
                            'The forms on the landing page keep what you write: the message and, if you give them, your name, your email address and a link to your work. Your network address is used for a short time to limit how many messages one visitor can send, and is not stored with the message.',
                        )}
                    </p>
                </Section>

                <Section title={t('Who else is involved')}>
                    <ul className="list-disc space-y-2 pl-5">
                        <li>{t('Open-Meteo, for the weather forecast, when you allow the approximate location.')}</li>
                        <li>{t('Google Play, for purchases and for delivering the app.')}</li>
                        {accounts && <li>{t('Google Firebase, for signing in to the studio.')}</li>}
                    </ul>
                    <p>{t('Nothing is sold, and nothing is shared with anyone for advertising.')}</p>
                </Section>

                <Section title={t('Your choices')}>
                    <p>
                        {t(
                            'Every permission can be taken back in Android’s settings, and uninstalling LUMA removes what it stored on the phone.',
                        )}{' '}
                        {writeBefore}
                        <Link href="/about#feedback" className="text-accent hover:underline">
                            {t('feedback form')}
                        </Link>
                        {writeAfter}
                    </p>
                    <p>
                        {t(
                            'LUMA is not directed at children. If this policy changes, the new text is published here with a new date.',
                        )}
                    </p>
                </Section>
            </main>
        </div>
    );
}

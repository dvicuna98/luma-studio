import { Head, Link } from '@inertiajs/react';
import type { ReactNode } from 'react';
import { Logo, ThemeToggle } from '@/components/Layout';

/** The day this text last changed, shown to readers and worth updating with it. */
export const UPDATED = 'December 9, 2026';

interface Access {
    what: string;
    why: string;
    leaves: string;
}

/** Everything the launcher can be allowed to read, and where that information goes. */
export const ACCESS: readonly Access[] = [
    {
        what: 'Installed apps',
        why: 'To show them on the home screen and in the drawer, and to open them.',
        leaves: 'Never leaves the phone.',
    },
    {
        what: 'Contacts (optional)',
        why: 'So the search can find people as well as apps.',
        leaves: 'Never leaves the phone.',
    },
    {
        what: 'Calendar (optional)',
        why: 'So the living scene can mention an appointment that is about to start.',
        leaves: 'Never leaves the phone.',
    },
    {
        what: 'Notifications (optional)',
        why: 'To show a badge with the number of notifications on an app’s icon.',
        leaves: 'Never leaves the phone. Their content is not stored.',
    },
    {
        what: 'Usage statistics (optional)',
        why: 'So the living scene can remark on screen time and on how often the phone is unlocked.',
        leaves: 'Never leaves the phone.',
    },
    {
        what: 'Approximate location (optional)',
        why: 'So the sky of the living scene follows the weather and the daylight where you are.',
        leaves: 'Coordinates rounded to about 10 km are sent to Open-Meteo to ask for the forecast. Nothing that identifies you goes with them.',
    },
    {
        what: 'Photos (optional)',
        why: 'To choose pictures for the hidden folder’s gallery.',
        leaves: 'Never leaves the phone.',
    },
    {
        what: 'Fingerprint or face',
        why: 'To unlock the app lock and the hidden folder.',
        leaves: 'Handled by Android. LUMA only learns whether it matched.',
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
    return (
        <div className="min-h-screen">
            <Head title="Privacy policy" />

            <header className="px-3 pt-3 sm:px-5">
                <nav className="glass mx-auto flex max-w-3xl items-center gap-2 rounded-[22px]! px-3 py-2">
                    <Link href="/about" className="mr-auto flex items-center gap-2.5 rounded-control px-2 py-1">
                        <Logo />
                        <span className="text-sm font-semibold tracking-[0.2em]">LUMA</span>
                    </Link>
                    <ThemeToggle />
                </nav>
            </header>

            <main className="mx-auto max-w-3xl animate-page px-5 pt-14 pb-24">
                <div className="mb-3 text-xs font-semibold tracking-[0.18em] text-accent uppercase">
                    Last updated {UPDATED}
                </div>
                <h1 className="text-4xl leading-tight font-light tracking-tight sm:text-5xl">Privacy policy</h1>
                <p className="mt-5 text-lg text-ink-soft">
                    LUMA is a home screen for Android, and LUMA Studio is the website where its pixel art is drawn. This
                    page says what each of them reads, what they keep and what leaves your device. The short version:
                    the launcher has no account, no ads and no analytics, and almost everything it reads stays on your
                    phone.
                </p>

                <Section title="The launcher">
                    <p>
                        A launcher has to know which apps are installed to do its job. Everything else below is
                        optional: each one is asked for when you turn on the feature that needs it, and LUMA works
                        without it.
                    </p>
                    <ul className="space-y-3">
                        {ACCESS.map((access) => (
                            <li key={access.what} className="soft p-5">
                                <h3 className="font-medium text-ink">{access.what}</h3>
                                <p className="mt-1 text-sm">{access.why}</p>
                                <p className="mt-1 text-sm text-ink">{access.leaves}</p>
                            </li>
                        ))}
                    </ul>
                    <p>
                        Your layout, your settings and the state of your island are stored on the phone. If you have
                        Android’s backup turned on, Android may copy them to your own Google account; the app lock code
                        is left out of that backup. A backup file you export from the settings goes wherever you save
                        it.
                    </p>
                    <p>
                        Purchases are handled by Google Play. LUMA learns which items you own and never sees your
                        payment details.
                    </p>
                </Section>

                <Section title="The studio">
                    <p>
                        Signing in uses your Google account through Firebase Authentication. The studio keeps your name,
                        your email address and the identifier of that account, along with the packs you draw. A session
                        cookie keeps you signed in; there are no advertising or tracking cookies.
                    </p>
                    <p>
                        The forms on the landing page keep what you write: the message and, if you give them, your name,
                        your email address and a link to your work. Your network address is used for a short time to
                        limit how many messages one visitor can send, and is not stored with the message.
                    </p>
                </Section>

                <Section title="Who else is involved">
                    <ul className="list-disc space-y-2 pl-5">
                        <li>Open-Meteo, for the weather forecast, when you allow the approximate location.</li>
                        <li>Google Play, for purchases and for delivering the app.</li>
                        <li>Google Firebase, for signing in to the studio.</li>
                    </ul>
                    <p>Nothing is sold, and nothing is shared with anyone for advertising.</p>
                </Section>

                <Section title="Your choices">
                    <p>
                        Every permission can be taken back in Android’s settings, and uninstalling LUMA removes what it
                        stored on the phone. To have your studio account, your packs or a message you sent deleted, or
                        to ask anything about this page, write through the{' '}
                        <Link href="/about#feedback" className="text-accent hover:underline">
                            feedback form
                        </Link>
                        .
                    </p>
                    <p>
                        LUMA is not directed at children. If this policy changes, the new text is published here with a
                        new date.
                    </p>
                </Section>
            </main>
        </div>
    );
}

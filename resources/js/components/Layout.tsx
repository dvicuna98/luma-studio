import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import { useAccounts } from '@/hooks/useAccounts';
import { setLanguage, useLanguage } from '@/hooks/useLanguage';
import { useTheme } from '@/hooks/useTheme';
import { LANGUAGES, msg } from '@/lib/i18n';
import type { Role, SharedProps } from '@/types';
import Icon, { type IconName } from './Icon';
import TourHost, { TourButton } from './tour/TourHost';
import { IconButton } from './ui';

interface NavItem {
    href: string;
    /** The English name, which also names the link for the tours. */
    label: string;
    icon: IconName;
    /** Whether the link is the current page for `path`. */
    matches: (path: string) => boolean;
}

const NAV: NavItem[] = [
    { href: '/', label: msg('Home'), icon: 'home', matches: (path) => path === '/' },
    { href: '/packs', label: msg('Packs'), icon: 'packs', matches: (path) => path.startsWith('/packs') },
    { href: '/catalog', label: msg('Catalog'), icon: 'catalog', matches: (path) => path.startsWith('/catalog') },
    { href: '/guide', label: msg('Guide'), icon: 'guide', matches: (path) => path.startsWith('/guide') },
];

const ADMIN_NAV: NavItem[] = [
    { href: '/admin', label: msg('Overview'), icon: 'chart', matches: (path) => path === '/admin' },
    {
        href: '/admin/reviews',
        label: msg('Reviews'),
        icon: 'inbox',
        matches: (path) => path.startsWith('/admin/reviews'),
    },
    {
        href: '/admin/messages',
        label: msg('Messages'),
        icon: 'mail',
        matches: (path) => path.startsWith('/admin/messages'),
    },
    {
        href: '/admin/invites',
        label: msg('Creators'),
        icon: 'people',
        matches: (path) => path.startsWith('/admin/invites'),
    },
];

const ROLES: Record<Role, string> = {
    guest: msg('Guest'),
    visitor: msg('Visitor'),
    creator: msg('Creator'),
    admin: msg('Owner'),
};

/** The studio's mark: a little island of pixels. */
export function Logo({ size = 28 }: { size?: number }) {
    return (
        <svg width={size} height={size} viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
            <path d="M3 0h2v1h1v1h1v2H1V2h1V1h1z" fill="var(--luma-accent)" />
            <path d="M3 1h1v1H3zM2 2h1v1H2z" fill="var(--luma-accent-soft)" />
            <path d="M1 4h6v1H6v1H5v1H3V6H2V5H1z" fill="var(--luma-ice)" />
            <path d="M3 7h2v1H3z" fill="var(--luma-ink-soft)" />
        </svg>
    );
}

export function ThemeToggle() {
    const [theme, toggle] = useTheme();
    const { t } = useLanguage();

    return (
        <IconButton
            icon={theme === 'dark' ? 'sun' : 'moon'}
            label={theme === 'dark' ? t('Switch to light mode') : t('Switch to dark mode')}
            data-tour="theme"
            onClick={toggle}
        />
    );
}

/** Switches between the studio's languages, showing the one in use. */
export function LanguageToggle() {
    const { language, t } = useLanguage();
    const next = LANGUAGES[(LANGUAGES.findIndex((entry) => entry.code === language) + 1) % LANGUAGES.length];
    const label = t('Show the studio in {language}', { language: next.name });

    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            data-tour="language"
            lang={next.code}
            className="control shrink-0 text-[11px] font-semibold tracking-wider uppercase"
            style={{ width: 36, height: 36 }}
            onClick={() => setLanguage(next.code)}
        >
            {language}
        </button>
    );
}

function NavLink({ item, path, badge }: { item: NavItem; path: string; badge?: number | null }) {
    const { t } = useLanguage();
    const active = item.matches(path);

    return (
        <Link
            href={item.href}
            aria-current={active ? 'page' : undefined}
            data-tour={`nav-${item.label.toLowerCase()}`}
            className={`relative flex shrink-0 items-center gap-2 rounded-[12px] px-3 py-2 text-sm font-medium transition-all duration-200 ${
                active ? 'groove text-accent' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
            }`}
        >
            <Icon name={item.icon} size={16} />
            <span className="hidden md:inline">{t(item.label)}</span>
            {badge ? (
                <span className="flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-semibold text-on-accent">
                    {badge}
                </span>
            ) : null}
        </Link>
    );
}

/** Messages the server leaves for the next page: what was just done, or why it could not be. */
function Toasts() {
    const { tm } = useLanguage();
    const flash = usePage().flash as { toast?: string; error?: string } | undefined;
    const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null);

    useEffect(() => {
        const text = flash?.error ?? flash?.toast;
        if (!text) return;

        setMessage({ text, bad: flash?.error !== undefined });
        const timer = window.setTimeout(() => setMessage(null), 3800);

        return () => window.clearTimeout(timer);
    }, [flash]);

    if (!message) return null;

    return (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-[60] flex justify-center px-4" role="status">
            <div className="glass flex animate-toast items-center gap-2.5 rounded-full! px-5 py-2.5 text-sm font-medium">
                <Icon
                    name={message.bad ? 'alert' : 'check'}
                    size={16}
                    className={message.bad ? 'text-bad' : 'text-good'}
                />
                {tm(message.text)}
            </div>
        </div>
    );
}

export { Toasts };

interface Props {
    title: string;
    children: ReactNode;
    /** Lets a page use the full width instead of the reading column. */
    wide?: boolean;
}

export default function Layout({ title, children, wide = false }: Props) {
    const page = usePage<SharedProps>();
    const { auth, name, review_queue: waiting, message_queue: unread } = page.props;
    const badges: Record<string, number | null | undefined> = { '/admin/reviews': waiting, '/admin/messages': unread };
    const path = page.url.split('?')[0];
    const user = auth.user;
    // An open studio has nobody to sign out and no owner's pages: there are no accounts in it.
    const accounts = useAccounts();
    const { t } = useLanguage();

    return (
        <div className="min-h-screen">
            <Head title={title} />

            <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
                <nav
                    className={`glass mx-auto flex items-center gap-2 rounded-[22px]! px-3 py-2 ${wide ? 'max-w-[1500px]' : 'max-w-6xl'}`}
                >
                    <Link href="/" className="mr-1 flex shrink-0 items-center gap-2.5 rounded-control px-2 py-1">
                        <Logo />
                        <span className="hidden text-sm font-semibold tracking-wide sm:inline">{name}</span>
                    </Link>

                    <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto scroll-soft">
                        {NAV.map((item) => (
                            <NavLink key={item.href} item={item} path={path} />
                        ))}
                        {accounts && user?.role === 'admin' && (
                            <>
                                <span className="mx-1.5 h-5 w-px shrink-0 bg-ink/15" />
                                {ADMIN_NAV.map((item) => (
                                    <NavLink key={item.href} item={item} path={path} badge={badges[item.href]} />
                                ))}
                            </>
                        )}
                    </div>

                    {user && <TourButton />}
                    <LanguageToggle />
                    <ThemeToggle />
                    {accounts && user && (
                        <>
                            <div className="hidden min-w-0 px-2 text-right leading-tight lg:block">
                                <div className="truncate text-xs font-medium">{user.name}</div>
                                <div className="text-[10px] tracking-wider text-accent uppercase">
                                    {t(ROLES[user.role])}
                                </div>
                            </div>
                            <IconButton icon="signOut" label={t('Sign out')} onClick={() => router.post('/logout')} />
                        </>
                    )}
                </nav>
            </header>

            <Toasts />
            {user && <TourHost />}

            <main className={`mx-auto animate-page px-4 pt-8 pb-20 sm:px-6 ${wide ? 'max-w-[1500px]' : 'max-w-6xl'}`}>
                {children}
            </main>

            <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-4 pb-8 text-xs text-ink-soft">
                <Link href="/about" className="hover:text-ink">
                    {t('About LUMA')}
                </Link>
                <Link href="/about#artists" className="hover:text-ink">
                    {t('For artists')}
                </Link>
                <Link href="/about#feedback" className="hover:text-ink">
                    {t('Feedback and bugs')}
                </Link>
                <Link href="/privacy" className="hover:text-ink">
                    {t('Privacy')}
                </Link>
            </footer>
        </div>
    );
}

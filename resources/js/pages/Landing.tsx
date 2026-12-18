import { Head, Link, usePage } from '@inertiajs/react';
import { useEffect, useMemo, type ReactNode } from 'react';
import Icon, { type IconName } from '@/components/Icon';
import IslandScene from '@/components/landing/IslandScene';
import { ArtistForm, FeedbackForm } from '@/components/landing/MessageForms';
import Pixel from '@/components/landing/Pixel';
import Waves, { Ribbons } from '@/components/landing/Waves';
import { LanguageToggle, Logo, ThemeToggle, Toasts } from '@/components/Layout';
import { ButtonLink } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import type { Artwork } from '@/lib/artwork';
import { artworkOf, slotOf, slots } from '@/lib/catalog';
import { msg } from '@/lib/i18n';
import { fromRows } from '@/lib/scenery';
import type { SharedProps } from '@/types';

const SECTIONS = [
    { href: '#luma', label: msg('The launcher') },
    { href: '#studio', label: msg('The studio') },
    { href: '#artists', label: msg('Artists') },
    { href: '#feedback', label: msg('Feedback') },
];

const SUN = fromRows(
    [
        '   ooooo   ',
        '  ooyyyoo  ',
        ' ooyyyyyoo ',
        'ooyyywyyyoo',
        'oyyywwwyyyo',
        'oyyywwwyyyo',
        'oyyyywyyyyo',
        'ooyyyyyyyoo',
        ' ooyyyyyoo ',
        '  ooyyyoo  ',
        '   ooooo   ',
    ],
    { o: '#ffd24a', y: '#ffe27a', w: '#fff6c8' },
);
const MOON = fromRows(
    [
        '   wwww    ',
        '  wwwwww   ',
        ' wwwwss    ',
        'wwwwss     ',
        'wwwws      ',
        'wwwws      ',
        'wwwwss     ',
        ' wwwwss   s',
        '  wwwwwwww ',
        '   wwwww   ',
    ],
    { w: '#f6fafd', s: '#c4d2e2' },
);

const CLOUD = fromRows(
    [
        '      wwwwww         ',
        '    wwwwwwwwww  www  ',
        '  wwwwwwwwwwwwwwwwww ',
        ' wwwwwwwwwwwwwwwwwwww',
        'wwwwwwwwwwwwwwwwwwwww',
        'sswwwwwwwwwwwwwwwwwss',
        '  sssssssssssssssss  ',
    ],
    { w: '#ffffff', s: '#dde7f5' },
);

/** Where the night's stars sit, as shares of the sky, and how long each takes to twinkle. */
const STARS = [
    [6, 14, 3.1],
    [14, 38, 4.4],
    [22, 9, 2.7],
    [31, 26, 5.2],
    [43, 7, 3.6],
    [57, 17, 4.9],
    [66, 33, 2.9],
    [74, 11, 4.1],
    [83, 27, 3.3],
    [92, 8, 5.6],
    [96, 41, 3.9],
    [3, 52, 4.7],
];

const CLOUDS = [
    { top: '12%', seconds: 95, delay: -20, px: 3 },
    { top: '27%', seconds: 130, delay: -75, px: 2 },
    { top: '44%', seconds: 110, delay: -50, px: 4 },
    { top: '6%', seconds: 150, delay: -110, px: 2 },
];

function drawing(key: string): Artwork | null {
    const slot = slotOf(key);

    return slot ? artworkOf(slot) : null;
}

/** Shows a launcher sprite by name, at the pixel size of whatever holds it. */
function Sprite({ name, className }: { name: string; className?: string }) {
    const art = useMemo(() => drawing(name), [name]);

    return art ? <Pixel art={art} className={className} /> : null;
}

/** Things fade up into place the first time they scroll into view. Without scripts they are simply there. */
function useReveal() {
    useEffect(() => {
        const targets = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
        if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches)
            return;

        document.documentElement.classList.add('reveals');
        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;

                    entry.target.classList.add('is-shown');
                    observer.unobserve(entry.target);
                }
            },
            { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
        );
        targets.forEach((target) => observer.observe(target));

        return () => {
            observer.disconnect();
            document.documentElement.classList.remove('reveals');
        };
    }, []);
}

function Sky() {
    return (
        <div className="sky absolute inset-0 overflow-hidden" aria-hidden="true">
            <div className="sky-day absolute top-[14%] right-[12%] [--px:5] sm:[--px:7]">
                <Pixel art={SUN} className="animate-[bob_6s_ease-in-out_infinite]" />
            </div>
            <div className="sky-night absolute inset-0">
                <div className="absolute top-[13%] right-[13%] [--px:5] sm:[--px:7]">
                    <Pixel art={MOON} className="animate-[bob_7s_ease-in-out_infinite]" />
                </div>
                {STARS.map(([left, top, seconds]) => (
                    <span
                        key={`${left}-${top}`}
                        className="star"
                        style={{ left: `${left}%`, top: `${top}%`, animationDuration: `${seconds}s` }}
                    />
                ))}
            </div>
            {CLOUDS.map((each) => (
                <div
                    key={each.top}
                    className="cloud"
                    style={{
                        top: each.top,
                        animationDuration: `${each.seconds}s`,
                        animationDelay: `${each.delay}s`,
                        ['--px' as string]: each.px,
                    }}
                >
                    <Pixel art={CLOUD} />
                </div>
            ))}
        </div>
    );
}

function Eyebrow({ children }: { children: ReactNode }) {
    return <div className="mb-3 text-xs font-semibold tracking-[0.18em] text-accent uppercase">{children}</div>;
}

function SectionTitle({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
    return (
        <header className="mx-auto mb-12 max-w-2xl text-center" data-reveal>
            <Eyebrow>{eyebrow}</Eyebrow>
            <h2 className="text-3xl leading-tight font-light tracking-tight sm:text-5xl">{title}</h2>
            {children && <p className="mt-4 text-ink-soft sm:text-lg">{children}</p>}
        </header>
    );
}

const FEATURES: { sprites: string[]; title: string; text: string }[] = [
    {
        sprites: ['sunflowerIcon', 'catSitting', 'chicken'],
        title: msg('An island that lives'),
        text: msg(
            'Plant crops and come back to harvest them. Keep animals. Share the place with a cat that naps, wanders and has routines of its own, under a sky that follows your day.',
        ),
    },
    {
        sprites: ['lantern', 'star', 'heart'],
        title: msg('Glass and soft relief'),
        text: msg(
            'Panels of liquid glass with a wave for an edge, and cards and keys moulded out of the surface. Light, dark or on a schedule, and themes that are one small file.',
        ),
    },
    {
        sprites: ['bag', 'coin', 'hand'],
        title: msg('A launcher first'),
        text: msg(
            'A drawer with tabs, folders, a dock with pages, search across apps and contacts, gestures, widgets, icon packs, hidden apps and backups. The island never gets in the way of your phone.',
        ),
    },
];

const HOME_ICONS = ['heart', 'star', 'coin', 'bag', 'carrotIcon', 'sunflowerIcon', 'tomatoIcon', 'pumpkinIcon'];
const DOCK_ICONS = ['hand', 'hoe', 'shovel', 'move'];

/** A phone holding the launcher's home screen, drawn with the page's own surfaces. */
function Phone() {
    return (
        <div className="soft relative mx-auto w-[280px] rounded-[44px]! p-3" aria-hidden="true">
            <div className="groove relative h-[540px] overflow-hidden rounded-[34px]!">
                <div className="sky absolute inset-x-0 top-0 h-[250px]">
                    <div className="absolute top-5 left-5 font-mono text-[11px] font-medium text-ink/70">9:41</div>
                    <div className="absolute inset-x-0 top-9 flex animate-[bob_5s_ease-in-out_infinite] justify-center [--px:1.2]">
                        <IslandScene />
                    </div>
                </div>
                <div className="phone-panel absolute inset-x-0 bottom-0 h-[318px]">
                    <Ribbons className="opacity-60" />
                    <div className="relative grid grid-cols-4 gap-x-3 gap-y-4 px-5 pt-14 [--px:2]">
                        {HOME_ICONS.map((name) => (
                            <span
                                key={name}
                                className="soft-sm flex aspect-square items-center justify-center rounded-[14px]!"
                            >
                                <Sprite name={name} />
                            </span>
                        ))}
                    </div>
                    <div className="glass absolute inset-x-4 bottom-4 grid grid-cols-4 gap-3 rounded-[22px]! p-2.5 [--px:2]">
                        {DOCK_ICONS.map((name) => (
                            <span
                                key={name}
                                className="soft-sm flex aspect-square items-center justify-center rounded-[14px]!"
                            >
                                <Sprite name={name} />
                            </span>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

/** A point the page makes, and how it reads in an open studio, where nothing is sent or reviewed. */
interface Point {
    icon: IconName;
    title: string;
    text: string;
    open?: { title: string; text: string };
}

/** The point as this studio makes it. */
const pointFor = (point: Point, accounts: boolean): Point => (accounts ? point : { ...point, ...point.open });

const STEPS: Point[] = [
    {
        icon: 'catalog',
        title: msg('Pick a sprite'),
        text: msg('Every drawing the launcher ships with is in the catalog, with the size it must keep.'),
    },
    {
        icon: 'pencil',
        title: msg('Redraw it'),
        text: msg('A full pixel editor in the browser: selections, symmetry, shading, or start from a picture.'),
    },
    {
        icon: 'send',
        title: msg('Send the pack'),
        text: msg('When nothing is missing, send it. A person reviews it and answers.'),
        open: {
            title: msg('Take the pack with you'),
            text: msg('When nothing is missing, download it as a .luma file and open it with LUMA on your phone.'),
        },
    },
];

/** The launcher's sprites sliding by in two rows, to show how much there is to redraw. */
function Parade() {
    const rows = useMemo(() => {
        const shown = slots.filter((slot) => slot.width <= 60 && slot.height <= 70 && slot.category !== 'hud');

        // Dealt out in turn, so both rows mix the tall sprites with the small ones.
        return [0, 1]
            .map((parity) => shown.filter((_, index) => index % 2 === parity))
            .map((row) => row.map((slot) => ({ key: slot.key, art: artworkOf(slot) })));
    }, []);

    return (
        <div className="parade space-y-4 [--px:2]" aria-hidden="true">
            {rows.map((row, index) => (
                <div key={row[0].key} className={`parade-row ${index === 1 ? 'parade-back' : ''}`}>
                    {[...row, ...row].map((item, position) => (
                        <span
                            key={`${item.key}-${position}`}
                            className="soft-sm flex h-24 min-w-24 shrink-0 items-end justify-center rounded-[20px]! px-3 pb-3"
                        >
                            <Pixel art={item.art} style={{ maxHeight: 72, width: 'auto' }} />
                        </span>
                    ))}
                </div>
            ))}
        </div>
    );
}

const PERKS: Point[] = [
    {
        icon: 'sparkle',
        title: msg('Your style on the island'),
        text: msg('Redraw the house, the trees, the cat. A pack can change the whole look of the launcher.'),
    },
    {
        icon: 'crop',
        title: msg('Real sizes, real tools'),
        text: msg('The studio knows the size of every sprite, so what you draw drops straight into place.'),
    },
    {
        icon: 'people',
        title: msg('Reviewed by a person'),
        text: msg(
            'Every pack is looked at before it ships. You get an answer, and notes when something needs a change.',
        ),
        open: {
            title: msg('A pack is one file'),
            text: msg(
                'A pack leaves the studio as a .luma file. Open it with LUMA, or pass it to a friend: no store in between.',
            ),
        },
    },
    {
        icon: 'check',
        title: msg('Start today'),
        text: msg('Anyone can sign in and draw one pack as a guest. Joining opens exporting and sending for review.'),
        open: {
            title: msg('Start today'),
            text: msg('No account and nothing to install. Open the studio, draw, and take your pack out.'),
        },
    },
];

function Perk({ icon, title, text }: { icon: IconName; title: string; text: string }) {
    const { t } = useLanguage();

    return (
        <li className="flex gap-4">
            <span className="groove flex size-11 shrink-0 items-center justify-center rounded-full text-accent">
                <Icon name={icon} size={19} />
            </span>
            <div>
                <h3 className="font-medium">{t(title)}</h3>
                <p className="mt-0.5 text-sm text-ink-soft">{t(text)}</p>
            </div>
        </li>
    );
}

export default function Landing() {
    const { auth, accounts } = usePage<SharedProps>().props;
    const signedIn = auth.user !== null;
    // The way into the studio: its home for whoever is in already, the sign-in page where it has accounts,
    // and where it has none, a request for a corner of one's own.
    const studio = signedIn
        ? { href: '/' }
        : accounts
          ? { href: '/login' }
          : ({ href: '/visit', method: 'post', as: 'button' } as const);
    const { t } = useLanguage();
    const [joinBefore, joinAfter] = t('Join the {family}').split('{family}');

    useReveal();

    return (
        <div className="landing relative">
            <Head title={t('LUMA, the launcher with an island')} />
            <Toasts />

            <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-5">
                <nav className="glass mx-auto flex max-w-6xl items-center gap-2 rounded-[22px]! px-3 py-2">
                    <a href="#top" className="mr-2 flex shrink-0 items-center gap-2.5 rounded-control px-2 py-1">
                        <Logo />
                        <span className="text-sm font-semibold tracking-[0.2em]">LUMA</span>
                    </a>
                    <div className="hidden flex-1 items-center gap-1 md:flex">
                        {SECTIONS.map((section) => (
                            <a
                                key={section.href}
                                href={section.href}
                                className="rounded-[12px] px-3 py-2 text-sm font-medium text-ink-soft transition-colors duration-200 hover:bg-ink/5 hover:text-ink"
                            >
                                {t(section.label)}
                            </a>
                        ))}
                    </div>
                    <div className="ml-auto flex items-center gap-2">
                        <LanguageToggle />
                        <ThemeToggle />
                        <ButtonLink
                            {...studio}
                            variant="accent"
                            size="sm"
                            icon={signedIn || !accounts ? 'forward' : undefined}
                        >
                            {signedIn || !accounts ? t('Open the studio') : t('Sign in')}
                        </ButtonLink>
                    </div>
                </nav>
            </header>

            <section id="top" className="relative flex min-h-[100svh] flex-col overflow-hidden pt-24">
                <Sky />

                <div className="relative mx-auto grid w-full max-w-6xl flex-1 items-center gap-6 px-5 pb-28 lg:grid-cols-[1.1fr_auto] lg:gap-8">
                    <div className="animate-page text-center lg:text-left">
                        <Eyebrow>{t('LUMA · Android launcher')}</Eyebrow>
                        <h1 className="text-5xl leading-[1.04] font-light tracking-tight sm:text-6xl lg:text-[3.4rem] 2xl:text-7xl">
                            {t('Your home screen,')}
                            <br />
                            <span className="text-accent">{t('with an island on it.')}</span>
                        </h1>
                        <p className="mx-auto mt-6 max-w-xl text-ink-soft sm:text-lg lg:mx-0">
                            {t(
                                'LUMA is a calm launcher made of soft surfaces and liquid glass. Above your apps lives a small pixel island that grows crops, keeps animals and follows the hours of your day.',
                            )}
                        </p>
                        <div className="mt-9 flex flex-wrap justify-center gap-3 lg:justify-start">
                            <a href="#luma" className="control control-accent h-12 px-6 text-base">
                                {t('Meet LUMA')}
                            </a>
                            <a href="#artists" className="control h-12 px-6 text-base">
                                <Icon name="pencil" size={18} />
                                {t('Draw for LUMA')}
                            </a>
                        </div>
                    </div>

                    <div className="hero-island flex animate-rise justify-center">
                        <div className="island-float">
                            <IslandScene />
                            <div className="island-shadow" />
                        </div>
                    </div>
                </div>

                <Waves />
            </section>

            <div className="liquid relative">
                <Ribbons className="opacity-70" />

                <section id="luma" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 pt-16 pb-24">
                    <SectionTitle eyebrow={t('The launcher')} title={t('A quiet place to keep your apps')}>
                        {t(
                            'Most home screens ask for attention. LUMA gives a little back: something small and alive to look at each time you unlock your phone.',
                        )}
                    </SectionTitle>

                    <div className="grid items-center gap-12 lg:grid-cols-[1fr_auto]">
                        <ul className="stagger-reveal space-y-5">
                            {FEATURES.map((feature) => (
                                <li key={feature.title} className="soft lift flex gap-5 p-6" data-reveal>
                                    <div className="groove flex h-20 w-28 shrink-0 items-end justify-center gap-2 rounded-[18px] pb-4 [--px:2]">
                                        {feature.sprites.map((name) => (
                                            <Sprite key={name} name={name} />
                                        ))}
                                    </div>
                                    <div>
                                        <h3 className="text-lg font-medium">{t(feature.title)}</h3>
                                        <p className="mt-1 text-sm leading-relaxed text-ink-soft">{t(feature.text)}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                        <div data-reveal>
                            <Phone />
                        </div>
                    </div>
                </section>

                <section id="studio" className="relative scroll-mt-24 py-24">
                    <div className="mx-auto max-w-6xl px-5">
                        <SectionTitle eyebrow={t('The studio')} title={t('Every pixel of it can be redrawn')}>
                            {t(
                                "LUMA Studio is where the island's art is made. It runs in the browser and already holds every sprite the launcher uses, {count} of them.",
                                { count: slots.length },
                            )}
                        </SectionTitle>
                    </div>

                    <div data-reveal>
                        <Parade />
                    </div>

                    <div className="mx-auto mt-14 max-w-6xl px-5">
                        <ol className="grid gap-5 md:grid-cols-3">
                            {STEPS.map((each) => pointFor(each, accounts)).map((step, index) => (
                                <li key={step.title} className="soft p-6" data-reveal>
                                    <div className="mb-4 flex items-center justify-between">
                                        <span className="groove flex size-11 items-center justify-center rounded-full text-accent">
                                            <Icon name={step.icon} size={20} />
                                        </span>
                                        <span className="font-mono text-3xl font-light text-ink-soft/40">
                                            {index + 1}
                                        </span>
                                    </div>
                                    <h3 className="font-medium">{t(step.title)}</h3>
                                    <p className="mt-1 text-sm text-ink-soft">{t(step.text)}</p>
                                </li>
                            ))}
                        </ol>
                        <div className="mt-10 flex justify-center" data-reveal>
                            <ButtonLink {...studio} variant="accent" size="lg" icon="forward">
                                {t('Open the studio')}
                            </ButtonLink>
                        </div>
                    </div>
                </section>

                <section id="artists" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 py-24">
                    <div className="grid items-start gap-12 lg:grid-cols-[1fr_1.05fr]">
                        <div data-reveal>
                            <Eyebrow>{t('For artists')}</Eyebrow>
                            <h2 className="text-3xl leading-tight font-light tracking-tight sm:text-5xl">
                                {joinBefore}
                                <span className="text-accent">{t('LUMA family')}</span>
                                {joinAfter}
                            </h2>
                            <p className="mt-4 max-w-lg text-ink-soft sm:text-lg">
                                {t(
                                    'The island is small, which is why every drawing on it matters. If you love pixel art, we would like to see the island the way you would draw it.',
                                )}
                            </p>
                            <div className="mt-8 flex items-end gap-4 [--px:3]">
                                <Sprite name="catSitting" className="animate-[bob_3s_ease-in-out_infinite]" />
                                <Sprite name="scarecrow" />
                                <Sprite name="sapling" />
                                <Sprite name="mushrooms" />
                                <Sprite name="chicken" className="animate-[bob_2.2s_ease-in-out_infinite]" />
                            </div>
                            <ul className="mt-10 space-y-6">
                                {PERKS.map((each) => pointFor(each, accounts)).map((perk) => (
                                    <Perk key={perk.title} icon={perk.icon} title={perk.title} text={perk.text} />
                                ))}
                            </ul>
                        </div>

                        <div className="glass p-6 sm:p-8" data-reveal>
                            <h3 className="text-xl font-light">{t('Ask to join')}</h3>
                            <p className="mt-1.5 mb-6 text-sm text-ink-soft">
                                {accounts
                                    ? t(
                                          'Tell us who you are. If it is a match, your address is invited and the studio opens up.',
                                      )
                                    : t(
                                          'Tell us who you are. If it is a match, we write to you about making packs that ship with LUMA.',
                                      )}
                            </p>
                            <ArtistForm />
                        </div>
                    </div>
                </section>

                <section id="feedback" className="relative mx-auto max-w-6xl scroll-mt-24 px-5 py-24">
                    <SectionTitle eyebrow={t('Feedback')} title={t('Help shape LUMA')}>
                        {t(
                            'An idea for the launcher, or something that does not work as it should? Write it here. For a bug, the steps that make it happen again are worth more than anything else.',
                        )}
                    </SectionTitle>

                    <div className="mx-auto max-w-2xl">
                        <div className="glass p-6 sm:p-8" data-reveal>
                            <FeedbackForm />
                        </div>
                    </div>
                </section>

                <footer className="relative border-t border-ink/10">
                    <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-5 px-5 py-9">
                        <div className="flex items-center gap-3">
                            <Logo size={30} />
                            <div className="leading-tight">
                                <div className="text-sm font-semibold tracking-[0.2em]">LUMA</div>
                                <div className="text-xs text-ink-soft">{t('A launcher with an island on it.')}</div>
                            </div>
                        </div>
                        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-soft">
                            {SECTIONS.map((section) => (
                                <a key={section.href} href={section.href} className="hover:text-ink">
                                    {t(section.label)}
                                </a>
                            ))}
                            <Link {...studio} className="hover:text-ink">
                                {t('Studio')}
                            </Link>
                            <Link href="/privacy" className="hover:text-ink">
                                {t('Privacy')}
                            </Link>
                            <a href="/llms.txt" className="hover:text-ink">
                                {t('For AI assistants')}
                            </a>
                        </nav>
                        <div className="flex items-end gap-2 [--px:2]">
                            <Sprite name="catSleeping" />
                            <Sprite name="mug" />
                        </div>
                    </div>
                </footer>
            </div>
        </div>
    );
}

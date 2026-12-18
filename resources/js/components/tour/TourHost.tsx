import { router, usePage } from '@inertiajs/react';
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Icon from '@/components/Icon';
import { Button, IconButton, Modal } from '@/components/ui';
import { useAccounts } from '@/hooks/useAccounts';
import { useLanguage } from '@/hooks/useLanguage';
import { tours, useTours } from '@/hooks/useTours';
import { msg } from '@/lib/i18n';
import {
    AREAS,
    areaOf,
    offerFor,
    placeCard,
    suggestions,
    tourById,
    toursOf,
    type Box,
    type Placement,
    type Tour,
    type TourArea,
    type TourStep,
} from '@/lib/tours';

const CARD_WIDTH = 330;
/** How far the lit frame stands off the element it frames. */
const HALO = 6;

/** What the queued panel says of each area: where the tour runs and that it starts there by itself. */
const ARRIVAL: Record<TourArea, string> = {
    studio: msg('This tour runs on the home page. It starts by itself as soon as you get there.'),
    pack: msg('This tour runs inside a pack. It starts by itself as soon as you get there.'),
    landscape: msg(
        'This tour runs on the page of a landscape. It starts by itself as soon as you get there: open one from the Landscapes section of a pack.',
    ),
    editor: msg(
        'This tour runs in the editor. It starts by itself as soon as you get there: open any sprite of a pack.',
    ),
};

/** The button that opens the list of tours. */
export function TourButton() {
    const { t } = useLanguage();

    return <IconButton icon="help" label={t('Guided tours')} data-tour="tours" onClick={tours.openMenu} />;
}

const sameBox = (a: Box | null, b: Box | null) =>
    a === b || (a !== null && b !== null && a.x === b.x && a.y === b.y && a.width === b.width && a.height === b.height);

/** Where a step's element is on screen right now, or null when it is missing or hidden. */
function boxOf(step: TourStep): Box | null {
    if (!step.target) return null;

    const element = document.querySelector(`[data-tour="${step.target}"]`);
    if (!element) return null;

    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;

    return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
}

/** The running step: the page dims around the element and a card beside it says what it is. */
function StepView({ tour, index }: { tour: Tour; index: number }) {
    const { t } = useLanguage();
    const step = tour.steps[index];
    const last = index === tour.steps.length - 1;
    const card = useRef<HTMLDivElement>(null);
    const [box, setBox] = useState<Box | null>(null);
    const [placement, setPlacement] = useState<Placement | null>(null);
    // The card slides between steps, but appears straight where its first step puts it.
    const [sliding, setSliding] = useState(false);

    useEffect(() => {
        if (placement && !sliding) setSliding(true);
    }, [index]);

    // The element is brought into view as soon as it is there, then followed as the page scrolls, resizes or settles.
    useEffect(() => {
        let frame = 0;
        let found = false;
        const measure = () => {
            const element = found ? null : document.querySelector(`[data-tour="${step.target}"]`);
            if (element) {
                found = true;
                // What does not fit on the screen is shown from its top.
                const tall = element.getBoundingClientRect().height > window.innerHeight * 0.85;
                element.scrollIntoView({ block: tall ? 'start' : 'nearest', inline: 'nearest' });
            }
            const next = boxOf(step);
            const size = card.current?.getBoundingClientRect();

            setBox((current) => (sameBox(current, next) ? current : next));
            if (size) {
                const placed = placeCard(
                    next,
                    { width: size.width, height: size.height },
                    { width: window.innerWidth, height: window.innerHeight },
                    step.side,
                    14 + HALO,
                );

                setPlacement((current) =>
                    current?.x === placed.x && current.y === placed.y && current.side === placed.side
                        ? current
                        : placed,
                );
            }
        };
        const follow = () => {
            measure();
            frame = requestAnimationFrame(follow);
        };

        // Measured at once, so the card is in place even where the browser holds animation frames back.
        measure();
        frame = requestAnimationFrame(follow);
        window.addEventListener('resize', measure);
        window.addEventListener('scroll', measure, true);

        return () => {
            cancelAnimationFrame(frame);
            window.removeEventListener('resize', measure);
            window.removeEventListener('scroll', measure, true);
        };
    }, [step]);

    // The tour takes the keys it uses before the page under it sees them.
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            const actions: Record<string, () => void> = {
                ArrowRight: tours.next,
                Enter: tours.next,
                ArrowLeft: tours.back,
                Escape: tours.stop,
            };
            const action = actions[event.key];
            if (!action) return;

            event.preventDefault();
            event.stopPropagation();
            action();
        };

        window.addEventListener('keydown', onKey, true);

        return () => window.removeEventListener('keydown', onKey, true);
    }, []);

    return createPortal(
        <div
            className="pointer-events-none fixed inset-0 z-[70]"
            role="dialog"
            aria-label={`${t(tour.title)}: ${t(step.title)}`}
        >
            <div
                className="tour-halo"
                style={
                    box
                        ? {
                              left: box.x - HALO,
                              top: box.y - HALO,
                              width: box.width + HALO * 2,
                              height: box.height + HALO * 2,
                          }
                        : { left: '50%', top: '50%', width: 0, height: 0 }
                }
            />

            <div
                ref={card}
                className="glass glass-thick tour-card pointer-events-auto absolute p-5"
                style={{
                    width: `min(${CARD_WIDTH}px, calc(100vw - 24px))`,
                    left: placement?.x ?? 0,
                    top: placement?.y ?? 0,
                    visibility: placement ? 'visible' : 'hidden',
                    transitionProperty: sliding ? undefined : 'none',
                }}
            >
                <div className="mb-3 flex items-center justify-between gap-3">
                    <span className="text-[11px] font-semibold tracking-[0.12em] text-accent uppercase">
                        {t(tour.title)}
                    </span>
                    <button
                        type="button"
                        className="text-xs font-medium text-ink-soft hover:text-ink"
                        onClick={tours.stop}
                    >
                        {t('Skip')}
                    </button>
                </div>

                <div key={index} className="animate-fade">
                    <h2 className="text-base font-medium">{t(step.title)}</h2>
                    <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{t(step.text)}</p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3">
                    <div
                        className="flex items-center gap-1.5"
                        aria-label={t('Step {step} of {count}', { step: index + 1, count: tour.steps.length })}
                    >
                        {tour.steps.map((each, position) => (
                            <span
                                key={each.title}
                                className={`h-1.5 rounded-full transition-all duration-300 ${
                                    position === index ? 'w-5 bg-accent' : 'w-1.5 bg-ink/20'
                                }`}
                            />
                        ))}
                    </div>
                    <div className="flex gap-2">
                        {index > 0 && (
                            <Button size="sm" onClick={tours.back}>
                                {t('Back')}
                            </Button>
                        )}
                        <Button size="sm" variant="accent" icon={last ? 'check' : undefined} onClick={tours.next}>
                            {last ? t('Done') : t('Next')}
                        </Button>
                    </div>
                </div>
            </div>
        </div>,
        document.body,
    );
}

/** A first-visit invitation to an area's essential tour, tucked in a corner so it interrupts nothing. */
function Offer({ tour, area }: { tour: Tour; area: TourArea }) {
    const { t } = useLanguage();
    const summary = t(tour.summary);

    return createPortal(
        <aside className="glass glass-thick fixed right-4 bottom-4 z-[55] w-[min(340px,calc(100vw-32px))] animate-rise p-5">
            <div className="flex items-start gap-3.5">
                <span className="groove flex size-10 shrink-0 items-center justify-center rounded-full text-accent">
                    <Icon name="sparkle" size={18} />
                </span>
                <div className="min-w-0">
                    <h2 className="text-sm font-semibold">{t('New here? Take the tour')}</h2>
                    <p className="mt-1 text-sm text-ink-soft">
                        {t(tour.title)}: {summary.charAt(0).toLowerCase() + summary.slice(1)} {t('About a minute.')}
                    </p>
                </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
                <Button size="sm" onClick={() => tours.decline(tour.id)}>
                    {t('Not now')}
                </Button>
                <Button size="sm" variant="accent" onClick={() => tours.start(tour, area)}>
                    {t('Show me around')}
                </Button>
            </div>
        </aside>,
        document.body,
    );
}

function TourRow({ tour, area, done }: { tour: Tour; area: TourArea | null; done: boolean }) {
    const { t, tn } = useLanguage();
    const here = tour.area === area;
    const count = tour.steps.length;

    return (
        <li className="soft-sm flex items-center gap-3.5 p-3.5">
            <span
                className={`groove flex size-9 shrink-0 items-center justify-center rounded-full ${done ? 'text-good' : 'text-accent'}`}
            >
                <Icon name={done ? 'check' : tour.essential ? 'sparkle' : 'guide'} size={16} />
            </span>
            <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{t(tour.title)}</div>
                <div className="text-xs text-ink-soft">
                    {t(tour.summary)}{' '}
                    {here
                        ? tn(count, '{count} step.', '{count} steps.')
                        : tn(count, '{count} step, {where}.', '{count} steps, {where}.', {
                              where: t(AREAS[tour.area].where),
                          })}
                </div>
            </div>
            <Button size="sm" variant={done ? 'soft' : 'accent'} onClick={() => tours.start(tour, area)}>
                {done ? t('Again') : t('Start')}
            </Button>
        </li>
    );
}

/** The layer every page mounts once: it offers, runs and lists the guided tours. */
export default function TourHost() {
    const { t } = useLanguage();
    const { progress, active, panel } = useTours();
    const area = areaOf(usePage().url);
    // What a tour says depends on the studio: one with accounts sends packs for review, an open one does not.
    const all = toursOf(useAccounts());
    const [mounted, setMounted] = useState(false);

    useEffect(() => setMounted(true), []);

    // A tour chosen elsewhere starts on arriving where it runs; a running one ends on leaving.
    useEffect(() => {
        const queued = tourById(progress.queued, all);

        if (queued && queued.area === area) tours.start(queued, area);
        else if (active && active.tour.area !== area) tours.stop();
    }, [area, progress.queued, active, all]);

    if (!mounted) return null;
    if (active) return <StepView key={active.tour.id} tour={active.tour} index={active.index} />;

    if (panel?.kind === 'queued') {
        const place = AREAS[panel.tour.area];

        return (
            <Modal title={t(panel.tour.title)} onClose={tours.closePanel}>
                <p className="text-sm text-ink-soft">{t(ARRIVAL[panel.tour.area])}</p>
                <div className="mt-6 flex justify-end gap-2">
                    <Button onClick={tours.forgetQueued}>{t('Never mind')}</Button>
                    <Button
                        variant="accent"
                        icon="forward"
                        onClick={() => {
                            tours.closePanel();
                            router.visit(place.href);
                        }}
                    >
                        {t(place.go)}
                    </Button>
                </div>
            </Modal>
        );
    }

    if (panel?.kind === 'more') {
        const next = suggestions(progress, area, all);

        return (
            <Modal
                title={t('{tour}: done', { tour: t(panel.finished.title) })}
                onClose={tours.closePanel}
                width="max-w-lg"
            >
                <p className="mb-5 text-sm text-ink-soft">
                    {next.length === 0
                        ? t('You have taken every tour. They stay under the help button if you want one again.')
                        : panel.finished.essential
                          ? t(
                                'Those are the essentials. Want to know more? Pick another tour, now or later from the help button.',
                            )
                          : t('Want to keep going? Pick another tour, now or later from the help button.')}
                </p>
                <ul className="stagger space-y-2.5">
                    {next.map((tour) => (
                        <TourRow key={tour.id} tour={tour} area={area} done={false} />
                    ))}
                </ul>
                <div className="mt-6 flex justify-end">
                    <Button onClick={tours.closePanel}>
                        {next.length > 0 ? t("That's enough for now") : t('Close')}
                    </Button>
                </div>
            </Modal>
        );
    }

    if (panel?.kind === 'menu') {
        return (
            <Modal title={t('Guided tours')} onClose={tours.closePanel} width="max-w-lg">
                <p className="mb-5 text-sm text-ink-soft">
                    {t('Short walks through the studio. {done} of {total} taken.', {
                        done: progress.done.length,
                        total: all.length,
                    })}
                </p>
                <div className="space-y-5">
                    {(Object.keys(AREAS) as TourArea[]).map((each) => (
                        <section key={each}>
                            <h3 className="mb-2.5 text-xs font-semibold tracking-[0.12em] text-accent uppercase">
                                {t(AREAS[each].label)}
                            </h3>
                            <ul className="space-y-2.5">
                                {all
                                    .filter((tour) => tour.area === each)
                                    .map((tour) => (
                                        <TourRow
                                            key={tour.id}
                                            tour={tour}
                                            area={area}
                                            done={progress.done.includes(tour.id)}
                                        />
                                    ))}
                            </ul>
                        </section>
                    ))}
                </div>
            </Modal>
        );
    }

    const offer = offerFor(area, progress, all);

    return offer && area ? <Offer tour={offer} area={area} /> : null;
}

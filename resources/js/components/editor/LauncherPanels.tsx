import { router } from '@inertiajs/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Panel } from '@/components/editor/panels';
import { Segmented } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import type { Artwork } from '@/lib/artwork';
import { scenePixels, type Ground, type Moment } from '@/lib/launcherPreview';

/** The drawing's colours, each with whether it stays bright at night in the launcher, as lamps and windows do. */
export function GlowPanel({
    packId,
    colours,
    glow,
    editable,
}: {
    packId: number;
    colours: string[];
    glow: string[];
    editable: boolean;
}) {
    const { t } = useLanguage();
    const glowing = useMemo(() => new Set(glow.map((colour) => colour.toLowerCase())), [glow]);
    const toggle = (colour: string) => {
        const next = new Set(glowing);
        if (next.has(colour)) next.delete(colour);
        else next.add(colour);
        router.put(
            `/packs/${packId}/colours`,
            { glow_colours: [...next].join(',') },
            { preserveScroll: true, preserveState: true },
        );
    };

    return (
        <Panel title={t('Glows at night')} icon="sun" startOpen={false}>
            <p className="mb-2 text-xs text-ink-soft">
                {t(
                    "Colours that keep their brightness when the island's night falls: flames, lit windows, lanterns. They count among the pack's own colours.",
                )}
            </p>
            <div className="flex flex-wrap gap-1.5">
                {colours.map((colour) => {
                    const on = glowing.has(colour.toLowerCase());
                    return (
                        <button
                            key={colour}
                            type="button"
                            disabled={!editable}
                            aria-pressed={on}
                            title={on ? t('{colour} glows', { colour }) : colour}
                            onClick={() => toggle(colour.toLowerCase())}
                            className={`size-7 rounded-full transition-shadow ${on ? 'ring-2 ring-accent ring-offset-2 ring-offset-card' : ''}`}
                            style={{ background: colour, boxShadow: on ? `0 0 12px ${colour}` : undefined }}
                        />
                    );
                })}
            </div>
        </Panel>
    );
}

/** The drawing standing on the island, lit as the launcher lights it at a moment of the day. */
export function IslandPreviewPanel({ art, glow, startOn }: { art: Artwork; glow: string[]; startOn: Ground }) {
    const { t } = useLanguage();
    const [moment, setMoment] = useState<Moment>('day');
    const [ground, setGround] = useState<Ground>(startOn);
    const canvas = useRef<HTMLCanvasElement>(null);
    const glowing = useMemo(() => new Set(glow.map((colour) => colour.toLowerCase())), [glow]);
    const picture = useMemo(() => scenePixels(art, moment, ground, glowing), [art, moment, ground, glowing]);
    const scale = Math.max(1, Math.floor(224 / Math.max(picture.width, picture.height)));

    useEffect(() => {
        const element = canvas.current;
        if (!element) return;
        element.width = picture.width;
        element.height = picture.height;
        element.getContext('2d')?.putImageData(new ImageData(picture.data, picture.width, picture.height), 0, 0);
    }, [picture]);

    const sky = moment === 'day' ? '#bfe6ff' : moment === 'dusk' ? '#f0a888' : '#1e2340';

    return (
        <Panel title={t('On the island')} icon="eye">
            <div className="space-y-2">
                <Segmented
                    label={t('Moment')}
                    size="sm"
                    value={moment}
                    onChange={setMoment}
                    options={[
                        { value: 'day', label: t('Day') },
                        { value: 'dusk', label: t('Dusk') },
                        { value: 'night', label: t('Night') },
                    ]}
                />
                <Segmented
                    label={t('Ground')}
                    size="sm"
                    value={ground}
                    onChange={setGround}
                    options={[
                        { value: 'meadow', label: t('Meadow') },
                        { value: 'snow', label: t('Snow') },
                    ]}
                />
                <div className="flex justify-center rounded-[12px] p-3" style={{ background: sky }}>
                    <canvas
                        ref={canvas}
                        className="[image-rendering:pixelated]"
                        style={{ width: picture.width * scale, height: picture.height * scale }}
                    />
                </div>
                <p className="text-[11px] text-ink-soft">
                    {t("A sketch of the launcher's light, not the island itself: shapes and contrast read the same.")}
                </p>
            </div>
        </Panel>
    );
}

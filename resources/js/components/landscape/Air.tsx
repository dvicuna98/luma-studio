import type { Placing } from '@/components/landscape/MapEditor';
import { Button, Card, Segmented, Slider, Switch } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';
import { NEW_MOON } from '@/lib/landscapeHours';
import type { LandscapeAir, MoonStyle } from '@/types';

const MOONS: { value: MoonStyle | 'none'; label: string }[] = [
    { value: 'none', label: msg('No moon') },
    { value: 'violet', label: msg('Violet') },
    { value: 'silver', label: msg('Silver') },
    { value: 'amber', label: msg('Amber') },
];

interface Props {
    air: LandscapeAir;
    onChange: (patch: Partial<LandscapeAir>) => void;
    /** Asks for the next click on the picture, to set the moon or the lamp down there. */
    onPlace: (placing: Placing) => void;
}

/** What LUMA adds to a landscape at one time of day: a moon, the light of a lamp, the mist and the wind. */
export default function Air({ air, onChange, onPlace }: Props) {
    const { t } = useLanguage();

    return (
        <Card>
            <div className="space-y-5" data-tour="landscape-air">
                <h2 className="text-lg font-medium">{t('Moon, lamp and air')}</h2>
                <div className="flex flex-wrap items-center gap-3">
                    <Segmented
                        label={t('Moon')}
                        size="sm"
                        value={air.moon?.style ?? 'none'}
                        onChange={(style) =>
                            onChange({ moon: style === 'none' ? null : { ...NEW_MOON, ...air.moon, style } })
                        }
                        options={MOONS.map(({ value, label }) => ({ value, label: t(label) }))}
                    />
                    {air.moon && (
                        <>
                            <Button size="sm" icon="moon" onClick={() => onPlace('high')}>
                                {t('Move it on the whole page')}
                            </Button>
                            <Button size="sm" icon="moon" onClick={() => onPlace('low')}>
                                {t('Move it on the home screen')}
                            </Button>
                        </>
                    )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                    <Switch
                        checked={air.lamp !== null}
                        label={t('A lamp glows in the mist')}
                        onChange={(on) => onChange({ lamp: on ? { x: 60, y: 340 } : null })}
                    />
                    {air.lamp && (
                        <Button size="sm" icon="sun" onClick={() => onPlace('lamp')}>
                            {t('Move the lamp')}
                        </Button>
                    )}
                </div>
                <div className="grid gap-5 sm:grid-cols-[auto_1fr_1fr]">
                    <label className="text-xs font-medium text-ink-soft">
                        {t('Colour of the mist')}
                        <input
                            type="color"
                            className="mt-1.5 block h-8 w-14"
                            value={air.mist_rgb}
                            onChange={(event) => onChange({ mist_rgb: event.target.value })}
                        />
                    </label>
                    <Slider
                        label={t('Mist')}
                        value={air.mist_percent}
                        min={0}
                        max={200}
                        step={10}
                        format={(value) => `${value} %`}
                        onChange={(mist_percent) => onChange({ mist_percent })}
                    />
                    <Slider
                        label={t('How far the wind moves the leaves')}
                        value={air.leaves}
                        min={0}
                        max={6}
                        onChange={(leaves) => onChange({ leaves })}
                    />
                </div>
            </div>
        </Card>
    );
}

import { useState } from 'react';
import PrepareDialog from '@/components/landscape/PrepareDialog';
import { Button, Card, Segmented, Switch } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { nightOf, sameShapes, type LandscapeArt } from '@/lib/landscapeHours';

/** Which of a landscape's hours: the one it was painted at, or the other. */
export type Which = 'painted' | 'other';

interface Props {
    /** Whether the hour it was painted at is the day. */
    byDay: boolean;
    onByDay: (byDay: boolean) => void;
    /** The art of the hour it was painted at; null until it is there. */
    painted: LandscapeArt | null;
    hasOther: boolean;
    which: Which;
    onWhich: (which: Which) => void;
    onAdd: (art: LandscapeArt) => void;
    onRemove: () => void;
    editable: boolean;
}

/** Whether a landscape is the same at any hour or has a day and a night, and which of the two is being worked on. */
export default function Hours({ byDay, onByDay, painted, hasOther, which, onWhich, onAdd, onRemove, editable }: Props) {
    const { t } = useLanguage();
    const [adding, setAdding] = useState(false);
    const [alike, setAlike] = useState(true);
    const add = byDay ? t('Add its night') : t('Add its day');
    const keep = (art: LandscapeArt) => {
        onAdd(art);
        setAdding(false);
    };
    const remove = () => {
        const question = byDay
            ? t('Remove its night? The landscape will be the same at any hour.')
            : t('Remove its day? The landscape will be the same at any hour.');
        if (window.confirm(question)) onRemove();
    };

    return (
        <Card>
            <div data-tour="landscape-hours">
                <h2 className="text-lg font-medium">{t('Day and night')}</h2>
                <p className="mt-1 max-w-2xl text-sm text-ink-soft">
                    {hasOther
                        ? t(
                              'The launcher shows its day while the sun is up and its night once it is gone. Each has a picture, a map and an air of its own: choose which one to work on.',
                          )
                        : t(
                              'This landscape is the same at any hour. Give it a second picture and the launcher changes it as the sun comes and goes.',
                          )}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-3">
                    {!hasOther && editable && (
                        <Segmented<'day' | 'night'>
                            label={t('When the picture was painted')}
                            value={byDay ? 'day' : 'night'}
                            onChange={(hour) => onByDay(hour === 'day')}
                            options={[
                                { value: 'day', label: t('It is by day') },
                                { value: 'night', label: t('It is by night') },
                            ]}
                        />
                    )}
                    {hasOther && (
                        <Segmented<Which>
                            label={t('Which one to work on')}
                            value={which}
                            onChange={onWhich}
                            options={[
                                { value: byDay ? 'painted' : 'other', label: t('By day') },
                                { value: byDay ? 'other' : 'painted', label: t('By night') },
                            ]}
                        />
                    )}
                    {hasOther && editable && (
                        <>
                            <Button size="sm" icon="swap" onClick={() => onByDay(!byDay)}>
                                {t('Swap day and night')}
                            </Button>
                            <Button size="sm" icon="trash" onClick={remove}>
                                {byDay ? t('Remove its night') : t('Remove its day')}
                            </Button>
                        </>
                    )}
                    {!hasOther && editable && (
                        <Button icon={byDay ? 'moon' : 'sun'} disabled={!painted} onClick={() => setAdding(true)}>
                            {add}
                        </Button>
                    )}
                    {!hasOther && editable && byDay && (
                        <Button icon="wand" disabled={!painted} onClick={() => painted && keep(nightOf(painted))}>
                            {t('Make its night from this picture')}
                        </Button>
                    )}
                </div>
            </div>
            {adding && painted && (
                <PrepareDialog
                    title={add}
                    confirm={add}
                    onReady={async (picture, guessed) =>
                        keep({ picture: picture.rgba, map: alike ? sameShapes(painted.map, guessed) : guessed })
                    }
                    onClose={() => setAdding(false)}
                >
                    <p className="text-sm text-ink-soft">
                        {t(
                            'Use the same place in another light, framed alike, so nothing jumps when the hour changes. Nothing changes until you save.',
                        )}
                    </p>
                    <Switch
                        checked={alike}
                        onChange={setAlike}
                        label={t('Everything stands where it does in the other picture: start from its map')}
                    />
                </PrepareDialog>
            )}
        </Card>
    );
}

import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import Icon from '@/components/Icon';
import { Button, Modal, Segmented, Slider, Switch } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';
import { HEIGHT, WIDTH, type LandscapeMap } from '@/lib/landscape';
import {
    cropOf,
    guessMap,
    LEDGES,
    MAX_COLOURS,
    prepare,
    PREPARATION,
    type Ledge,
    type Preparation,
} from '@/lib/landscapeArt';
import { readPicture, type RgbaPicture } from '@/lib/pictures';

const MAX_FILE_BYTES = 12 * 1024 * 1024;
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp'];
/** No side of a picture is kept longer than this: a landscape is far smaller. */
const LONGEST = 2400;

interface Props {
    title: string;
    confirm: string;
    /** Waits for the picture to be kept, as long as the promise lasts. */
    onReady: (picture: RgbaPicture, map: LandscapeMap) => Promise<void>;
    onClose: () => void;
    /** What else the dialog asks for, beside the picture. */
    children?: React.ReactNode;
    /** Whether what `children` asks for is there. */
    complete?: boolean;
}

/** Turns any picture into a landscape: framed, in fewer colours, with a ledge to sit on. Nothing is uploaded until it is kept. */
export default function PrepareDialog({ title, confirm, onReady, onClose, children, complete = true }: Props) {
    const { t } = useLanguage();
    const [source, setSource] = useState<RgbaPicture | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [dropping, setDropping] = useState(false);
    const [settings, setSettings] = useState<Preparation>(PREPARATION);
    const [busy, setBusy] = useState(false);
    const picker = useRef<HTMLInputElement>(null);
    const canvas = useRef<HTMLCanvasElement>(null);
    const grab = useRef<{ x: number; y: number; crop: Preparation['crop'] } | null>(null);

    const load = useCallback(async (file: File | undefined | null) => {
        if (!file) return;
        if (!TYPES.includes(file.type)) return setError(msg('Choose a PNG, JPEG, WebP, GIF or BMP picture.'));
        if (file.size > MAX_FILE_BYTES) return setError(msg('That picture is larger than 12 MB.'));

        try {
            const picture = await readPicture(file, LONGEST);
            // One already at a landscape's size was drawn for it, ledge and all.
            const drawn = picture.width === WIDTH && picture.height === HEIGHT;
            setSource(picture);
            setSettings(drawn ? { ...PREPARATION, ledge: 'none', colours: MAX_COLOURS, dither: false } : PREPARATION);
            setError(null);
        } catch {
            setError(msg('That file could not be read as a picture.'));
        }
    }, []);

    useEffect(() => {
        const onPaste = (event: ClipboardEvent) => {
            const file = [...(event.clipboardData?.files ?? [])].find((each) => each.type.startsWith('image/'));
            if (!file) return;
            event.preventDefault();
            void load(file);
        };
        window.addEventListener('paste', onPaste);

        return () => window.removeEventListener('paste', onPaste);
    }, [load]);

    const wanted = useDeferredValue(settings);
    const prepared = useMemo(() => (source ? prepare(source, wanted) : null), [source, wanted]);

    useEffect(() => {
        if (prepared) canvas.current?.getContext('2d')?.putImageData(new ImageData(prepared, WIDTH, HEIGHT), 0, 0);
    }, [prepared]);

    const change = (patch: Partial<Preparation>) => setSettings((current) => ({ ...current, ...patch }));

    const onDrag = (event: PointerEvent<HTMLCanvasElement>) => {
        if (!source || !grab.current) return;
        const { x, y, crop } = grab.current;
        const kept = cropOf(source.width, source.height, crop);
        const scale = kept.width / event.currentTarget.getBoundingClientRect().width;
        const slide = (start: number, moved: number, spare: number) =>
            spare < 1 ? start : Math.min(1, Math.max(0, start - (moved * scale) / spare));

        change({
            crop: {
                zoom: crop.zoom,
                x: slide(crop.x, event.clientX - x, source.width - kept.width),
                y: slide(crop.y, event.clientY - y, source.height - kept.height),
            },
        });
    };

    const keep = async () => {
        if (!source) return;
        setBusy(true);
        try {
            const rgba = prepare(source, settings);
            await onReady({ width: WIDTH, height: HEIGHT, rgba }, guessMap(rgba));
        } finally {
            setBusy(false);
        }
    };

    return (
        <Modal title={title} onClose={onClose} width="max-w-4xl">
            <input
                ref={picker}
                type="file"
                accept={TYPES.join(',')}
                className="hidden"
                onChange={(event) => void load(event.target.files?.[0])}
            />
            {!source ? (
                <div
                    onDragOver={(event) => {
                        event.preventDefault();
                        setDropping(true);
                    }}
                    onDragLeave={() => setDropping(false)}
                    onDrop={(event) => {
                        event.preventDefault();
                        setDropping(false);
                        void load(event.dataTransfer.files[0]);
                    }}
                    className={`groove flex flex-col items-center rounded-card px-6 py-16 text-center transition-all duration-200 ${
                        dropping ? 'scale-[1.01] ring-2 ring-accent' : ''
                    }`}
                >
                    <span className="soft-sm mb-5 flex size-16 items-center justify-center rounded-full text-accent">
                        <Icon name="image" size={28} />
                    </span>
                    <h3 className="text-lg font-medium">{t('Drop a picture here')}</h3>
                    <p className="mt-1.5 max-w-md text-sm text-ink-soft">
                        {t(
                            'or paste one with Ctrl+V. Pixel art of {width}×{height} is kept as it is; anything else is framed and its colours reduced, in your browser.',
                            { width: WIDTH, height: HEIGHT },
                        )}
                    </p>
                    <Button variant="accent" icon="image" className="mt-6" onClick={() => picker.current?.click()}>
                        {t('Choose a picture')}
                    </Button>
                    {error && <p className="mt-4 animate-fade text-sm text-bad">{t(error)}</p>}
                </div>
            ) : (
                <div className="grid gap-6 md:grid-cols-[auto_1fr]">
                    <div>
                        <canvas
                            ref={canvas}
                            width={WIDTH}
                            height={HEIGHT}
                            aria-label={t('The picture as the launcher will show it')}
                            className="block h-[480px] w-[320px] cursor-grab touch-none rounded-[14px] active:cursor-grabbing"
                            style={{ imageRendering: 'pixelated' }}
                            onPointerDown={(event) => {
                                event.currentTarget.setPointerCapture(event.pointerId);
                                grab.current = { x: event.clientX, y: event.clientY, crop: settings.crop };
                            }}
                            onPointerMove={onDrag}
                            onPointerUp={() => (grab.current = null)}
                            onPointerCancel={() => (grab.current = null)}
                        />
                        <p className="mt-2 max-w-[320px] text-xs text-ink-soft">
                            {t('Drag to frame it. The foot sinks into the dark of the launcher, where the apps are.')}
                        </p>
                    </div>
                    <div className="min-w-0 space-y-5">
                        {children}
                        <Slider
                            label={t('Zoom')}
                            value={settings.crop.zoom}
                            min={1}
                            max={4}
                            step={0.05}
                            format={(value) => `${Math.round(value * 100)} %`}
                            onChange={(zoom) => change({ crop: { ...settings.crop, zoom } })}
                        />
                        <div>
                            <span className="mb-1.5 block text-xs font-medium text-ink-soft">{t('Pixel size')}</span>
                            <Segmented
                                label={t('Pixel size')}
                                size="sm"
                                value={String(settings.block)}
                                onChange={(block) => change({ block: Number(block) })}
                                options={['1', '2', '3', '4'].map((value) => ({ value, label: `${value}×` }))}
                            />
                        </div>
                        <Slider
                            label={t('Colours')}
                            value={settings.colours}
                            min={8}
                            max={MAX_COLOURS}
                            step={4}
                            onChange={(colours) => change({ colours })}
                        />
                        {settings.block === 1 && (
                            <Switch
                                checked={settings.dither}
                                onChange={(dither) => change({ dither })}
                                label={t('Mix shades from dots, so a sky has no bands')}
                            />
                        )}
                        <div>
                            <span className="mb-1.5 block text-xs font-medium text-ink-soft">
                                {t('Where the cat or the robot sits')}
                            </span>
                            <Segmented<Ledge>
                                label={t('Where the cat or the robot sits')}
                                size="sm"
                                value={settings.ledge}
                                onChange={(ledge) => change({ ledge })}
                                options={LEDGES.map(({ value, label }) => ({ value, label: t(label) }))}
                            />
                            {settings.ledge === 'none' && (
                                <p className="mt-1.5 text-xs text-ink-soft">
                                    {t('The picture needs a ledge of its own at row 400, with room around column 262.')}
                                </p>
                            )}
                        </div>
                        <div className="flex flex-wrap justify-end gap-3 pt-2">
                            <Button onClick={() => picker.current?.click()}>{t('Another picture')}</Button>
                            <Button
                                variant="accent"
                                icon="check"
                                disabled={busy || !complete}
                                onClick={() => void keep()}
                            >
                                {confirm}
                            </Button>
                        </div>
                        {error && <p className="animate-fade text-sm text-bad">{t(error)}</p>}
                    </div>
                </div>
            )}
        </Modal>
    );
}

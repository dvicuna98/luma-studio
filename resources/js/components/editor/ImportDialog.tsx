import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type PointerEvent } from 'react';
import Icon from '@/components/Icon';
import SpriteThumb from '@/components/SpriteThumb';
import { Button, Modal, Segmented, Slider, Switch } from '@/components/ui';
import { coloursOf, type Artwork } from '@/lib/artwork';
import { colours as launcherColours } from '@/lib/catalog';
import { NO_ADJUSTMENT, type Adjustment } from '@/lib/colour';
import { place, reduce, removeBackground, type Fit, type Framing } from '@/lib/importImage';

interface Props {
    width: number;
    height: number;
    onApply: (art: Artwork) => void;
    onClose: () => void;
}

const MAX_FILE_BYTES = 12 * 1024 * 1024;
const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/bmp'];
const CENTRED: Framing = { fit: 'contain', zoom: 1, offsetX: 0, offsetY: 0 };
/** The longest side of the framing preview, in CSS pixels. */
const FRAME = 230;

type PaletteChoice = 'launcher' | 'own';

/**
 * Turns a picture into the sprite: the person frames it, chooses how its colours are reduced and sees the
 * result as they go. The picture never leaves the browser.
 */
export default function ImportDialog({ width, height, onApply, onClose }: Props) {
    const [image, setImage] = useState<HTMLImageElement | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [dropping, setDropping] = useState(false);
    const [framing, setFraming] = useState<Framing>(CENTRED);
    const [smooth, setSmooth] = useState(true);
    const [palette, setPalette] = useState<PaletteChoice>('launcher');
    const [colours, setColours] = useState(16);
    const [dither, setDither] = useState(false);
    const [cutOut, setCutOut] = useState(false);
    const [tolerance, setTolerance] = useState(12);
    const [alpha, setAlpha] = useState(128);
    const [adjustment, setAdjustment] = useState<Adjustment>(NO_ADJUSTMENT);
    const picker = useRef<HTMLInputElement>(null);
    const grab = useRef<{ x: number; y: number; framing: Framing } | null>(null);

    const scale = FRAME / Math.max(width, height);

    const load = useCallback((file: File | undefined | null) => {
        if (!file) return;
        if (!TYPES.includes(file.type)) return setError('Choose a PNG, JPEG, WebP, GIF or BMP picture.');
        if (file.size > MAX_FILE_BYTES) return setError('That picture is larger than 12 MB.');

        const url = URL.createObjectURL(file);
        const picture = new Image();
        picture.onload = () => {
            setImage(picture);
            setFraming(CENTRED);
            setError(null);
        };
        picture.onerror = () => {
            URL.revokeObjectURL(url);
            setError('That file could not be read as a picture.');
        };
        picture.src = url;
    }, []);

    // The picture is shown from its address in memory, which is released once another replaces it.
    useEffect(() => {
        if (!image) return;

        return () => URL.revokeObjectURL(image.src);
    }, [image]);

    // A picture copied elsewhere can be pasted straight in.
    useEffect(() => {
        const onPaste = (event: ClipboardEvent) => {
            const file = [...(event.clipboardData?.files ?? [])].find((candidate) =>
                candidate.type.startsWith('image/'),
            );
            if (file) {
                event.preventDefault();
                load(file);
            }
        };
        window.addEventListener('paste', onPaste);

        return () => window.removeEventListener('paste', onPaste);
    }, [load]);

    const placement = image ? place(image.naturalWidth, image.naturalHeight, width, height, framing) : null;

    /** The picture scaled down to the sprite's size, before its colours are reduced. */
    const scaled = useMemo(() => {
        if (!image || !placement) return null;

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) return null;

        context.imageSmoothingEnabled = smooth;
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, placement.x, placement.y, placement.width, placement.height);

        return context.getImageData(0, 0, width, height).data;
        // The placement is derived from `image` and `framing`, which are listed.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [image, framing, smooth, width, height]);

    const result = useMemo(() => {
        if (!scaled) return null;

        const pixels = cutOut ? removeBackground(scaled, width, height, tolerance / 100) : scaled;

        return reduce(pixels, width, height, {
            palette: palette === 'launcher' ? launcherColours : null,
            colours,
            dither,
            alphaThreshold: alpha,
            adjustment,
        });
    }, [scaled, cutOut, tolerance, palette, colours, dither, alpha, adjustment, width, height]);

    const used = result ? coloursOf(result).length : 0;

    const onDrop = (event: DragEvent) => {
        event.preventDefault();
        setDropping(false);
        load(event.dataTransfer.files[0]);
    };

    const onGrab = (event: PointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        grab.current = { x: event.clientX, y: event.clientY, framing };
    };

    const onDragPicture = (event: PointerEvent<HTMLDivElement>) => {
        if (!grab.current) return;

        setFraming({
            ...grab.current.framing,
            offsetX: Math.round(grab.current.framing.offsetX + (event.clientX - grab.current.x) / scale),
            offsetY: Math.round(grab.current.framing.offsetY + (event.clientY - grab.current.y) / scale),
        });
    };

    return (
        <Modal title="Import a picture" onClose={onClose} width="max-w-5xl">
            <input
                ref={picker}
                type="file"
                accept={TYPES.join(',')}
                className="hidden"
                onChange={(event) => load(event.target.files?.[0])}
            />

            {!image ? (
                <div
                    onDragOver={(event) => {
                        event.preventDefault();
                        setDropping(true);
                    }}
                    onDragLeave={() => setDropping(false)}
                    onDrop={onDrop}
                    className={`groove flex flex-col items-center rounded-card px-6 py-16 text-center transition-all duration-200 ${
                        dropping ? 'scale-[1.01] ring-2 ring-accent' : ''
                    }`}
                >
                    <span className="soft-sm mb-5 flex size-16 animate-[bob_3s_ease-in-out_infinite] items-center justify-center rounded-full text-accent">
                        <Icon name="image" size={28} />
                    </span>
                    <h3 className="text-lg font-medium">Drop a picture here</h3>
                    <p className="mt-1.5 max-w-md text-sm text-ink-soft">
                        or paste one with Ctrl+V. It is fitted to this sprite's {width}×{height} pixels and its colours
                        reduced, all in your browser — nothing is uploaded.
                    </p>
                    <Button variant="accent" icon="image" className="mt-6" onClick={() => picker.current?.click()}>
                        Choose a picture
                    </Button>
                    {error && <p className="mt-4 animate-fade text-sm text-bad">{error}</p>}
                </div>
            ) : (
                <div className="grid gap-6 lg:grid-cols-[auto_1fr]">
                    <div className="space-y-4">
                        <div>
                            <div className="mb-2 flex items-center justify-between text-xs font-medium text-ink-soft">
                                Framing — drag to move
                                <button
                                    type="button"
                                    className="text-accent hover:underline"
                                    onClick={() => setFraming({ ...framing, zoom: 1, offsetX: 0, offsetY: 0 })}
                                >
                                    Centre
                                </button>
                            </div>
                            <div
                                className="checkerboard relative cursor-grab touch-none overflow-hidden rounded-[14px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)] active:cursor-grabbing"
                                style={{ width: width * scale, height: height * scale }}
                                onPointerDown={onGrab}
                                onPointerMove={onDragPicture}
                                onPointerUp={() => (grab.current = null)}
                                onPointerCancel={() => (grab.current = null)}
                            >
                                {placement && (
                                    <img
                                        src={image.src}
                                        alt=""
                                        draggable={false}
                                        className="pointer-events-none absolute max-w-none"
                                        style={{
                                            left: placement.x * scale,
                                            top: placement.y * scale,
                                            width: placement.width * scale,
                                            height: placement.height * scale,
                                        }}
                                    />
                                )}
                            </div>
                        </div>

                        <div>
                            <div className="mb-2 flex items-center justify-between text-xs font-medium text-ink-soft">
                                Result
                                <span className="font-mono">
                                    {width}×{height} · {used} colours
                                </span>
                            </div>
                            <div
                                className="checkerboard flex items-center justify-center rounded-[14px] shadow-[inset_0_0_0_1px_rgb(0_0_0/0.15)]"
                                style={{ width: width * scale, height: height * scale }}
                            >
                                {result && (
                                    <SpriteThumb art={result} box={Math.floor(Math.min(width, height) * scale)} />
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="min-w-0 space-y-5">
                        <section className="space-y-3">
                            <h3 className="text-xs font-semibold tracking-[0.12em] text-accent uppercase">Fit</h3>
                            <Segmented<Fit>
                                label="Fit"
                                value={framing.fit}
                                onChange={(fit) => setFraming({ ...framing, fit, offsetX: 0, offsetY: 0 })}
                                options={[
                                    { value: 'contain', label: 'Show all' },
                                    { value: 'cover', label: 'Fill and crop' },
                                    { value: 'stretch', label: 'Stretch' },
                                ]}
                            />
                            <Slider
                                label="Zoom"
                                value={Math.round(framing.zoom * 100)}
                                min={25}
                                max={400}
                                step={5}
                                onChange={(value) => setFraming({ ...framing, zoom: value / 100 })}
                                format={(value) => `${value}%`}
                            />
                            <Switch
                                label="Smooth when shrinking (off keeps hard pixel edges)"
                                checked={smooth}
                                onChange={setSmooth}
                            />
                        </section>

                        <section className="space-y-3">
                            <h3 className="text-xs font-semibold tracking-[0.12em] text-accent uppercase">Colours</h3>
                            <Segmented<PaletteChoice>
                                label="Palette"
                                value={palette}
                                onChange={setPalette}
                                options={[
                                    { value: 'launcher', label: "LUMA's palette" },
                                    { value: 'own', label: "The picture's own" },
                                ]}
                            />
                            {palette === 'own' && (
                                <Slider
                                    label="How many colours"
                                    value={colours}
                                    min={2}
                                    max={64}
                                    onChange={setColours}
                                />
                            )}
                            <Switch
                                label="Dither (mix dots to fake more shades)"
                                checked={dither}
                                onChange={setDither}
                            />
                        </section>

                        <section className="grid gap-x-5 gap-y-3 sm:grid-cols-3">
                            <h3 className="text-xs font-semibold tracking-[0.12em] text-accent uppercase sm:col-span-3">
                                Adjust
                            </h3>
                            {(['brightness', 'contrast', 'saturation'] as const).map((key) => (
                                <Slider
                                    key={key}
                                    label={key[0].toUpperCase() + key.slice(1)}
                                    value={Math.round(adjustment[key] * 100)}
                                    min={-100}
                                    max={100}
                                    step={5}
                                    onChange={(value) => setAdjustment({ ...adjustment, [key]: value / 100 })}
                                />
                            ))}
                        </section>

                        <section className="space-y-3">
                            <h3 className="text-xs font-semibold tracking-[0.12em] text-accent uppercase">
                                Transparency
                            </h3>
                            <Switch
                                label="Remove the plain background around the subject"
                                checked={cutOut}
                                onChange={setCutOut}
                            />
                            <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
                                {cutOut && (
                                    <Slider
                                        label="How alike counts as background"
                                        value={tolerance}
                                        min={1}
                                        max={60}
                                        onChange={setTolerance}
                                        format={(value) => `${value}%`}
                                    />
                                )}
                                <Slider
                                    label="See-through below"
                                    value={alpha}
                                    min={1}
                                    max={255}
                                    onChange={setAlpha}
                                    format={(value) => `${Math.round((value / 255) * 100)}% opaque`}
                                />
                            </div>
                        </section>

                        {error && <p className="animate-fade text-sm text-bad">{error}</p>}

                        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-ink/10 pt-5">
                            <Button variant="flat" icon="image" onClick={() => picker.current?.click()}>
                                Another picture
                            </Button>
                            <div className="flex gap-3">
                                <Button onClick={onClose}>Cancel</Button>
                                <Button
                                    variant="accent"
                                    icon="check"
                                    disabled={!result || used === 0}
                                    onClick={() => result && onApply(result)}
                                >
                                    Use it
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </Modal>
    );
}

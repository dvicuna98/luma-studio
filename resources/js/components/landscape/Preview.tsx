import { useEffect, useRef, useState } from 'react';
import { Segmented, Slider } from '@/components/ui';
import { useLanguage } from '@/hooks/useLanguage';
import type { LandscapeMap } from '@/lib/landscape';
import { newPreview, showIn, type Engine, type LandscapeDetails } from '@/lib/landscapePreview';
import { clockOf, frameCssSize, paintArgb } from '@/lib/playground';

/** The launcher redraws the scene at most this often. */
const FRAMES_PER_SECOND = 24;

/** How long the picture rests before it is shown again, in milliseconds. */
const SETTLE = 250;

/** How wide the preview shows, as a share of a phone's screen. */
const SCALE = 0.72;

type Where = 'strip' | 'page';
type Sitter = 'cat' | 'robot';
type Weather = 'clear' | 'cloudy' | 'rain' | 'snow';

interface Props {
    details: LandscapeDetails;
    picture: Uint8ClampedArray;
    map: LandscapeMap;
    /** A phrase to read under whoever sits there. */
    phrase: string | null;
}

/** The landscape as a phone would show it, drawn by the launcher's own engine, a moment after each change. */
export default function Preview({ details, picture, map, phrase }: Props) {
    const { t, tm } = useLanguage();
    const [engine, setEngine] = useState<Engine | null>(null);
    const [problem, setProblem] = useState<string | null>(null);
    const [where, setWhere] = useState<Where>('page');
    const [sitter, setSitter] = useState<Sitter>('cat');
    const [weather, setWeather] = useState<Weather>('clear');
    const [hour, setHour] = useState(21);
    const [size, setSize] = useState({ width: 0, height: 0, phraseTop: 0 });
    const canvas = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        let gone = false;
        newPreview().then(
            (ready) => !gone && setEngine(ready),
            (error: unknown) => !gone && setProblem(error instanceof Error ? error.message : String(error)),
        );

        return () => {
            gone = true;
        };
    }, []);

    useEffect(() => {
        if (!engine) return;
        const timer = setTimeout(() => {
            engine.hour = hour;
            engine.weather = weather;
            engine.sitter = sitter;
            setProblem(showIn(engine, details, picture, map, where === 'page'));

            const frame = frameCssSize(engine.frameWidth, engine.frameHeight, engine.pixelSize);
            setSize({
                width: frame.width * SCALE,
                height: frame.height * SCALE,
                phraseTop: (engine.ledgeRow / engine.frameHeight) * frame.height * SCALE,
            });
        }, SETTLE);

        return () => clearTimeout(timer);
    }, [engine, details, picture, map, where, sitter, weather, hour]);

    useEffect(() => {
        if (!engine) return;
        let request = 0;
        let last = 0;
        const tick = (time: number) => {
            request = requestAnimationFrame(tick);
            if (time - last < 1000 / FRAMES_PER_SECOND) return;
            last = time;

            const target = canvas.current;
            const context = target?.getContext('2d');
            if (!target || !context || !engine.landscapeShown) return;
            const pixels = engine.frame(time);
            if (!pixels) return;

            if (target.width !== engine.frameWidth || target.height !== engine.frameHeight) {
                target.width = engine.frameWidth;
                target.height = engine.frameHeight;
            }
            const image = context.createImageData(target.width, target.height);
            paintArgb(pixels, image.data);
            context.putImageData(image, 0, 0);
        };
        request = requestAnimationFrame(tick);

        return () => cancelAnimationFrame(request);
    }, [engine]);

    return (
        <div className="space-y-4">
            <div
                className="relative overflow-hidden rounded-[20px] border-4 border-ink/80 bg-[#100c26]"
                style={{ width: size.width + 8 || undefined, height: size.height + 8 || 240 }}
            >
                <canvas
                    ref={canvas}
                    aria-label={t('The landscape as the launcher draws it')}
                    className="block"
                    style={{ width: size.width, height: size.height, imageRendering: 'pixelated' }}
                />
                {!engine && !problem && (
                    <p className="p-5 text-sm text-white/70">{t("Loading the launcher's engine…")}</p>
                )}
                {phrase && size.height > 0 && where === 'page' && (
                    <p
                        className="absolute inset-x-6 text-center font-mono text-[13px] leading-snug text-[#f1e9ff]"
                        style={{ top: size.phraseTop + 28, textShadow: '0 1px 0 #100c26, 0 0 8px #100c26' }}
                    >
                        {phrase}
                    </p>
                )}
            </div>
            {problem && <p className="text-sm text-bad">{tm(problem)}</p>}
            <div className="flex flex-wrap gap-2">
                <Segmented<Where>
                    label={t('Where')}
                    size="sm"
                    value={where}
                    onChange={setWhere}
                    options={[
                        { value: 'page', label: t('Whole page') },
                        { value: 'strip', label: t('Home screen') },
                    ]}
                />
                <Segmented<Sitter>
                    label={t('Who sits there')}
                    size="sm"
                    value={sitter}
                    onChange={setSitter}
                    options={[
                        { value: 'cat', label: t('Cat') },
                        { value: 'robot', label: t('Robot') },
                    ]}
                />
                <Segmented<Weather>
                    label={t('Weather')}
                    size="sm"
                    value={weather}
                    onChange={setWeather}
                    options={[
                        { value: 'clear', label: t('Clear sky') },
                        { value: 'cloudy', label: t('Cloudy') },
                        { value: 'rain', label: t('Rain') },
                        { value: 'snow', label: t('Snow') },
                    ]}
                />
            </div>
            <Slider
                label={t('Hour')}
                value={hour}
                min={0}
                max={23.75}
                step={0.25}
                format={clockOf}
                onChange={setHour}
            />
        </div>
    );
}

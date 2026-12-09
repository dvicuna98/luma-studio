import { useId } from 'react';
import { crestPath, panelPath, RIBBONS, ribbonPaths } from '@/lib/scenery';

const PERIOD = 1200;

interface Layer {
    /** Crest to trough, in the drawing's units. */
    amplitude: number;
    /** How tall the layer stands, in CSS pixels. */
    height: number;
    /** How wide one period is, as a share of the page's width. */
    span: number;
    /** Seconds for the wave to travel one period. */
    seconds: number;
    reverse?: boolean;
    /** How see-through the glass is at its lip, 0 to 1. */
    lens: number;
    /** The colour of the glass: the far panes take a little of the sky's ice and lavender. */
    tone: 'far' | 'mid' | 'near';
}

/** Back to front. The last one is the edge of the panel the page continues on. */
const LAYERS: readonly Layer[] = [
    { amplitude: 46, height: 150, span: 1.7, seconds: 46, lens: 0.3, tone: 'far', reverse: true },
    { amplitude: 38, height: 112, span: 1.25, seconds: 30, lens: 0.4, tone: 'mid' },
    { amplitude: 30, height: 74, span: 1, seconds: 20, lens: 0.6, tone: 'near', reverse: true },
];

/**
 * The launcher's liquid glass, lapping at the foot of the hero: three panes whose top edge is the launcher's
 * wave, each with its lit rim, sliding past one another. The front one meets the panel below it.
 */
export default function Waves() {
    const id = useId();

    return (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 overflow-hidden" aria-hidden="true">
            {LAYERS.map((layer, index) => (
                <svg
                    key={layer.seconds}
                    className="wave-layer"
                    viewBox={`0 0 ${PERIOD * 2} 100`}
                    preserveAspectRatio="none"
                    style={{
                        width: `${layer.span * 200}%`,
                        height: layer.height,
                        animationDuration: `${layer.seconds}s`,
                        animationDirection: layer.reverse ? 'reverse' : 'normal',
                    }}
                >
                    <defs>
                        <linearGradient id={`${id}-${index}`} x1="0" y1="0" x2="0" y2="1">
                            <stop
                                offset="0"
                                style={{ stopColor: `var(--wave-${layer.tone})`, stopOpacity: layer.lens }}
                            />
                            <stop
                                offset={index === LAYERS.length - 1 ? 0.62 : 1}
                                style={{ stopColor: `var(--wave-${layer.tone})`, stopOpacity: 1 }}
                            />
                        </linearGradient>
                    </defs>
                    <path d={panelPath(PERIOD, layer.amplitude, 100)} fill={`url(#${id}-${index})`} />
                    <path d={crestPath(PERIOD, layer.amplitude)} className="wave-crest" />
                </svg>
            ))}
        </div>
    );
}

/** The launcher's bands of light, washed across whatever panel holds them. */
export function Ribbons({ className = '' }: { className?: string }) {
    const id = useId();

    return (
        <svg
            className={`ribbons pointer-events-none absolute inset-0 size-full ${className}`}
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            aria-hidden="true"
        >
            <defs>
                <linearGradient id={`${id}-run`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0" stopColor="#fff" stopOpacity="0" />
                    <stop offset="0.3" stopColor="#fff" stopOpacity="1" />
                    <stop offset="0.7" stopColor="#fff" stopOpacity="1" />
                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
                <linearGradient id={`${id}-fall`} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#fff" stopOpacity="1" />
                    <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
            </defs>
            {RIBBONS.map((ribbon, index) => {
                const { edge, band } = ribbonPaths(ribbon, 1000, 1000);

                return (
                    <g key={ribbon.startY} className="ribbon" style={{ animationDelay: `${index * -7}s` }}>
                        <path d={band} fill={`url(#${id}-fall)`} opacity={ribbon.light * 0.5} />
                        <path
                            d={edge}
                            fill="none"
                            stroke={`url(#${id}-run)`}
                            strokeWidth="1.5"
                            vectorEffect="non-scaling-stroke"
                            opacity={ribbon.light}
                        />
                    </g>
                );
            })}
        </svg>
    );
}

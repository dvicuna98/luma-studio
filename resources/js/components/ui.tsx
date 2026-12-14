import { Link, type InertiaLinkProps } from '@inertiajs/react';
import { useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLanguage } from '@/hooks/useLanguage';
import { msg } from '@/lib/i18n';
import type { PackStatus } from '@/types';
import Icon, { type IconName } from './Icon';

type Variant = 'soft' | 'accent' | 'flat' | 'danger';
type Size = 'sm' | 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
    soft: '',
    accent: 'control-accent',
    flat: 'control-flat',
    danger: 'text-bad',
};

const SIZES: Record<Size, string> = {
    sm: 'h-8 px-3 text-xs',
    md: 'h-10 px-4 text-sm',
    lg: 'h-12 px-6 text-base',
};

function controlClass(variant: Variant, size: Size, className: string): string {
    return `control ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    variant?: Variant;
    size?: Size;
    icon?: IconName;
}

export function Button({
    variant = 'soft',
    size = 'md',
    icon,
    className = '',
    children,
    type = 'button',
    ...rest
}: ButtonProps) {
    return (
        <button type={type} className={controlClass(variant, size, className)} {...rest}>
            {icon && <Icon name={icon} size={size === 'sm' ? 14 : 17} />}
            {children}
        </button>
    );
}

interface ButtonLinkProps extends Omit<InertiaLinkProps, 'size'> {
    variant?: Variant;
    size?: Size;
    icon?: IconName;
}

export function ButtonLink({
    variant = 'soft',
    size = 'md',
    icon,
    className = '',
    children,
    ...rest
}: ButtonLinkProps) {
    return (
        <Link className={controlClass(variant, size, className)} {...rest}>
            {icon && <Icon name={icon} size={size === 'sm' ? 14 : 17} />}
            {children}
        </Link>
    );
}

/** A square button holding only a glyph; `label` is what screen readers and the tooltip say. */
export function IconButton({
    icon,
    label,
    pressed,
    size = 36,
    className = '',
    ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
    icon: IconName;
    label: string;
    pressed?: boolean;
    size?: number;
}) {
    return (
        <button
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={pressed}
            className={`control shrink-0 ${className}`}
            style={{ width: size, height: size }}
            {...rest}
        >
            <Icon name={icon} size={Math.round(size * 0.5)} />
        </button>
    );
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
    return <div className={`soft p-6 ${className}`}>{children}</div>;
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
    label?: string;
    error?: string;
    hint?: string;
}

export function Field({ label, error, hint, className = '', id, ...rest }: FieldProps) {
    const { tm } = useLanguage();

    return (
        <label className={`block ${className}`} htmlFor={id}>
            {label && <span className="mb-1.5 block text-xs font-medium text-ink-soft">{label}</span>}
            <input id={id} className="field" aria-invalid={error ? true : undefined} {...rest} />
            {error ? (
                <span className="mt-1.5 block animate-fade text-xs text-bad">{tm(error)}</span>
            ) : (
                hint && <span className="mt-1.5 block text-xs text-ink-soft">{hint}</span>
            )}
        </label>
    );
}

interface SegmentedProps<T extends string> {
    value: T;
    options: readonly { value: T; label: string; count?: number }[];
    onChange: (value: T) => void;
    size?: 'sm' | 'md';
    label: string;
}

/** A row of choices in a groove, with the chosen one raised out of it. */
export function Segmented<T extends string>({ value, options, onChange, size = 'md', label }: SegmentedProps<T>) {
    return (
        <div role="radiogroup" aria-label={label} className="groove inline-flex max-w-full gap-1 overflow-x-auto p-1">
            {options.map((option) => {
                const active = option.value === value;

                return (
                    <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => onChange(option.value)}
                        className={`shrink-0 rounded-[10px] font-medium whitespace-nowrap transition-all duration-200 ${
                            size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3.5 py-1.5 text-sm'
                        } ${active ? 'soft-sm text-accent' : 'text-ink-soft hover:text-ink'}`}
                    >
                        {option.label}
                        {option.count !== undefined && (
                            <span className="ml-1.5 text-[0.7em] opacity-70">{option.count}</span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

/** The launcher's switch: a knob sliding in a groove. */
export function Switch({
    checked,
    onChange,
    label,
}: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    label: string;
}) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            onClick={() => onChange(!checked)}
            className="flex items-center gap-2.5 text-left text-xs font-medium text-ink-soft"
        >
            <span
                className={`groove relative h-5 w-9 shrink-0 rounded-full transition-colors duration-200 ${checked ? 'bg-accent/40!' : ''}`}
            >
                <span
                    className={`absolute top-0.5 left-0.5 size-4 rounded-full transition-transform duration-200 ease-[var(--ease-emphasized)] ${
                        checked ? 'translate-x-4 bg-accent' : 'bg-card shadow-[1px_1px_3px_var(--luma-relief-dark)]'
                    }`}
                />
            </span>
            {label}
        </button>
    );
}

interface SliderProps {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    onChange: (value: number) => void;
    /** How the value is written next to the label. */
    format?: (value: number) => string;
}

export function Slider({ label, value, min, max, step = 1, onChange, format = String }: SliderProps) {
    return (
        <label className="block">
            <span className="mb-1.5 flex justify-between text-xs font-medium text-ink-soft">
                {label}
                <span className="font-mono text-ink">{format(value)}</span>
            </span>
            <input
                type="range"
                className="slider w-full"
                min={min}
                max={max}
                step={step}
                value={value}
                onChange={(event) => onChange(Number(event.target.value))}
            />
        </label>
    );
}

interface ModalProps {
    title: string;
    onClose: () => void;
    children: ReactNode;
    /** The widest the dialog grows, as a Tailwind max-width class. */
    width?: string;
}

export function Modal({ title, onClose, children, width = 'max-w-md' }: ModalProps) {
    const { t } = useLanguage();
    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.stopPropagation();
                onClose();
            }
        };

        window.addEventListener('keydown', onKey, true);

        return () => window.removeEventListener('keydown', onKey, true);
    }, [onClose]);

    return createPortal(
        <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={title}
        >
            <button
                type="button"
                aria-label={t('Close')}
                tabIndex={-1}
                className="absolute inset-0 animate-fade cursor-default bg-[rgb(20_22_32/0.45)] backdrop-blur-sm"
                onClick={onClose}
            />
            <div
                className={`glass glass-thick relative max-h-[92vh] w-full animate-pop overflow-y-auto p-6 scroll-soft ${width}`}
            >
                <div className="mb-5 flex items-center justify-between gap-4">
                    <h2 className="text-lg font-medium">{title}</h2>
                    <IconButton icon="close" label={t('Close')} size={32} className="control-flat" onClick={onClose} />
                </div>
                {children}
            </div>
        </div>,
        document.body,
    );
}

interface PageHeaderProps {
    eyebrow?: ReactNode;
    title: ReactNode;
    subtitle?: ReactNode;
    actions?: ReactNode;
}

export function PageHeader({ eyebrow, title, subtitle, actions }: PageHeaderProps) {
    return (
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
                {eyebrow && (
                    <div className="mb-2 text-xs font-medium tracking-[0.14em] text-accent uppercase">{eyebrow}</div>
                )}
                <h1 className="text-3xl font-light tracking-tight sm:text-4xl">{title}</h1>
                {subtitle && <p className="mt-2 max-w-2xl text-sm text-ink-soft">{subtitle}</p>}
            </div>
            {actions && (
                <div data-tour="page-actions" className="flex flex-wrap items-center gap-3">
                    {actions}
                </div>
            )}
        </header>
    );
}

export function EmptyState({
    icon,
    title,
    children,
    action,
}: {
    icon: IconName;
    title: string;
    children?: ReactNode;
    action?: ReactNode;
}) {
    return (
        <div className="groove flex flex-col items-center rounded-card px-6 py-14 text-center">
            <span className="soft-sm mb-4 flex size-14 items-center justify-center rounded-full text-accent">
                <Icon name={icon} size={24} />
            </span>
            <h3 className="text-base font-medium">{title}</h3>
            {children && <p className="mt-1.5 max-w-sm text-sm text-ink-soft">{children}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}

export function Stat({
    label,
    value,
    icon,
    tone = 'ink',
}: {
    label: string;
    value: ReactNode;
    icon: IconName;
    tone?: 'ink' | 'accent' | 'good' | 'warn' | 'bad';
}) {
    const tones = {
        ink: 'text-ink-soft',
        accent: 'text-accent',
        good: 'text-good',
        warn: 'text-warn',
        bad: 'text-bad',
    };

    return (
        <div className="soft flex items-center gap-4 p-5">
            <span className={`groove flex size-11 shrink-0 items-center justify-center rounded-full ${tones[tone]}`}>
                <Icon name={icon} size={20} />
            </span>
            <div className="min-w-0">
                <div className="text-2xl leading-tight font-light tabular-nums">{value}</div>
                <div className="truncate text-xs text-ink-soft">{label}</div>
            </div>
        </div>
    );
}

type Tone = 'info' | 'good' | 'warn' | 'bad';

const TONES: Record<Tone, { text: string; icon: IconName }> = {
    info: { text: 'text-accent', icon: 'info' },
    good: { text: 'text-good', icon: 'check' },
    warn: { text: 'text-warn', icon: 'alert' },
    bad: { text: 'text-bad', icon: 'alert' },
};

export function Banner({ tone = 'info', title, children }: { tone?: Tone; title?: string; children: ReactNode }) {
    return (
        <div className="groove flex animate-fade gap-3 rounded-card p-4 text-sm">
            <Icon name={TONES[tone].icon} size={18} className={`mt-0.5 shrink-0 ${TONES[tone].text}`} />
            <div className="min-w-0">
                {title && <div className={`font-medium ${TONES[tone].text}`}>{title}</div>}
                <div className="text-ink-soft">{children}</div>
            </div>
        </div>
    );
}

const STATUSES: Record<PackStatus, { label: string; tone: string }> = {
    draft: { label: msg('Draft'), tone: 'text-ink-soft' },
    submitted: { label: msg('In review'), tone: 'text-warn' },
    approved: { label: msg('Approved'), tone: 'text-good' },
    rejected: { label: msg('Changes requested'), tone: 'text-bad' },
    published: { label: msg('Published'), tone: 'text-accent' },
};

export function StatusBadge({ status }: { status: PackStatus }) {
    const { label, tone } = STATUSES[status];
    const { t } = useLanguage();

    return (
        <span
            className={`groove inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium whitespace-nowrap ${tone}`}
        >
            <span className="size-1.5 rounded-full bg-current" />
            {t(label)}
        </span>
    );
}

export function Chip({ children }: { children: ReactNode }) {
    return (
        <span className="groove inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[11px] text-ink-soft">
            {children}
        </span>
    );
}

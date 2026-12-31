import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2, X, AlertTriangle, Inbox } from 'lucide-react';
import { cx } from '../lib/utils.js';

/* ---------------------------------- tones --------------------------------- */

export const TONE_CLASSES = {
  slate: {
    badge: 'bg-slate-100 text-slate-700 ring-slate-200',
    icon: 'bg-slate-100 text-slate-600',
    bar: 'bg-slate-400',
    hex: '#94a3b8',
  },
  emerald: {
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    icon: 'bg-emerald-50 text-emerald-600',
    bar: 'bg-emerald-500',
    hex: '#10b981',
  },
  amber: {
    badge: 'bg-blue-50 text-electric-600 ring-blue-200',
    icon: 'bg-blue-50 text-electric-500',
    bar: 'bg-electric-500',
    hex: '#1D7AFC',
  },
  orange: {
    badge: 'bg-orange-50 text-orange-700 ring-orange-200',
    icon: 'bg-orange-50 text-orange-600',
    bar: 'bg-orange-500',
    hex: '#f97316',
  },
  rose: {
    badge: 'bg-rose-50 text-rose-700 ring-rose-200',
    icon: 'bg-rose-50 text-rose-600',
    bar: 'bg-rose-500',
    hex: '#f43f5e',
  },
  sky: {
    badge: 'bg-sky-50 text-sky-700 ring-sky-200',
    icon: 'bg-sky-50 text-sky-600',
    bar: 'bg-sky-500',
    hex: '#0ea5e9',
  },
  cyan: {
    badge: 'bg-cyan-50 text-cyan-700 ring-cyan-200',
    icon: 'bg-cyan-50 text-cyan-600',
    bar: 'bg-cyan-500',
    hex: '#06b6d4',
  },
  teal: {
    badge: 'bg-teal-50 text-teal-700 ring-teal-200',
    icon: 'bg-teal-50 text-teal-600',
    bar: 'bg-teal-500',
    hex: '#14b8a6',
  },
  violet: {
    badge: 'bg-violet-50 text-violet-700 ring-violet-200',
    icon: 'bg-violet-50 text-violet-600',
    bar: 'bg-violet-500',
    hex: '#8b5cf6',
  },
  indigo: {
    badge: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
    icon: 'bg-indigo-50 text-indigo-600',
    bar: 'bg-indigo-500',
    hex: '#6366f1',
  },
};

export function toneHex(tone) {
  return TONE_CLASSES[tone]?.hex || TONE_CLASSES.slate.hex;
}

/* --------------------------------- Spinner -------------------------------- */

export function Spinner({ className, size = 22 }) {
  return <Loader2 size={size} className={cx('animate-spin text-electric-500', className)} />;
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="flex min-h-[46vh] flex-col items-center justify-center gap-3 text-slate-500">
      <Spinner size={34} />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

/* --------------------------------- Button --------------------------------- */

const BUTTON_VARIANTS = {
  primary:
    'bg-electric-500 text-white hover:bg-electric-600 active:bg-blue-700 shadow-sm focus-visible:ring-electric-500/40',
  dark: 'bg-navy-900 text-white hover:bg-navy-800 active:bg-navy-950 shadow-sm focus-visible:ring-navy-900/30',
  secondary:
    'bg-white text-navy-900 border border-slate-200 hover:bg-slate-50 hover:border-slate-300 shadow-sm focus-visible:ring-slate-400/30',
  danger:
    'bg-rose-600 text-white hover:bg-rose-500 active:bg-rose-700 shadow-sm focus-visible:ring-rose-500/40',
  ghost: 'text-slate-600 hover:bg-slate-100 hover:text-navy-900 focus-visible:ring-slate-400/30',
  subtle:
    'bg-blue-50 text-electric-600 border border-blue-200 hover:bg-blue-100 focus-visible:ring-electric-500/30',
};

const BUTTON_SIZES = {
  sm: 'min-h-[34px] px-3 py-1.5 text-xs gap-1.5 rounded-lg',
  md: 'h-10 px-4 text-sm gap-2 rounded-xl',
  lg: 'h-11 px-5 text-sm gap-2 rounded-xl',
  icon: 'h-9 w-9 rounded-lg justify-center',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  loading = false,
  disabled,
  children,
  ...props
}) {
  return (
    <button
      className={cx(
        'inline-flex select-none items-center justify-center font-semibold transition-all duration-150',
        'focus:outline-none focus-visible:ring-4 disabled:pointer-events-none disabled:opacity-55',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

/* ---------------------------------- Badge --------------------------------- */

export function Badge({ tone = 'slate', children, dot = false, className }) {
  const t = TONE_CLASSES[tone] || TONE_CLASSES.slate;
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ring-1 ring-inset',
        t.badge,
        className,
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

/* ---------------------------------- Card ---------------------------------- */

export function Card({ className, children, ...props }) {
  return (
    <div className={cx('card', className)} {...props}>
      {children}
    </div>
  );
}

export function CardHeader({ icon: Icon, title, subtitle, action, className }) {
  return (
    <div className={cx('flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {Icon && (
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-electric-400">
            <Icon size={18} />
          </span>
        )}
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-bold text-slate-900">{title}</h3>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

/* -------------------------------- StatCard -------------------------------- */

export function StatCard({ icon: Icon, label, value, hint, tone = 'amber', onClick, active }) {
  const t = TONE_CLASSES[tone] || TONE_CLASSES.amber;
  const clickable = typeof onClick === 'function';
  return (
    <Card
      onClick={onClick}
      className={cx(
        'group relative overflow-hidden p-5 transition-all duration-200',
        clickable && 'cursor-pointer hover:-translate-y-0.5 hover:shadow-pop',
        active && 'ring-2 ring-electric-500',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">{label}</p>
          <p className="mt-2 text-[28px] font-extrabold leading-none tracking-tight text-slate-900">
            {value}
          </p>
          {hint && <p className="mt-2 truncate text-xs font-medium text-slate-500">{hint}</p>}
        </div>
        <span className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105', t.icon)}>
          <Icon size={21} strokeWidth={2.2} />
        </span>
      </div>
    </Card>
  );
}

/* ------------------------------- ProgressBar ------------------------------ */

export function ProgressBar({ value = 0, tone = 'amber', className, barClassName }) {
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const t = TONE_CLASSES[tone] || TONE_CLASSES.amber;
  return (
    <div className={cx('h-2 w-full overflow-hidden rounded-full bg-slate-100', className)}>
      <div
        className={cx('h-full rounded-full transition-[width] duration-700 ease-out', t.bar, barClassName)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

/* ---------------------------------- Donut --------------------------------- */

export function Donut({ value = 0, size = 132, stroke = 11, tone = 'amber', color, children }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, Number(value) || 0));
  const offset = circumference * (1 - pct / 100);
  const hex = color || toneHex(tone);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="#e2e8f0" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={hex}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.8s cubic-bezier(0.22,1,0.36,1), stroke 0.3s' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

/* ---------------------------------- Field --------------------------------- */

export function Field({ label, required, error, hint, children, className }) {
  return (
    <div className={className}>
      {label && (
        <label className="label">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-slate-400">{hint}</p>
      ) : null}
    </div>
  );
}

/* ---------------------------------- Modal --------------------------------- */

const MODAL_SIZES = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
};

export function Modal({ open, onClose, title, subtitle, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-0 sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[2px] animate-fade-in" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        className={cx(
          'relative flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-pop animate-rise-in sm:rounded-3xl',
          MODAL_SIZES[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight text-slate-900">{title}</h2>
            {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close dialog"
          >
            <X size={19} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

/* ------------------------------- ConfirmDialog ---------------------------- */

export function ConfirmDialog({
  open,
  title = 'Are you sure?',
  message,
  confirmText = 'Delete',
  cancelText = 'Cancel',
  tone = 'danger',
  loading = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal open={open} onClose={onClose} size="sm" title={title}>
      <div className="flex items-start gap-4">
        <span className={cx('flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl', TONE_CLASSES[tone]?.icon || TONE_CLASSES.rose.icon)}>
          <AlertTriangle size={22} />
        </span>
        <p className="pt-1.5 text-sm leading-relaxed text-slate-600">{message}</p>
      </div>
      <div className="mt-6 flex justify-end gap-2.5">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          {cancelText}
        </Button>
        <Button variant={tone === 'danger' ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
          {confirmText}
        </Button>
      </div>
    </Modal>
  );
}

/* -------------------------------- EmptyState ------------------------------ */

export function EmptyState({ icon: Icon = Inbox, title, message, action, className }) {
  return (
    <div className={cx('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-100 text-slate-400">
        <Icon size={30} strokeWidth={1.8} />
      </span>
      <h3 className="mt-4 text-base font-bold text-slate-800">{title}</h3>
      {message && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/* -------------------------------- ErrorState ------------------------------ */

export function ErrorState({ message = 'Something went wrong.', onRetry, className }) {
  return (
    <div className={cx('flex flex-col items-center justify-center px-6 py-14 text-center', className)}>
      <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-rose-50 text-rose-500">
        <AlertTriangle size={30} strokeWidth={1.8} />
      </span>
      <h3 className="mt-4 text-base font-bold text-slate-800">Failed to load</h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" className="mt-5" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

/* -------------------------------- PageHeader ------------------------------ */

export function PageHeader({ icon: Icon, title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="flex items-center gap-3.5">
        {Icon && (
          <span className="hidden h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-electric-400 shadow-sm sm:flex">
            <Icon size={23} />
          </span>
        )}
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 sm:text-[28px]">{title}</h1>
          {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        </div>
      </div>
      {children && <div className="flex flex-wrap items-center gap-2.5">{children}</div>}
    </div>
  );
}

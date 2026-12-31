import { cx } from '../lib/utils.js';

// Custom tyre mark: navy rubber ring + electric blue tread blocks & hub.
export function TyreMark({ size = 38, className }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      className={cx('shrink-0', className)}
      aria-hidden="true"
    >
      <circle cx="24" cy="24" r="21" fill="#0A192F" />
      {/* tread blocks */}
      {Array.from({ length: 12 }).map((_, i) => {
        const angle = (i * 30 * Math.PI) / 180;
        const x1 = 24 + Math.cos(angle) * 18.5;
        const y1 = 24 + Math.sin(angle) * 18.5;
        const x2 = 24 + Math.cos(angle) * 21;
        const y2 = 24 + Math.sin(angle) * 21;
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            stroke="#1D7AFC"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        );
      })}
      <circle cx="24" cy="24" r="13.5" fill="#112240" stroke="#38BDF8" strokeWidth="1.4" strokeOpacity="0.45" />
      <circle cx="24" cy="24" r="5.2" fill="#1D7AFC" />
      <circle cx="24" cy="24" r="2" fill="#FFFFFF" />
    </svg>
  );
}

export function Logo({ compact = false, light = false, className }) {
  return (
    <div className={cx('flex items-center gap-2.5', className)}>
      <TyreMark size={compact ? 32 : 40} />
      {!compact && (
        <div className="leading-none">
          <p className={cx('text-[19px] font-black tracking-tight', light ? 'text-white' : 'text-navy-900')}>
            Tyre<span className="text-electric-500">Track</span>
          </p>
          <p className={cx('mt-1 text-[10px] font-bold uppercase tracking-[0.18em]', light ? 'text-slate-400' : 'text-slate-400')}>
            Automotive Care
          </p>
        </div>
      )}
    </div>
  );
}

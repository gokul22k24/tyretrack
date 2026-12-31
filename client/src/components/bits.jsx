import { Car, CarFront, Truck, Bike, Disc3 } from 'lucide-react';
import { Badge, ProgressBar } from './ui.jsx';
import { SERVICE_TYPE_MAP, SEVERITY_META, POSITION_LABELS } from '../lib/constants.js';
import { healthTone, treadTone, getPressureStatus, getTreadCondition, psiToBar } from '../lib/utils.js';

export function VehicleTypeIcon({ type, size = 20, className }) {
  const props = { size, className, strokeWidth: 2 };
  switch (type) {
    case 'truck':
    case 'van':
      return <Truck {...props} />;
    case 'motorcycle':
      return <Bike {...props} />;
    case 'suv':
      return <CarFront {...props} />;
    default:
      return <Car {...props} />;
  }
}

export function PositionBadge({ position }) {
  if (!position) return <span className="text-xs font-medium italic text-slate-400">Unassigned</span>;
  return (
    <span className="inline-flex items-center rounded-md bg-navy-900 px-2 py-1 font-mono text-[11px] font-bold tracking-wide text-electric-400">
      {position}
    </span>
  );
}

export function ServiceBadge({ type }) {
  const meta = SERVICE_TYPE_MAP[type] || { label: type, tone: 'slate' };
  return <Badge tone={meta.tone}>{meta.label}</Badge>;
}

export function SeverityBadge({ severity }) {
  const meta = SEVERITY_META[severity] || { label: severity, tone: 'slate' };
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}

export function StatusBadge({ status }) {
  return status === 'active' ? (
    <Badge tone="emerald" dot>
      Active
    </Badge>
  ) : (
    <Badge tone="slate" dot>
      Retired
    </Badge>
  );
}

export function HealthBadge({ score }) {
  if (score === null || score === undefined) return <Badge tone="slate">No tyres</Badge>;
  return <Badge tone={healthTone(score)}>{score}% health</Badge>;
}

export function HealthBar({ score, showLabel = true }) {
  if (score === null || score === undefined) {
    return <span className="text-xs italic text-slate-400">No active tyres</span>;
  }
  return (
    <div className="flex items-center gap-2.5">
      <ProgressBar value={score} tone={healthTone(score)} className="w-24" />
      {showLabel && <span className="w-9 text-right text-xs font-bold text-slate-600">{score}%</span>}
    </div>
  );
}

export function TreadConditionBadge({ mm }) {
  const meta = getTreadCondition(mm);
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}

export function TreadCell({ mm, showBar = true }) {
  const value = Number(mm || 0);
  const tone = treadTone(value);
  const pct = Math.min(100, (value / 9) * 100);
  return (
    <div className="min-w-[125px]">
      <div className="flex items-center gap-2">
        <div className="flex items-baseline gap-1">
          <span className="text-sm font-extrabold text-slate-800">{value.toFixed(1)}</span>
          <span className="text-[11px] font-semibold text-slate-400">mm</span>
        </div>
        <TreadConditionBadge mm={value} />
      </div>
      {showBar && (
        <div className="mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-slate-100">
          <div
            className={
              tone === 'rose'
                ? 'h-full rounded-full bg-rose-500'
                : tone === 'orange'
                  ? 'h-full rounded-full bg-orange-500'
                  : tone === 'amber'
                    ? 'h-full rounded-full bg-amber-500'
                    : 'h-full rounded-full bg-emerald-500'
            }
            style={{ width: `${pct}%` }}
          />
        </div>
      )}
    </div>
  );
}

export function TyreBrand({ brand, model, size }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-navy-900 text-electric-400">
        <Disc3 size={20} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-sm font-bold text-slate-900">
          {brand} {model ? <span className="font-semibold text-slate-600">{model}</span> : null}
        </p>
        <p className="truncate text-xs font-medium text-slate-400">{size || 'Size not set'}</p>
      </div>
    </div>
  );
}

export function PressureBadge({ pressurePsi, targetPsi }) {
  const meta = getPressureStatus(pressurePsi, targetPsi);
  return (
    <Badge tone={meta.tone} dot>
      {meta.label}
    </Badge>
  );
}

export function PressureCell({ pressurePsi, targetPsi }) {
  const p = Number(pressurePsi || 0);
  const t = Number(targetPsi || 0);
  const pBar = psiToBar(p).toFixed(2);
  const tBar = psiToBar(t).toFixed(2);
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 whitespace-nowrap">
        <span className="font-bold text-navy-900">{p.toFixed(1)} psi</span>
        <span className="text-xs font-medium text-slate-500">({pBar} bar)</span>
        <PressureBadge pressurePsi={p} targetPsi={t} />
      </div>
      <p className="text-[11px] text-slate-400">
        Rec: {t.toFixed(1)} psi ({tBar} bar)
      </p>
    </div>
  );
}

export function positionLabel(value) {
  return POSITION_LABELS[value] || value || 'Unassigned';
}

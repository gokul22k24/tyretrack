import { useMemo, useState } from 'react';
import { Calculator, Disc3, Gauge, ArrowRightLeft } from 'lucide-react';
import { PageHeader, Card, CardHeader, Field, ProgressBar, Badge } from '../components/ui.jsx';
import { LEGAL_TREAD_MM } from '../lib/constants.js';
import { formatNumber, treadTone } from '../lib/utils.js';

function parseTyreSpec(width, aspect, rim) {
  const w = Number(width) || 0;
  const a = Number(aspect) || 0;
  const r = Number(rim) || 0;
  const sidewall = (w * a) / 100;
  const diameter = r * 25.4 + 2 * sidewall;
  const circumference = Math.PI * diameter;
  return { sidewall, diameter, circumference };
}

export default function CalculatorPage() {
  // Tread Life Estimator
  const [initialTread, setInitialTread] = useState(8.0);
  const [currentTread, setCurrentTread] = useState(5.2);
  const [wearRate, setWearRate] = useState(0.12);
  const [monthlyKm, setMonthlyKm] = useState(1200);

  // Tyre Size Comparison
  const [stock, setStock] = useState({ width: 195, aspect: 65, rim: 15 });
  const [nextSize, setNextSize] = useState({ width: 205, aspect: 55, rim: 16 });

  const lifeStats = useMemo(() => {
    const init = Math.max(LEGAL_TREAD_MM, Number(initialTread) || 8);
    const curr = Math.max(0, Number(currentTread) || 0);
    const rate = Math.max(0.01, Number(wearRate) || 0.12);
    const mKm = Math.max(1, Number(monthlyKm) || 1000);

    const usableTotal = Math.max(0.1, init - LEGAL_TREAD_MM);
    const usableLeft = Math.max(0, curr - LEGAL_TREAD_MM);
    const pctLeft = Math.min(100, Math.round((usableLeft / usableTotal) * 100));
    const remainingKm = Math.round((usableLeft / rate) * 1000);
    const monthsLeft = remainingKm / mKm;

    return { usableLeft, pctLeft, remainingKm, monthsLeft };
  }, [initialTread, currentTread, wearRate, monthlyKm]);

  const sizeDiff = useMemo(() => {
    const a = parseTyreSpec(stock.width, stock.aspect, stock.rim);
    const b = parseTyreSpec(nextSize.width, nextSize.aspect, nextSize.rim);
    const diffPct = a.diameter > 0 ? ((b.diameter - a.diameter) / a.diameter) * 100 : 0;
    const speedAt100 = 100 * (1 + diffPct / 100);
    return { a, b, diffPct, speedAt100 };
  }, [stock, nextSize]);

  const safeFitment = Math.abs(sizeDiff.diffPct) <= 3;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Calculator}
        title="Tyre Calculators"
        subtitle="Estimate remaining tread life and compare tyre size / speedometer differences"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Tread Life Estimator */}
        <Card>
          <CardHeader
            icon={Gauge}
            title="Remaining Tread Life Estimator"
            subtitle={`Calculates usable tread down to the ${LEGAL_TREAD_MM} mm legal limit`}
          />
          <div className="space-y-5 p-6">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Initial tread (mm)">
                <input
                  type="number"
                  step="0.1"
                  min={2}
                  max={15}
                  className="input"
                  value={initialTread}
                  onChange={(e) => setInitialTread(e.target.value)}
                />
              </Field>
              <Field label="Current tread (mm)">
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={15}
                  className="input"
                  value={currentTread}
                  onChange={(e) => setCurrentTread(e.target.value)}
                />
              </Field>
              <Field label="Wear rate (mm / 1,000 km)">
                <input
                  type="number"
                  step="0.01"
                  min={0.01}
                  max={2}
                  className="input"
                  value={wearRate}
                  onChange={(e) => setWearRate(e.target.value)}
                />
              </Field>
              <Field label="Monthly driving (km)">
                <input
                  type="number"
                  step={100}
                  min={50}
                  className="input"
                  value={monthlyKm}
                  onChange={(e) => setMonthlyKm(e.target.value)}
                />
              </Field>
            </div>

            <div className="rounded-2xl bg-navy-900 p-5 text-white">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Usable life remaining
                </span>
                <span className="text-sm font-extrabold text-electric-400">{lifeStats.pctLeft}%</span>
              </div>
              <ProgressBar
                value={lifeStats.pctLeft}
                tone={treadTone(currentTread)}
                className="mt-2.5 bg-navy-800"
              />

              <div className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-white/5 p-3">
                  <p className="text-[11px] text-slate-400">Distance Left</p>
                  <p className="mt-1 text-base font-extrabold text-white">
                    {formatNumber(lifeStats.remainingKm)} km
                  </p>
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <p className="text-[11px] text-slate-400">Time Left</p>
                  <p className="mt-1 text-base font-extrabold text-white">
                    {lifeStats.monthsLeft.toFixed(1)} mo
                  </p>
                </div>
                <div className="rounded-xl bg-white/5 p-3">
                  <p className="text-[11px] text-slate-400">Usable Tread</p>
                  <p className="mt-1 text-base font-extrabold text-white">
                    {lifeStats.usableLeft.toFixed(1)} mm
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Tyre Size Comparison */}
        <Card>
          <CardHeader
            icon={ArrowRightLeft}
            title="Tyre Size & Speedometer Comparator"
            subtitle="Keep overall diameter change within ±3% for safe ABS & gearing"
          />
          <div className="space-y-5 p-6">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-500">
                  <Disc3 size={14} /> Stock Size
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <Field label="Width">
                    <input
                      type="number"
                      className="input px-2.5 text-center"
                      value={stock.width}
                      onChange={(e) => setStock((s) => ({ ...s, width: e.target.value }))}
                    />
                  </Field>
                  <Field label="Aspect">
                    <input
                      type="number"
                      className="input px-2.5 text-center"
                      value={stock.aspect}
                      onChange={(e) => setStock((s) => ({ ...s, aspect: e.target.value }))}
                    />
                  </Field>
                  <Field label="Rim">
                    <input
                      type="number"
                      className="input px-2.5 text-center"
                      value={stock.rim}
                      onChange={(e) => setStock((s) => ({ ...s, rim: e.target.value }))}
                    />
                  </Field>
                </div>
                <p className="text-xs text-slate-500">
                  Diameter: <strong className="text-slate-800">{sizeDiff.a.diameter.toFixed(1)} mm</strong>
                </p>
              </div>

              <div className="space-y-3 rounded-2xl border border-blue-200 bg-blue-50/40 p-4">
                <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-electric-600">
                  <Disc3 size={14} /> New Size
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <Field label="Width">
                    <input
                      type="number"
                      className="input px-2.5 text-center"
                      value={nextSize.width}
                      onChange={(e) => setNextSize((s) => ({ ...s, width: e.target.value }))}
                    />
                  </Field>
                  <Field label="Aspect">
                    <input
                      type="number"
                      className="input px-2.5 text-center"
                      value={nextSize.aspect}
                      onChange={(e) => setNextSize((s) => ({ ...s, aspect: e.target.value }))}
                    />
                  </Field>
                  <Field label="Rim">
                    <input
                      type="number"
                      className="input px-2.5 text-center"
                      value={nextSize.rim}
                      onChange={(e) => setNextSize((s) => ({ ...s, rim: e.target.value }))}
                    />
                  </Field>
                </div>
                <p className="text-xs text-slate-500">
                  Diameter: <strong className="text-slate-800">{sizeDiff.b.diameter.toFixed(1)} mm</strong>
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-bold text-slate-700">Diameter Difference</span>
                <Badge tone={safeFitment ? 'emerald' : 'rose'}>
                  {sizeDiff.diffPct >= 0 ? '+' : ''}
                  {sizeDiff.diffPct.toFixed(2)}% · {safeFitment ? 'Within ±3% limit' : 'Exceeds ±3% limit'}
                </Badge>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200/70">
                  <p className="text-xs text-slate-400">Sidewall change</p>
                  <p className="mt-0.5 font-extrabold text-slate-800">
                    {(sizeDiff.b.sidewall - sizeDiff.a.sidewall).toFixed(1)} mm
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 ring-1 ring-slate-200/70">
                  <p className="text-xs text-slate-400">Actual speed at 100 km/h</p>
                  <p className="mt-0.5 font-extrabold text-slate-800">
                    {sizeDiff.speedAt100.toFixed(1)} km/h
                  </p>
                </div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

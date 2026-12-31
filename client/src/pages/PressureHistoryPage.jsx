import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Gauge, Plus, TrendingUp, FilterX } from 'lucide-react';
import {
  PageHeader,
  PageLoader,
  ErrorState,
  Card,
  CardHeader,
  Button,
  EmptyState,
  Modal,
  Field,
  Badge,
} from '../components/ui.jsx';
import { PositionBadge, PressureBadge } from '../components/bits.jsx';
import { useFetch } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import { POSITIONS } from '../lib/constants.js';
import { barToPsi, formatDate, psiToBar, toDateInputValue } from '../lib/utils.js';

const POSITION_COLORS = {
  FL: '#1D7AFC',
  FR: '#06B6D4',
  RL: '#10B981',
  RR: '#8B5CF6',
  ML: '#F59E0B',
  MR: '#F97316',
  SPARE: '#64748B',
};

function PressureChart({ readings, unit }) {
  const [hovered, setHovered] = useState(null);

  const chartData = useMemo(() => {
    if (!readings || readings.length === 0) return null;
    const sorted = [...readings].sort((a, b) => {
      const da = String(a.recorded_at).localeCompare(String(b.recorded_at));
      return da !== 0 ? da : a.id - b.id;
    });

    const dates = Array.from(new Set(sorted.map((r) => String(r.recorded_at).slice(0, 10))));
    const positions = Array.from(new Set(sorted.map((r) => r.position || 'UNASSIGNED')));
    const values = sorted.map((r) =>
      unit === 'bar' ? Number(r.pressure_bar) : Number(r.pressure_psi),
    );
    const targets = sorted.map((r) =>
      unit === 'bar'
        ? psiToBar(r.target_pressure_psi)
        : Number(r.target_pressure_psi || 33),
    );

    const minVal = Math.floor(Math.min(...values, ...targets) - (unit === 'bar' ? 0.3 : 4));
    const maxVal = Math.ceil(Math.max(...values, ...targets) + (unit === 'bar' ? 0.3 : 4));
    const avgTarget =
      targets.reduce((a, b) => a + b, 0) / Math.max(1, targets.length);

    return { sorted, dates, positions, minVal: Math.max(0, minVal), maxVal, avgTarget };
  }, [readings, unit]);

  if (!chartData) return null;

  const width = 760;
  const height = 260;
  const padL = 48;
  const padR = 24;
  const padT = 20;
  const padB = 36;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const { sorted, dates, positions, minVal, maxVal, avgTarget } = chartData;
  const xForDate = (dateStr) => {
    if (dates.length <= 1) return padL + innerW / 2;
    const idx = dates.indexOf(dateStr);
    return padL + (idx / (dates.length - 1)) * innerW;
  };
  const yForVal = (v) => {
    const span = Math.max(0.1, maxVal - minVal);
    return padT + innerH - ((v - minVal) / span) * innerH;
  };

  const yTarget = yForVal(avgTarget);
  const gridSteps = 4;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {positions.map((pos) => (
            <span key={pos} className="inline-flex items-center gap-1.5 font-bold text-slate-600">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: POSITION_COLORS[pos] || '#0A192F' }}
              />
              {pos}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-400">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-emerald-500" />
            Recommended ({unit === 'bar' ? `${avgTarget.toFixed(2)} bar` : `${avgTarget.toFixed(1)} psi`})
          </span>
        </div>

        {hovered && (
          <div className="rounded-xl bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white">
            {formatDate(hovered.recorded_at)} · {hovered.position} ·{' '}
            {Number(hovered.pressure_psi).toFixed(1)} psi ({Number(hovered.pressure_bar).toFixed(2)} bar)
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-64 w-full min-w-[520px] select-none"
          role="img"
          aria-label="Tyre pressure history chart"
        >
          {/* Horizontal grid lines */}
          {Array.from({ length: gridSteps + 1 }).map((_, i) => {
            const val = minVal + ((maxVal - minVal) * i) / gridSteps;
            const y = yForVal(val);
            return (
              <g key={i}>
                <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-400 text-[10px] font-semibold"
                >
                  {unit === 'bar' ? val.toFixed(1) : Math.round(val)}
                </text>
              </g>
            );
          })}

          {/* Recommended reference line */}
          <line
            x1={padL}
            y1={yTarget}
            x2={width - padR}
            y2={yTarget}
            stroke="#10B981"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />

          {/* Lines & points per position */}
          {positions.map((pos) => {
            const color = POSITION_COLORS[pos] || '#0A192F';
            const pts = sorted.filter((r) => (r.position || 'UNASSIGNED') === pos);
            const pathD = pts
              .map((r, idx) => {
                const x = xForDate(String(r.recorded_at).slice(0, 10));
                const v = unit === 'bar' ? Number(r.pressure_bar) : Number(r.pressure_psi);
                const y = yForVal(v);
                return `${idx === 0 ? 'M' : 'L'} ${x} ${y}`;
              })
              .join(' ');

            return (
              <g key={pos}>
                {pts.length > 1 && (
                  <path d={pathD} fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
                )}
                {pts.map((r) => {
                  const x = xForDate(String(r.recorded_at).slice(0, 10));
                  const v = unit === 'bar' ? Number(r.pressure_bar) : Number(r.pressure_psi);
                  const y = yForVal(v);
                  return (
                    <circle
                      key={r.id}
                      cx={x}
                      cy={y}
                      r={5}
                      fill="#FFFFFF"
                      stroke={color}
                      strokeWidth="2.5"
                      className="cursor-pointer"
                      onMouseEnter={() => setHovered(r)}
                      onMouseLeave={() => setHovered(null)}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* X-axis date labels */}
          {dates.map((d, idx) => {
            const step = Math.max(1, Math.ceil(dates.length / 7));
            if (idx % step !== 0 && idx !== dates.length - 1) return null;
            const x = xForDate(d);
            return (
              <text
                key={d}
                x={x}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-400 text-[10px] font-semibold"
              >
                {formatDate(d, { day: '2-digit', month: 'short' })}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

function RecordPressureModal({ open, onClose, onSaved, vehicles = [], tyres = [] }) {
  const [vehicleId, setVehicleId] = useState('');
  const [tyreId, setTyreId] = useState('');
  const [unit, setUnit] = useState('psi');
  const [pressureInput, setPressureInput] = useState('33');
  const [recordedAt, setRecordedAt] = useState(toDateInputValue(new Date()));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  const vehicleTyres = useMemo(
    () => tyres.filter((t) => t.status === 'active' && String(t.vehicle_id) === String(vehicleId)),
    [tyres, vehicleId],
  );

  useEffect(() => {
    if (!open) return;
    const defaultVid = String(vehicles[0]?.id || '');
    setVehicleId(defaultVid);
    setUnit('psi');
    setRecordedAt(toDateInputValue(new Date()));
    setNotes('');
  }, [open, vehicles]);

  useEffect(() => {
    if (vehicleTyres.length > 0) {
      const first = vehicleTyres[0];
      setTyreId(String(first.id));
      setPressureInput(String(first.last_pressure_psi || first.target_pressure_psi || 33));
    } else {
      setTyreId('');
    }
  }, [vehicleTyres]);

  const selectedTyre = vehicleTyres.find((t) => String(t.id) === String(tyreId));
  const previewPsi =
    unit === 'bar' ? barToPsi(Number(pressureInput || 0)) : Number(pressureInput || 0);
  const targetPsi = Number(selectedTyre?.target_pressure_psi || 0);

  const switchUnit = (nextUnit) => {
    if (nextUnit === unit) return;
    const val = Number(pressureInput);
    if (Number.isFinite(val) && val > 0) {
      setPressureInput(nextUnit === 'bar' ? String(psiToBar(val)) : String(barToPsi(val)));
    }
    setUnit(nextUnit);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!tyreId) {
      toast.error('Select an active tyre');
      return;
    }
    setSaving(true);
    try {
      await api.recordPressure({
        tyre_id: Number(tyreId),
        pressure: Number(pressureInput),
        pressure_unit: unit,
        recorded_at: recordedAt,
        notes,
      });
      toast.success('Pressure reading saved');
      onSaved?.();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="Record tyre pressure"
      subtitle="Save a dated pressure reading by vehicle and tyre position"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="record-pressure-form" loading={saving}>
            Save reading
          </Button>
        </>
      }
    >
      <form id="record-pressure-form" onSubmit={submit} className="space-y-4">
        <Field label="Vehicle" required>
          <select
            className="input"
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
          >
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} {v.plate ? `(${v.plate})` : ''}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Tyre position" required>
          <select
            className="input"
            value={tyreId}
            onChange={(e) => setTyreId(e.target.value)}
          >
            {vehicleTyres.length === 0 ? (
              <option value="">No active tyres on this vehicle</option>
            ) : (
              vehicleTyres.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.position || 'Unassigned'} — {t.brand} {t.model || ''}
                </option>
              ))
            )}
          </select>
        </Field>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="label mb-0">
              Pressure <span className="text-rose-500">*</span>
            </label>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => switchUnit('psi')}
                className={
                  unit === 'psi'
                    ? 'rounded-md bg-navy-900 px-2.5 py-1 text-white shadow-sm'
                    : 'px-2.5 py-1 text-slate-600'
                }
              >
                PSI
              </button>
              <button
                type="button"
                onClick={() => switchUnit('bar')}
                className={
                  unit === 'bar'
                    ? 'rounded-md bg-navy-900 px-2.5 py-1 text-white shadow-sm'
                    : 'px-2.5 py-1 text-slate-600'
                }
              >
                Bar
              </button>
            </div>
          </div>
          <input
            type="number"
            step={unit === 'bar' ? '0.01' : '0.5'}
            min={0.1}
            max={unit === 'bar' ? 10.3 : 150}
            required
            className="input"
            value={pressureInput}
            onChange={(e) => setPressureInput(e.target.value)}
          />
          <div className="mt-2 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
            <span className="font-semibold text-slate-600">
              {previewPsi.toFixed(1)} psi · {psiToBar(previewPsi).toFixed(2)} bar
              {targetPsi > 0 ? ` (rec ${targetPsi.toFixed(1)} psi)` : ''}
            </span>
            <PressureBadge pressurePsi={previewPsi} targetPsi={targetPsi} />
          </div>
        </div>

        <Field label="Reading date" required>
          <input
            type="date"
            required
            className="input"
            value={recordedAt}
            onChange={(e) => setRecordedAt(e.target.value)}
          />
        </Field>

        <Field label="Notes">
          <input
            type="text"
            className="input"
            placeholder="Cold check before highway drive"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}

export default function PressureHistoryPage() {
  const [vehicleId, setVehicleId] = useState('');
  const [position, setPosition] = useState('');
  const [status, setStatus] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [chartUnit, setChartUnit] = useState('psi');
  const [modalOpen, setModalOpen] = useState(false);

  const { data: vehicles } = useFetch(api.vehicles, []);
  const { data: allTyres } = useFetch(() => api.tyres({ status: 'active' }), []);

  const fetchHistory = useCallback(
    () =>
      api.pressureHistory({
        vehicleId: vehicleId || undefined,
        position: position || undefined,
        status: status || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
      }),
    [vehicleId, position, status, fromDate, toDate],
  );
  const { data: readings, loading, error, reload } = useFetch(fetchHistory, [
    vehicleId,
    position,
    status,
    fromDate,
    toDate,
  ]);

  const clearFilters = () => {
    setVehicleId('');
    setPosition('');
    setStatus('');
    setFromDate('');
    setToDate('');
  };

  const hasFilters = Boolean(vehicleId || position || status || fromDate || toDate);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Gauge}
        title="Pressure History"
        subtitle="Track dated PSI & bar readings by tyre position with trend charts and filters"
      >
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={16} strokeWidth={2.5} /> Record pressure
        </Button>
      </PageHeader>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select
            className="input"
            value={vehicleId}
            onChange={(e) => setVehicleId(e.target.value)}
          >
            <option value="">All vehicles</option>
            {(vehicles || []).map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} {v.plate ? `(${v.plate})` : ''}
              </option>
            ))}
          </select>

          <select
            className="input"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
          >
            <option value="">All positions</option>
            {POSITIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            <option value="low">Low</option>
            <option value="normal">Normal</option>
            <option value="high">High</option>
          </select>

          <input
            type="date"
            className="input"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <input
            type="date"
            className="input"
            aria-label="To date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />

          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-bold">
              <button
                type="button"
                onClick={() => setChartUnit('psi')}
                className={
                  chartUnit === 'psi'
                    ? 'rounded-lg bg-navy-900 px-3 py-1.5 text-white shadow-sm'
                    : 'px-3 py-1.5 text-slate-600'
                }
              >
                PSI
              </button>
              <button
                type="button"
                onClick={() => setChartUnit('bar')}
                className={
                  chartUnit === 'bar'
                    ? 'rounded-lg bg-navy-900 px-3 py-1.5 text-white shadow-sm'
                    : 'px-3 py-1.5 text-slate-600'
                }
              >
                Bar
              </button>
            </div>
            {hasFilters && (
              <Button variant="ghost" size="icon" title="Clear filters" onClick={clearFilters}>
                <FilterX size={16} />
              </Button>
            )}
          </div>
        </div>
      </Card>

      {loading ? (
        <PageLoader label="Loading pressure history…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !readings || readings.length === 0 ? (
        <Card>
          <EmptyState
            icon={Gauge}
            title="No pressure readings match"
            message="Adjust your filters or record a new tyre pressure reading."
            action={
              <Button onClick={() => setModalOpen(true)}>
                <Plus size={16} /> Record pressure
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          {/* Trend Chart */}
          <Card>
            <CardHeader
              icon={TrendingUp}
              title={`Pressure Trend (${chartUnit.toUpperCase()})`}
              subtitle={`Showing ${readings.length} reading(s) across selected filters`}
            />
            <div className="p-5">
              <PressureChart readings={readings} unit={chartUnit} />
            </div>
          </Card>

          {/* Readings Table */}
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Vehicle</th>
                    <th className="px-5 py-3.5">Position</th>
                    <th className="px-5 py-3.5">Tyre</th>
                    <th className="px-5 py-3.5">Pressure</th>
                    <th className="px-5 py-3.5">Recommended</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {readings.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-600">
                        {formatDate(r.recorded_at)}
                      </td>
                      <td className="px-5 py-3.5 font-bold text-navy-900">
                        <Link to={`/vehicles/${r.vehicle_id}`} className="hover:text-electric-500">
                          {r.vehicle_name}
                        </Link>
                      </td>
                      <td className="px-5 py-3.5">
                        <PositionBadge position={r.position} />
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">
                        {r.brand} {r.model || ''}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 font-extrabold text-navy-900">
                        {Number(r.pressure_psi).toFixed(1)} psi{' '}
                        <span className="text-xs font-medium text-slate-400">
                          ({Number(r.pressure_bar).toFixed(2)} bar)
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-500">
                        {Number(r.target_pressure_psi).toFixed(1)} psi (
                        {psiToBar(r.target_pressure_psi).toFixed(2)} bar)
                      </td>
                      <td className="px-5 py-3.5">
                        <Badge
                          tone={
                            r.status === 'low'
                              ? 'rose'
                              : r.status === 'high'
                                ? 'orange'
                                : 'emerald'
                          }
                          dot
                        >
                          {r.status}
                        </Badge>
                      </td>
                      <td className="max-w-xs truncate px-5 py-3.5 text-xs text-slate-500">
                        {r.notes || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      <RecordPressureModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={reload}
        vehicles={vehicles || []}
        tyres={allTyres || []}
      />
    </div>
  );
}

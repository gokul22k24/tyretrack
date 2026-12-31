import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ruler, Plus, TrendingDown, FilterX } from 'lucide-react';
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
} from '../components/ui.jsx';
import { PositionBadge, TreadConditionBadge } from '../components/bits.jsx';
import { useFetch } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import { LEGAL_TREAD_MM, POSITIONS } from '../lib/constants.js';
import { formatDate, formatNumber, toDateInputValue } from '../lib/utils.js';

const POSITION_COLORS = {
  FL: '#1D7AFC',
  FR: '#06B6D4',
  RL: '#10B981',
  RR: '#8B5CF6',
  ML: '#F59E0B',
  MR: '#F97316',
  SPARE: '#64748B',
};

function WearChart({ readings }) {
  const [hovered, setHovered] = useState(null);

  const chartData = useMemo(() => {
    if (!readings || readings.length === 0) return null;
    const sorted = [...readings].sort((a, b) => {
      const da = String(a.recorded_at).localeCompare(String(b.recorded_at));
      return da !== 0 ? da : a.id - b.id;
    });
    const dates = Array.from(new Set(sorted.map((r) => String(r.recorded_at).slice(0, 10))));
    const positions = Array.from(new Set(sorted.map((r) => r.position || 'UNASSIGNED')));
    const values = sorted.map((r) => Number(r.tread_mm));
    const maxVal = Math.max(9, Math.ceil(Math.max(...values) + 1));
    return { sorted, dates, positions, minVal: 0, maxVal };
  }, [readings]);

  if (!chartData) return null;

  const width = 760;
  const height = 260;
  const padL = 48;
  const padR = 24;
  const padT = 20;
  const padB = 36;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const { sorted, dates, positions, minVal, maxVal } = chartData;
  const xForDate = (dateStr) => {
    if (dates.length <= 1) return padL + innerW / 2;
    const idx = dates.indexOf(dateStr);
    return padL + (idx / (dates.length - 1)) * innerW;
  };
  const yForVal = (v) => padT + innerH - ((v - minVal) / (maxVal - minVal)) * innerH;
  const yLegal = yForVal(LEGAL_TREAD_MM);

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
          <span className="inline-flex items-center gap-1.5 font-semibold text-rose-600">
            <span className="h-0.5 w-4 border-t-2 border-dashed border-rose-500" />
            Legal Limit ({LEGAL_TREAD_MM} mm)
          </span>
        </div>

        {hovered && (
          <div className="rounded-xl bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white">
            {formatDate(hovered.recorded_at)} · {hovered.position} · {Number(hovered.tread_mm).toFixed(1)} mm ·{' '}
            {formatNumber(hovered.odometer_km)} km
          </div>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-64 w-full min-w-[520px] select-none"
          role="img"
          aria-label="Tread depth wear history chart"
        >
          {[0, 2, 4, 6, 8, 10].map((val) => {
            if (val > maxVal) return null;
            const y = yForVal(val);
            return (
              <g key={val}>
                <line x1={padL} y1={y} x2={width - padR} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                <text x={padL - 8} y={y + 4} textAnchor="end" className="fill-slate-400 text-[10px] font-semibold">
                  {val} mm
                </text>
              </g>
            );
          })}

          <line
            x1={padL}
            y1={yLegal}
            x2={width - padR}
            y2={yLegal}
            stroke="#F43F5E"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />

          {positions.map((pos) => {
            const color = POSITION_COLORS[pos] || '#0A192F';
            const pts = sorted.filter((r) => (r.position || 'UNASSIGNED') === pos);
            const pathD = pts
              .map((r, idx) => {
                const x = xForDate(String(r.recorded_at).slice(0, 10));
                const y = yForVal(Number(r.tread_mm));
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
                  const y = yForVal(Number(r.tread_mm));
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

function RecordTreadModal({ open, onClose, onSaved, vehicles = [], tyres = [] }) {
  const [vehicleId, setVehicleId] = useState('');
  const [tyreId, setTyreId] = useState('');
  const [treadMm, setTreadMm] = useState('6.0');
  const [odometerKm, setOdometerKm] = useState('0');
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
    const firstVeh = vehicles[0];
    setVehicleId(String(firstVeh?.id || ''));
    setOdometerKm(String(firstVeh?.odometer_km || 0));
    setRecordedAt(toDateInputValue(new Date()));
    setNotes('');
  }, [open, vehicles]);

  useEffect(() => {
    if (vehicleTyres.length > 0) {
      const first = vehicleTyres[0];
      setTyreId(String(first.id));
      setTreadMm(String(first.current_tread_mm ?? 6.0));
    } else {
      setTyreId('');
    }
    const veh = vehicles.find((v) => String(v.id) === String(vehicleId));
    if (veh) setOdometerKm(String(veh.odometer_km || 0));
  }, [vehicleTyres, vehicleId, vehicles]);

  const submit = async (e) => {
    e.preventDefault();
    if (!tyreId) {
      toast.error('Select an active tyre');
      return;
    }
    setSaving(true);
    try {
      await api.recordTread({
        tyre_id: Number(tyreId),
        tread_mm: Number(treadMm),
        odometer_km: Number(odometerKm) || 0,
        recorded_at: recordedAt,
        notes,
      });
      toast.success('Tread depth measurement saved');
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
      title="Record tread depth (mm)"
      subtitle="Log a manual tread gauge measurement and track tyre wear"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="record-tread-form" loading={saving}>
            Save measurement
          </Button>
        </>
      }
    >
      <form id="record-tread-form" onSubmit={submit} className="space-y-4">
        <Field label="Vehicle" required>
          <select className="input" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
            {vehicles.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} {v.plate ? `(${v.plate})` : ''}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Tyre position" required>
          <select className="input" value={tyreId} onChange={(e) => setTyreId(e.target.value)}>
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

        <Field label="Manual tread depth (mm)" required>
          <input
            type="number"
            step="0.1"
            min={0}
            max={20}
            required
            className="input"
            value={treadMm}
            onChange={(e) => setTreadMm(e.target.value)}
          />
          <div className="mt-2 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
            <span className="font-semibold text-slate-600">
              {Number(treadMm || 0).toFixed(1)} mm (Legal minimum: {LEGAL_TREAD_MM} mm)
            </span>
            <TreadConditionBadge mm={Number(treadMm || 0)} />
          </div>
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Vehicle mileage (km)">
            <input
              type="number"
              min={0}
              className="input"
              value={odometerKm}
              onChange={(e) => setOdometerKm(e.target.value)}
            />
          </Field>
          <Field label="Measurement date" required>
            <input
              type="date"
              required
              className="input"
              value={recordedAt}
              onChange={(e) => setRecordedAt(e.target.value)}
            />
          </Field>
        </div>

        <Field label="Notes">
          <input
            type="text"
            className="input"
            placeholder="Inner / center / outer groove check"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}

export default function TreadWearPage() {
  const [vehicleId, setVehicleId] = useState('');
  const [position, setPosition] = useState('');
  const [condition, setCondition] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const { data: vehicles } = useFetch(api.vehicles, []);
  const { data: allTyres } = useFetch(() => api.tyres({ status: 'active' }), []);

  const fetchHistory = useCallback(
    () =>
      api.treadHistory({
        vehicleId: vehicleId || undefined,
        position: position || undefined,
        condition: condition || undefined,
        from: fromDate || undefined,
        to: toDate || undefined,
      }),
    [vehicleId, position, condition, fromDate, toDate],
  );
  const { data: readings, loading, error, reload } = useFetch(fetchHistory, [
    vehicleId,
    position,
    condition,
    fromDate,
    toDate,
  ]);

  const clearFilters = () => {
    setVehicleId('');
    setPosition('');
    setCondition('');
    setFromDate('');
    setToDate('');
  };

  const hasFilters = Boolean(vehicleId || position || condition || fromDate || toDate);

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Ruler}
        title="Tread & Wear History"
        subtitle="Record manual tread depth measurements in millimeters and monitor tyre condition over time"
      >
        <Button onClick={() => setModalOpen(true)}>
          <Plus size={16} strokeWidth={2.5} /> Measure tread
        </Button>
      </PageHeader>

      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <select className="input" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
            <option value="">All vehicles</option>
            {(vehicles || []).map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} {v.plate ? `(${v.plate})` : ''}
              </option>
            ))}
          </select>

          <select className="input" value={position} onChange={(e) => setPosition(e.target.value)}>
            <option value="">All positions</option>
            {POSITIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>

          <select className="input" value={condition} onChange={(e) => setCondition(e.target.value)}>
            <option value="">All conditions</option>
            <option value="good">Good (≥ 5.0 mm)</option>
            <option value="monitor">Monitor (3.0–4.9 mm)</option>
            <option value="replace_soon">Replace Soon (1.7–2.9 mm)</option>
            <option value="critical">Legal Limit (≤ 1.6 mm)</option>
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

          <div className="flex items-center justify-end">
            {hasFilters && (
              <Button variant="secondary" size="sm" onClick={clearFilters}>
                <FilterX size={15} /> Clear
              </Button>
            )}
          </div>
        </div>
      </Card>

      {loading ? (
        <PageLoader label="Loading tread wear history…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !readings || readings.length === 0 ? (
        <Card>
          <EmptyState
            icon={Ruler}
            title="No tread measurements found"
            message="Adjust your filters or record a manual tread depth measurement in millimeters."
            action={
              <Button onClick={() => setModalOpen(true)}>
                <Plus size={16} /> Measure tread
              </Button>
            }
          />
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader
              icon={TrendingDown}
              title="Tread Wear Trend (mm)"
              subtitle={`Showing ${readings.length} measurement(s) against the ${LEGAL_TREAD_MM} mm legal limit`}
            />
            <div className="p-5">
              <WearChart readings={readings} />
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Date</th>
                    <th className="px-5 py-3.5">Vehicle</th>
                    <th className="px-5 py-3.5">Position</th>
                    <th className="px-5 py-3.5">Tyre</th>
                    <th className="px-5 py-3.5">Tread Depth</th>
                    <th className="px-5 py-3.5">Condition</th>
                    <th className="px-5 py-3.5 text-right">Mileage</th>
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
                        {Number(r.tread_mm).toFixed(1)} mm
                      </td>
                      <td className="px-5 py-3.5">
                        <TreadConditionBadge mm={r.tread_mm} />
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium text-slate-600">
                        {formatNumber(r.odometer_km)} km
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

      <RecordTreadModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={reload}
        vehicles={vehicles || []}
        tyres={allTyres || []}
      />
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Disc3,
  Plus,
  Search,
  Pencil,
  Trash2,
  Gauge,
  Archive,
} from 'lucide-react';
import {
  PageHeader,
  PageLoader,
  ErrorState,
  Card,
  Button,
  EmptyState,
  Modal,
  Field,
  ConfirmDialog,
} from '../components/ui.jsx';
import {
  TyreBrand,
  PositionBadge,
  TreadCell,
  PressureCell,
  PressureBadge,
  StatusBadge,
  HealthBadge,
} from '../components/bits.jsx';
import { TyreFormModal, RegisterFourTyresModal } from '../components/forms.jsx';
import { useFetch, useDebounced } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import { POSITIONS, TYRE_STATUS } from '../lib/constants.js';
import { barToPsi, formatDate, formatNumber, psiToBar, toDateInputValue } from '../lib/utils.js';

function QuickReadingModal({ tyre, onClose, onSaved }) {
  const [tread, setTread] = useState('');
  const [unit, setUnit] = useState('psi');
  const [pressureInput, setPressureInput] = useState('');
  const [recordedAt, setRecordedAt] = useState(toDateInputValue(new Date()));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (tyre) {
      setTread(tyre.current_tread_mm ?? '');
      setUnit('psi');
      setPressureInput(tyre.last_pressure_psi ?? '');
      setRecordedAt(toDateInputValue(new Date()));
      setNotes('');
    }
  }, [tyre]);

  const switchUnit = (nextUnit) => {
    if (nextUnit === unit) return;
    const val = Number(pressureInput);
    if (Number.isFinite(val) && val > 0) {
      setPressureInput(nextUnit === 'bar' ? String(psiToBar(val)) : String(barToPsi(val)));
    }
    setUnit(nextUnit);
  };

  const previewPsi =
    unit === 'bar' ? barToPsi(Number(pressureInput || 0)) : Number(pressureInput || 0);
  const previewBar =
    unit === 'bar' ? Number(pressureInput || 0) : psiToBar(Number(pressureInput || 0));
  const targetPsi = Number(tyre?.target_pressure_psi || 0);
  const targetBar = psiToBar(targetPsi);

  const submit = async (e) => {
    e.preventDefault();
    if (!tyre) return;
    setSaving(true);
    try {
      await api.saveReading(tyre.id, {
        current_tread_mm: Number(tread),
        pressure: Number(pressureInput),
        pressure_unit: unit,
        recorded_at: recordedAt,
        notes,
      });
      toast.success('Reading updated');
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
      open={Boolean(tyre)}
      onClose={onClose}
      size="sm"
      title="Record tread & pressure"
      subtitle={tyre ? `${tyre.brand} ${tyre.model || ''} · ${tyre.vehicle_name}` : ''}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="quick-reading-form" loading={saving}>
            Save reading
          </Button>
        </>
      }
    >
      <form id="quick-reading-form" onSubmit={submit} className="space-y-4">
        <Field label="Current tread depth (mm)" required>
          <input
            type="number"
            step="0.1"
            min={0}
            max={20}
            required
            className="input"
            value={tread}
            onChange={(e) => setTread(e.target.value)}
          />
        </Field>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="label mb-0">
              Cold tyre pressure <span className="text-rose-500">*</span>
            </label>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs font-bold">
              <button
                type="button"
                onClick={() => switchUnit('psi')}
                className={
                  unit === 'psi'
                    ? 'rounded-md bg-navy-900 px-2.5 py-1 text-white shadow-sm'
                    : 'px-2.5 py-1 text-slate-600 hover:text-navy-900'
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
                    : 'px-2.5 py-1 text-slate-600 hover:text-navy-900'
                }
              >
                Bar
              </button>
            </div>
          </div>

          <input
            type="number"
            step={unit === 'bar' ? '0.01' : '0.5'}
            min={0}
            max={unit === 'bar' ? 10.3 : 150}
            required
            className="input"
            value={pressureInput}
            onChange={(e) => setPressureInput(e.target.value)}
          />

          <div className="mt-2.5 flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
            <div className="text-slate-600">
              <p className="font-semibold">
                {previewPsi.toFixed(1)} psi · {previewBar.toFixed(2)} bar
              </p>
              {targetPsi > 0 && (
                <p className="text-[11px] text-slate-400">
                  Recommended: {targetPsi.toFixed(1)} psi ({targetBar.toFixed(2)} bar)
                </p>
              )}
            </div>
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
        <Field label="Notes" hint="Optional (e.g. cold morning check)">
          <input
            type="text"
            className="input"
            placeholder="Cold check before trip"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </Field>
      </form>
    </Modal>
  );
}

export default function TyresPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [vehicleId, setVehicleId] = useState(searchParams.get('vehicle') || '');
  const [status, setStatus] = useState(searchParams.get('status') || '');
  const [position, setPosition] = useState('');
  const [search, setSearch] = useState('');
  const debouncedQ = useDebounced(search, 250);

  const [formModal, setFormModal] = useState({ open: false, initial: null });
  const [fourModalOpen, setFourModalOpen] = useState(false);
  const [readingTyre, setReadingTyre] = useState(null);
  const [retireTarget, setRetireTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [busy, setBusy] = useState(false);
  const toast = useToast();

  const { data: vehicles } = useFetch(api.vehicles, []);
  const fetchTyres = useCallback(
    () =>
      api.tyres({
        vehicleId: vehicleId || undefined,
        status: status || undefined,
        position: position || undefined,
        q: debouncedQ || undefined,
      }),
    [vehicleId, status, position, debouncedQ],
  );
  const { data: tyres, loading, error, reload } = useFetch(fetchTyres, [
    vehicleId,
    status,
    position,
    debouncedQ,
  ]);

  const updateVehicleFilter = (val) => {
    setVehicleId(val);
    const next = new URLSearchParams(searchParams);
    if (val) next.set('vehicle', val);
    else next.delete('vehicle');
    setSearchParams(next, { replace: true });
  };

  const handleRetire = async () => {
    if (!retireTarget) return;
    setBusy(true);
    try {
      await api.retireTyre(retireTarget.id, 'Retired from tyre inventory');
      toast.success('Tyre retired');
      setRetireTarget(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusy(true);
    try {
      await api.deleteTyre(deleteTarget.id);
      toast.success('Tyre deleted');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Disc3}
        title="Tyres"
        subtitle="Track tread depth, inflation pressure, and lifespan across your fleet"
      >
        <Button variant="secondary" onClick={() => setFourModalOpen(true)}>
          <Disc3 size={16} /> Register 4 tyres
        </Button>
        <Button onClick={() => setFormModal({ open: true, initial: null })}>
          <Plus size={16} strokeWidth={2.5} /> Add tyre
        </Button>
      </PageHeader>

      {/* Filters */}
      <Card className="p-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              className="input pl-10"
              placeholder="Search brand, model, size, S/N…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className="input"
            value={vehicleId}
            onChange={(e) => updateVehicleFilter(e.target.value)}
          >
            <option value="">All vehicles</option>
            {(vehicles || []).map((v) => (
              <option key={v.id} value={v.id}>
                {v.name} {v.plate ? `(${v.plate})` : ''}
              </option>
            ))}
          </select>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {TYRE_STATUS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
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
        </div>
      </Card>

      {loading ? (
        <PageLoader label="Loading tyres…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !tyres || tyres.length === 0 ? (
        <Card>
          <EmptyState
            icon={Disc3}
            title="No tyres found"
            message="Adjust your filters or add a new tyre to start tracking."
            action={
              <Button onClick={() => setFormModal({ open: true, initial: null })}>
                <Plus size={16} /> Add tyre
              </Button>
            }
          />
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Tyre</th>
                  <th className="px-5 py-3.5">Vehicle</th>
                  <th className="px-5 py-3.5">Pos</th>
                  <th className="px-5 py-3.5">Serial / Installed</th>
                  <th className="px-5 py-3.5">Tread</th>
                  <th className="px-5 py-3.5">Pressure</th>
                  <th className="px-5 py-3.5">Est. Life Left</th>
                  <th className="px-5 py-3.5">Health</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tyres.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <TyreBrand brand={t.brand} model={t.model} size={t.size_spec} />
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/vehicles/${t.vehicle_id}`}
                        className="font-bold text-slate-800 hover:text-amber-600"
                      >
                        {t.vehicle_name}
                      </Link>
                      {t.plate && <p className="font-mono text-[11px] text-slate-400">{t.plate}</p>}
                    </td>
                    <td className="px-5 py-3.5">
                      <PositionBadge position={t.position} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <p className="font-mono text-xs font-bold text-navy-900">
                        {t.serial_number || '—'}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {t.installed_at ? formatDate(t.installed_at) : 'No date'}
                      </p>
                    </td>
                    <td className="px-5 py-3.5">
                      <TreadCell mm={t.current_tread_mm} />
                    </td>
                    <td className="px-5 py-3.5">
                      <PressureCell
                        pressurePsi={t.last_pressure_psi}
                        targetPsi={t.target_pressure_psi}
                      />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-600">
                      {t.estimated_remaining_km !== null && t.estimated_remaining_km !== undefined
                        ? `${formatNumber(t.estimated_remaining_km)} km`
                        : '—'}
                    </td>
                    <td className="px-5 py-3.5">
                      <HealthBadge score={t.healthScore} />
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        {t.status === 'active' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Quick tread & pressure check"
                            onClick={() => setReadingTyre(t)}
                          >
                            <Gauge size={15} />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Edit tyre"
                          onClick={() => setFormModal({ open: true, initial: t })}
                        >
                          <Pencil size={15} />
                        </Button>
                        {t.status === 'active' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Retire tyre"
                            className="text-amber-600 hover:bg-amber-50"
                            onClick={() => setRetireTarget(t)}
                          >
                            <Archive size={15} />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete tyre"
                          className="text-rose-600 hover:bg-rose-50"
                          onClick={() => setDeleteTarget(t)}
                        >
                          <Trash2 size={15} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <TyreFormModal
        open={formModal.open}
        onClose={() => setFormModal({ open: false, initial: null })}
        onSaved={reload}
        initial={formModal.initial}
        vehicles={vehicles || []}
      />
      <RegisterFourTyresModal
        open={fourModalOpen}
        onClose={() => setFourModalOpen(false)}
        onSaved={reload}
        vehicles={vehicles || []}
        fixedVehicleId={vehicleId ? Number(vehicleId) : null}
      />
      <QuickReadingModal
        tyre={readingTyre}
        onClose={() => setReadingTyre(null)}
        onSaved={reload}
      />
      <ConfirmDialog
        open={Boolean(retireTarget)}
        onClose={() => setRetireTarget(null)}
        onConfirm={handleRetire}
        loading={busy}
        tone="amber"
        confirmText="Retire"
        title="Retire this tyre?"
        message="Retired tyres remain in your history for cost and lifespan records."
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={busy}
        title="Delete tyre permanently?"
        message="This will remove the tyre record from the database."
      />
    </div>
  );
}

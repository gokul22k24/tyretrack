import { useEffect, useState } from 'react';
import { Modal, Button, Field } from './ui.jsx';
import { api } from '../lib/api.js';
import { useToast } from './Toast.jsx';
import {
  VEHICLE_TYPES,
  FUEL_TYPES,
  POSITIONS,
  TYRE_CATEGORIES,
  TYRE_STATUS,
  SERVICE_TYPES,
} from '../lib/constants.js';
import { cx, toDateInputValue } from '../lib/utils.js';

/* ================================ VEHICLE ================================= */

const VEHICLE_DEFAULTS = {
  name: '',
  make: '',
  model: '',
  year: new Date().getFullYear(),
  plate: '',
  vehicle_type: 'sedan',
  fuel_type: 'petrol',
  odometer_km: 0,
  recommended_front_psi: 33,
  recommended_rear_psi: 32,
  rotation_interval_km: 10000,
  is_primary: false,
};

export function VehicleFormModal({ open, onClose, onSaved, initial }) {
  const isEdit = Boolean(initial?.id);
  const [form, setForm] = useState(VEHICLE_DEFAULTS);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (open) {
      setErrors({});
      setForm(initial ? { ...VEHICLE_DEFAULTS, ...initial } : VEHICLE_DEFAULTS);
    }
  }, [open, initial]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    const e = {};
    if (!form.plate?.trim()) e.plate = 'Registration number is required';
    if (!form.make?.trim()) e.make = 'Brand is required';
    if (!form.model?.trim()) e.model = 'Model is required';
    const year = Number(form.year);
    if (!year || year < 1950 || year > 2100) e.year = 'Enter a year between 1950 and 2100';
    if (form.odometer_km === '' || form.odometer_km === null || Number(form.odometer_km) < 0) {
      e.odometer_km = 'Enter a valid mileage (0 or greater)';
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    const make = form.make.trim();
    const model = form.model.trim();
    const payload = {
      name: form.name?.trim() || `${make} ${model}`,
      make,
      model,
      year: Number(form.year),
      plate: form.plate?.trim() ? form.plate.trim().toUpperCase() : null,
      vehicle_type: form.vehicle_type,
      fuel_type: form.fuel_type,
      odometer_km: Number(form.odometer_km) || 0,
      recommended_front_psi: Number(form.recommended_front_psi) || 33,
      recommended_rear_psi: Number(form.recommended_rear_psi) || 32,
      rotation_interval_km: Number(form.rotation_interval_km) || 10000,
      is_primary: Boolean(form.is_primary),
    };
    try {
      if (isEdit) await api.updateVehicle(initial.id, payload);
      else await api.createVehicle(payload);
      toast.success(isEdit ? 'Vehicle updated' : 'Vehicle added to fleet');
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
      size="lg"
      title={isEdit ? 'Edit vehicle' : 'Add a vehicle'}
      subtitle={isEdit ? `Update ${initial.name}` : 'Register a new vehicle in your fleet'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="vehicle-form" loading={saving}>
            {isEdit ? 'Save changes' : 'Add vehicle'}
          </Button>
        </>
      }
    >
      <form id="vehicle-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Registration number" required error={errors.plate}>
          <input
            className={cx('input uppercase', errors.plate && 'input-error')}
            placeholder="TN01AB1234"
            value={form.plate || ''}
            onChange={(e) => set('plate', e.target.value)}
          />
        </Field>
        <Field label="Display nickname" hint="Defaults to Brand + Model if blank">
          <input
            className="input"
            placeholder="e.g. City ZX"
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
          />
        </Field>
        <Field label="Brand" required error={errors.make}>
          <input
            className={cx('input', errors.make && 'input-error')}
            placeholder="Honda"
            value={form.make}
            onChange={(e) => set('make', e.target.value)}
          />
        </Field>
        <Field label="Model" required error={errors.model}>
          <input
            className={cx('input', errors.model && 'input-error')}
            placeholder="City"
            value={form.model}
            onChange={(e) => set('model', e.target.value)}
          />
        </Field>
        <Field label="Year" required error={errors.year}>
          <input
            type="number"
            className={cx('input', errors.year && 'input-error')}
            value={form.year}
            min={1950}
            max={2100}
            onChange={(e) => set('year', e.target.value)}
          />
        </Field>
        <Field label="Mileage (km)" required error={errors.odometer_km}>
          <input
            type="number"
            min={0}
            className={cx('input', errors.odometer_km && 'input-error')}
            value={form.odometer_km}
            onChange={(e) => set('odometer_km', e.target.value)}
          />
        </Field>
        <Field label="Vehicle type">
          <select className="input" value={form.vehicle_type} onChange={(e) => set('vehicle_type', e.target.value)}>
            {VEHICLE_TYPES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Fuel type">
          <select className="input" value={form.fuel_type} onChange={(e) => set('fuel_type', e.target.value)}>
            {FUEL_TYPES.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Recommended front pressure (psi)">
          <input
            type="number"
            step="0.5"
            min={10}
            max={120}
            className="input"
            value={form.recommended_front_psi}
            onChange={(e) => set('recommended_front_psi', e.target.value)}
          />
        </Field>
        <Field label="Recommended rear pressure (psi)">
          <input
            type="number"
            step="0.5"
            min={10}
            max={120}
            className="input"
            value={form.recommended_rear_psi}
            onChange={(e) => set('recommended_rear_psi', e.target.value)}
          />
        </Field>
        <Field label="Rotation interval (km)">
          <input
            type="number"
            step={500}
            min={1000}
            className="input"
            value={form.rotation_interval_km}
            onChange={(e) => set('rotation_interval_km', e.target.value)}
          />
        </Field>
        <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/60 px-4 py-2.5">
          <input
            type="checkbox"
            className="h-5 w-5 rounded border-slate-300 text-amber-500 focus:ring-amber-500/40"
            checked={Boolean(form.is_primary)}
            onChange={(e) => set('is_primary', e.target.checked)}
          />
          <span className="text-sm font-semibold text-slate-700">Primary vehicle</span>
        </label>
      </form>
    </Modal>
  );
}

/* ================================= TYRE =================================== */

const TYRE_DEFAULTS = {
  vehicle_id: '',
  position: 'FL',
  status: 'active',
  brand: '',
  model: '',
  size_spec: '',
  serial_number: '',
  category: 'all_season',
  expected_lifespan_km: 50000,
  dot_code: '',
  manufactured_at: '',
  installed_at: toDateInputValue(new Date()),
  installed_odometer_km: 0,
  current_km: 0,
  initial_tread_mm: 8,
  current_tread_mm: 8,
  wear_rate_mm_per_1000km: 0.12,
  last_pressure_psi: 33,
  target_pressure_psi: 33,
  last_checked_at: toDateInputValue(new Date()),
  last_rotated_km: 0,
  purchase_cost: 0,
};

function estimateRemaining(tread, rate) {
  const t = Number(tread);
  const r = Number(rate);
  if (!Number.isFinite(t) || !(r > 0)) return null;
  return Math.max(0, Math.round(((t - 1.6) / r) * 1000));
}

export function TyreFormModal({ open, onClose, onSaved, initial, vehicles = [], fixedVehicleId = null }) {
  const isEdit = Boolean(initial?.id);
  const [form, setForm] = useState(TYRE_DEFAULTS);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (initial) {
      setForm({ ...TYRE_DEFAULTS, ...initial });
    } else {
      setForm({ ...TYRE_DEFAULTS, vehicle_id: fixedVehicleId || vehicles[0]?.id || '' });
    }
  }, [open, initial, fixedVehicleId, vehicles]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));
  const estimated = estimateRemaining(form.current_tread_mm, form.wear_rate_mm_per_1000km);

  const validate = () => {
    const e = {};
    if (!form.vehicle_id) e.vehicle_id = 'Select a vehicle';
    if (!form.brand?.trim()) e.brand = 'Brand is required';
    const tread = Number(form.current_tread_mm);
    if (!Number.isFinite(tread) || tread < 0 || tread > 20) e.current_tread_mm = '0–20 mm';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);

    const numOrNull = (v) => (v === '' || v === null || v === undefined ? null : Number(v));
    const dateOrNull = (v) => (v ? v : null);

    const payload = {
      vehicle_id: Number(form.vehicle_id),
      position: form.position || null,
      status: form.status || 'active',
      brand: form.brand.trim(),
      model: form.model?.trim() || '',
      size_spec: form.size_spec?.trim() || '',
      serial_number: form.serial_number?.trim() || null,
      category: form.category,
      expected_lifespan_km: numOrNull(form.expected_lifespan_km),
      dot_code: form.dot_code?.trim() || null,
      manufactured_at: dateOrNull(form.manufactured_at),
      installed_at: dateOrNull(form.installed_at),
      installed_odometer_km: Number(form.installed_odometer_km) || 0,
      current_km: Number(form.current_km) || 0,
      initial_tread_mm: Number(form.initial_tread_mm) || 8,
      current_tread_mm: Number(form.current_tread_mm),
      wear_rate_mm_per_1000km: Number(form.wear_rate_mm_per_1000km) || 0,
      last_pressure_psi: Number(form.last_pressure_psi) || 0,
      target_pressure_psi: Number(form.target_pressure_psi) || 33,
      last_checked_at: dateOrNull(form.last_checked_at),
      last_rotated_km: Number(form.last_rotated_km) || 0,
      purchase_cost: Number(form.purchase_cost) || 0,
    };

    try {
      if (isEdit) await api.updateTyre(initial.id, payload);
      else await api.createTyre(payload);
      toast.success(isEdit ? 'Tyre updated' : 'Tyre added to inventory');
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
      size="xl"
      title={isEdit ? 'Edit tyre' : 'Add tyre'}
      subtitle={isEdit ? `${initial.brand} ${initial.model || ''}` : 'Record a tyre and its fitment details'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="tyre-form" loading={saving}>
            {isEdit ? 'Save changes' : 'Add tyre'}
          </Button>
        </>
      }
    >
      <form id="tyre-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {!fixedVehicleId && (
          <Field label="Vehicle" required error={errors.vehicle_id} className="sm:col-span-2 lg:col-span-1">
            <select
              className={cx('input', errors.vehicle_id && 'input-error')}
              value={form.vehicle_id}
              onChange={(e) => set('vehicle_id', e.target.value)}
            >
              <option value="">Select vehicle…</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} · {v.plate || 'No plate'}
                </option>
              ))}
            </select>
          </Field>
        )}
        {fixedVehicleId && (
          <Field label="Vehicle" className="sm:col-span-2 lg:col-span-1">
            <input className="input bg-slate-50" value={vehicles.find((v) => v.id === fixedVehicleId)?.name || `Vehicle #${fixedVehicleId}`} disabled readOnly />
          </Field>
        )}

        <Field label="Brand" required error={errors.brand}>
          <input className={cx('input', errors.brand && 'input-error')} placeholder="Michelin" value={form.brand} onChange={(e) => set('brand', e.target.value)} />
        </Field>
        <Field label="Model">
          <input className="input" placeholder="Primacy 4" value={form.model} onChange={(e) => set('model', e.target.value)} />
        </Field>
        <Field label="Size spec">
          <input className="input" placeholder="195/65 R15" value={form.size_spec} onChange={(e) => set('size_spec', e.target.value)} />
        </Field>
        <Field label="Position">
          <select className="input" value={form.position || ''} onChange={(e) => set('position', e.target.value)}>
            <option value="">Unassigned</option>
            {POSITIONS.map((p) => (
              <option key={p.value} value={p.value}>
                {p.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Category">
          <select className="input" value={form.category} onChange={(e) => set('category', e.target.value)}>
            {TYRE_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </Field>
        {isEdit && (
          <Field label="Status">
            <select className="input" value={form.status} onChange={(e) => set('status', e.target.value)}>
              {TYRE_STATUS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field label="Serial number">
          <input className="input uppercase" placeholder="Optional unique S/N" value={form.serial_number || ''} onChange={(e) => set('serial_number', e.target.value)} />
        </Field>
        <Field label="DOT code">
          <input className="input uppercase" placeholder="0522" maxLength={20} value={form.dot_code || ''} onChange={(e) => set('dot_code', e.target.value)} />
        </Field>
        <Field label="Manufactured date">
          <input type="date" className="input" value={form.manufactured_at || ''} onChange={(e) => set('manufactured_at', e.target.value)} />
        </Field>
        <Field label="Installed date">
          <input type="date" className="input" value={form.installed_at || ''} onChange={(e) => set('installed_at', e.target.value)} />
        </Field>
        <Field label="Initial tread (mm)">
          <input type="number" step="0.1" min={1.6} max={20} className="input" value={form.initial_tread_mm} onChange={(e) => set('initial_tread_mm', e.target.value)} />
        </Field>
        <Field label="Current tread (mm)" required error={errors.current_tread_mm}>
          <input type="number" step="0.1" min={0} max={20} className={cx('input', errors.current_tread_mm && 'input-error')} value={form.current_tread_mm} onChange={(e) => set('current_tread_mm', e.target.value)} />
        </Field>
        <Field label="Wear rate (mm / 1,000 km)">
          <input type="number" step="0.001" min={0} className="input" value={form.wear_rate_mm_per_1000km} onChange={(e) => set('wear_rate_mm_per_1000km', e.target.value)} />
        </Field>
        <Field label="Estimated life left" hint="Auto-calculated from tread & wear rate">
          <input className="input bg-slate-50 font-bold text-slate-700" readOnly value={estimated === null ? '—' : `${estimated.toLocaleString('en-IN')} km`} />
        </Field>
        <Field label="Last pressure (psi)">
          <input type="number" step="0.5" min={0} max={150} className="input" value={form.last_pressure_psi} onChange={(e) => set('last_pressure_psi', e.target.value)} />
        </Field>
        <Field label="Target pressure (psi)">
          <input type="number" step="0.5" min={10} max={120} className="input" value={form.target_pressure_psi} onChange={(e) => set('target_pressure_psi', e.target.value)} />
        </Field>
        <Field label="Current distance (km)">
          <input type="number" min={0} className="input" value={form.current_km} onChange={(e) => set('current_km', e.target.value)} />
        </Field>
        <Field label="Installed at odo (km)">
          <input type="number" min={0} className="input" value={form.installed_odometer_km} onChange={(e) => set('installed_odometer_km', e.target.value)} />
        </Field>
        <Field label="Last rotation odo (km)">
          <input type="number" min={0} className="input" value={form.last_rotated_km} onChange={(e) => set('last_rotated_km', e.target.value)} />
        </Field>
        <Field label="Last checked date">
          <input type="date" className="input" value={form.last_checked_at || ''} onChange={(e) => set('last_checked_at', e.target.value)} />
        </Field>
        <Field label="Purchase cost (₹)">
          <input type="number" min={0} step="0.01" className="input" value={form.purchase_cost} onChange={(e) => set('purchase_cost', e.target.value)} />
        </Field>
        <Field label="Expected lifespan (km)">
          <input type="number" min={1000} step={1000} className="input" value={form.expected_lifespan_km || ''} onChange={(e) => set('expected_lifespan_km', e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

/* =========================== REGISTER 4 TYRES ============================= */

const FOUR_WHEEL_POSITIONS = [
  { position: 'FL', label: 'Front Left (FL)' },
  { position: 'FR', label: 'Front Right (FR)' },
  { position: 'RL', label: 'Rear Left (RL)' },
  { position: 'RR', label: 'Rear Right (RR)' },
];

export function RegisterFourTyresModal({ open, onClose, onSaved, vehicles = [], fixedVehicleId = null }) {
  const [vehicleId, setVehicleId] = useState('');
  const [rows, setRows] = useState([]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    const today = toDateInputValue(new Date());
    setVehicleId(fixedVehicleId ? String(fixedVehicleId) : String(vehicles[0]?.id || ''));
    setErrors({});
    setRows(
      FOUR_WHEEL_POSITIONS.map((p) => ({
        position: p.position,
        label: p.label,
        brand: '',
        size_spec: '',
        serial_number: '',
        installed_at: today,
      })),
    );
  }, [open, fixedVehicleId, vehicles]);

  const updateRow = (idx, key, value) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [key]: value } : r)));
  };

  const applyFirstToAll = () => {
    if (!rows.length) return;
    const first = rows[0];
    setRows((prev) =>
      prev.map((r, idx) =>
        idx === 0
          ? r
          : {
              ...r,
              brand: first.brand || r.brand,
              size_spec: first.size_spec || r.size_spec,
              installed_at: first.installed_at || r.installed_at,
            },
      ),
    );
  };

  const validate = () => {
    const e = {};
    if (!vehicleId) e.vehicleId = 'Select a vehicle';
    const seenSerials = new Set();
    rows.forEach((r, idx) => {
      if (!r.brand.trim()) e[`brand_${idx}`] = 'Brand is required';
      if (!r.size_spec.trim()) e[`size_${idx}`] = 'Size is required';
      const sn = r.serial_number.trim().toUpperCase();
      if (!sn) e[`serial_${idx}`] = 'Serial number is required';
      else if (seenSerials.has(sn)) e[`serial_${idx}`] = 'Duplicate serial number';
      else seenSerials.add(sn);
      if (!r.installed_at) e[`date_${idx}`] = 'Date is required';
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      await api.registerTyreSet({
        vehicle_id: Number(vehicleId),
        tyres: rows.map((r) => ({
          position: r.position,
          brand: r.brand.trim(),
          size_spec: r.size_spec.trim(),
          serial_number: r.serial_number.trim().toUpperCase(),
          installed_at: r.installed_at,
        })),
      });
      toast.success('All 4 tyres registered (FL, FR, RL, RR)');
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
      size="xl"
      title="Register 4 tyres"
      subtitle="Register Front Left, Front Right, Rear Left, and Rear Right tyres together"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="four-tyres-form" loading={saving}>
            Register 4 tyres
          </Button>
        </>
      }
    >
      <form id="four-tyres-form" onSubmit={submit} className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          {!fixedVehicleId ? (
            <Field label="Vehicle" required error={errors.vehicleId} className="min-w-[240px] flex-1">
              <select
                className={cx('input', errors.vehicleId && 'input-error')}
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
              >
                <option value="">Select vehicle…</option>
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} {v.plate ? `· ${v.plate}` : ''}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <Field label="Vehicle" className="min-w-[240px] flex-1">
              <input
                className="input bg-slate-50"
                readOnly
                value={
                  vehicles.find((v) => String(v.id) === String(fixedVehicleId))?.name ||
                  `Vehicle #${fixedVehicleId}`
                }
              />
            </Field>
          )}
          <Button type="button" variant="subtle" size="sm" onClick={applyFirstToAll}>
            Copy FL brand, size &amp; date to all 4
          </Button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {rows.map((r, idx) => (
            <div
              key={r.position}
              className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="text-sm font-extrabold text-navy-900">{r.label}</span>
                <span className="rounded-md bg-navy-900 px-2 py-0.5 font-mono text-[11px] font-bold text-electric-400">
                  {r.position}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Field label="Brand" required error={errors[`brand_${idx}`]}>
                  <input
                    className={cx('input', errors[`brand_${idx}`] && 'input-error')}
                    placeholder="Michelin"
                    value={r.brand}
                    onChange={(e) => updateRow(idx, 'brand', e.target.value)}
                  />
                </Field>
                <Field label="Size" required error={errors[`size_${idx}`]}>
                  <input
                    className={cx('input', errors[`size_${idx}`] && 'input-error')}
                    placeholder="195/65 R15"
                    value={r.size_spec}
                    onChange={(e) => updateRow(idx, 'size_spec', e.target.value)}
                  />
                </Field>
                <Field label="Serial number" required error={errors[`serial_${idx}`]}>
                  <input
                    className={cx('input uppercase', errors[`serial_${idx}`] && 'input-error')}
                    placeholder={`SN-${r.position}-001`}
                    value={r.serial_number}
                    onChange={(e) => updateRow(idx, 'serial_number', e.target.value)}
                  />
                </Field>
                <Field label="Installation date" required error={errors[`date_${idx}`]}>
                  <input
                    type="date"
                    className={cx('input', errors[`date_${idx}`] && 'input-error')}
                    value={r.installed_at}
                    onChange={(e) => updateRow(idx, 'installed_at', e.target.value)}
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
      </form>
    </Modal>
  );
}

/* ================================ SERVICE ================================= */

const SERVICE_DEFAULTS = {
  vehicle_id: '',
  type: 'rotation',
  odometer_km: 0,
  performed_at: toDateInputValue(new Date()),
  cost: 0,
  service_center: '',
  description: '',
  notes: '',
};

export function ServiceFormModal({ open, onClose, onSaved, initial, vehicles = [], fixedVehicleId = null, presetType = null }) {
  const isEdit = Boolean(initial?.id);
  const [form, setForm] = useState(SERVICE_DEFAULTS);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (initial) {
      setForm({ ...SERVICE_DEFAULTS, ...initial });
    } else {
      setForm({
        ...SERVICE_DEFAULTS,
        vehicle_id: fixedVehicleId || vehicles[0]?.id || '',
        type: presetType && SERVICE_TYPES.some((t) => t.value === presetType) ? presetType : 'rotation',
      });
    }
  }, [open, initial, fixedVehicleId, vehicles, presetType]);

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const validate = () => {
    const e = {};
    if (!form.vehicle_id) e.vehicle_id = 'Select a vehicle';
    if (!form.type) e.type = 'Select a service type';
    if (!form.performed_at) e.performed_at = 'Pick a date';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    const payload = {
      vehicle_id: Number(form.vehicle_id),
      type: form.type,
      odometer_km: Number(form.odometer_km) || 0,
      performed_at: form.performed_at,
      cost: Number(form.cost) || 0,
      service_center: form.service_center?.trim() || '',
      description: form.description?.trim() || '',
      notes: form.notes?.trim() || '',
    };
    try {
      if (isEdit) await api.updateService(initial.id, payload);
      else await api.createService(payload);
      toast.success(isEdit ? 'Service updated' : 'Service record added');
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
      size="lg"
      title={isEdit ? 'Edit service record' : 'Log a service'}
      subtitle="Rotation, alignment, repair, replacement and more"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="service-form" loading={saving}>
            {isEdit ? 'Save changes' : 'Add record'}
          </Button>
        </>
      }
    >
      <form id="service-form" onSubmit={submit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {!fixedVehicleId ? (
          <Field label="Vehicle" required error={errors.vehicle_id}>
            <select className={cx('input', errors.vehicle_id && 'input-error')} value={form.vehicle_id} onChange={(e) => set('vehicle_id', e.target.value)}>
              <option value="">Select vehicle…</option>
              {vehicles.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} · {v.plate || 'No plate'}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <Field label="Vehicle">
            <input className="input bg-slate-50" readOnly value={vehicles.find((v) => v.id === fixedVehicleId)?.name || `Vehicle #${fixedVehicleId}`} />
          </Field>
        )}
        <Field label="Service type" required error={errors.type}>
          <select className="input" value={form.type} onChange={(e) => set('type', e.target.value)}>
            {SERVICE_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date" required error={errors.performed_at}>
          <input type="date" className={cx('input', errors.performed_at && 'input-error')} value={form.performed_at} onChange={(e) => set('performed_at', e.target.value)} />
        </Field>
        <Field label="Odometer (km)">
          <input type="number" min={0} className="input" value={form.odometer_km} onChange={(e) => set('odometer_km', e.target.value)} />
        </Field>
        <Field label="Cost (₹)">
          <input type="number" min={0} step="0.01" className="input" value={form.cost} onChange={(e) => set('cost', e.target.value)} />
        </Field>
        <Field label="Service centre" className="sm:col-span-2">
          <input className="input" placeholder="Workshop / dealer name" value={form.service_center} onChange={(e) => set('service_center', e.target.value)} />
        </Field>
        <Field label="Description" className="sm:col-span-2">
          <input className="input" placeholder="What was done?" value={form.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
        <Field label="Notes" className="sm:col-span-2">
          <textarea rows={3} className="input resize-none" placeholder="Parts used, observations, follow-up…" value={form.notes} onChange={(e) => set('notes', e.target.value)} />
        </Field>
      </form>
    </Modal>
  );
}

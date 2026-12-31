import { useEffect, useState } from 'react';
import { Modal, Button, Field } from './ui.jsx';
import { api } from '../lib/api.js';
import { useToast } from './Toast.jsx';
import { Disc3 } from 'lucide-react';

// Quick tread + pressure check for a single tyre.
export default function ReadingModal({ open, onClose, tyre, onSaved }) {
  const [tread, setTread] = useState('');
  const [pressure, setPressure] = useState('');
  const [currentKm, setCurrentKm] = useState('');
  const [saving, setSaving] = useState(false);
  const toast = useToast();

  useEffect(() => {
    if (open && tyre) {
      setTread(tyre.current_tread_mm ?? '');
      setPressure(tyre.last_pressure_psi ?? '');
      setCurrentKm(tyre.current_km ?? '');
    }
  }, [open, tyre]);

  const submit = async (e) => {
    e.preventDefault();
    if (!tyre) return;
    setSaving(true);
    try {
      await api.saveReading(tyre.id, {
        current_tread_mm: tread === '' ? undefined : Number(tread),
        last_pressure_psi: pressure === '' ? undefined : Number(pressure),
        current_km: currentKm === '' ? undefined : Number(currentKm),
      });
      toast.success('Reading saved — alerts recalculated');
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
      title="Log tyre reading"
      subtitle={tyre ? `${tyre.brand} ${tyre.model || ''} · ${tyre.position || 'Unassigned'}` : ''}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="reading-form" loading={saving}>
            Save reading
          </Button>
        </>
      }
    >
      <form id="reading-form" onSubmit={submit} className="space-y-4">
        <div className="flex items-center gap-3 rounded-2xl bg-slate-50 p-4 ring-1 ring-slate-200/70">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-amber-400">
            <Disc3 size={21} />
          </span>
          <div className="text-xs text-slate-500">
            <p>
              Target pressure: <span className="font-bold text-slate-800">{tyre?.target_pressure_psi} psi</span>
            </p>
            <p>
              Legal tread minimum: <span className="font-bold text-rose-600">1.6 mm</span>
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Field label="Tread depth (mm)">
            <input
              type="number"
              step="0.1"
              min={0}
              max={20}
              className="input"
              value={tread}
              onChange={(e) => setTread(e.target.value)}
            />
          </Field>
          <Field label="Pressure (psi)">
            <input
              type="number"
              step="0.5"
              min={0}
              max={150}
              className="input"
              value={pressure}
              onChange={(e) => setPressure(e.target.value)}
            />
          </Field>
          <Field label="Distance (km)">
            <input
              type="number"
              min={0}
              className="input"
              value={currentKm}
              onChange={(e) => setCurrentKm(e.target.value)}
            />
          </Field>
        </div>
      </form>
    </Modal>
  );
}

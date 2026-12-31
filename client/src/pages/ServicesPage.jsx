import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Wrench, Plus, Pencil, Trash2, IndianRupee } from 'lucide-react';
import {
  PageHeader,
  PageLoader,
  ErrorState,
  Card,
  Button,
  EmptyState,
  ConfirmDialog,
} from '../components/ui.jsx';
import { ServiceBadge } from '../components/bits.jsx';
import { ServiceFormModal } from '../components/forms.jsx';
import { useFetch } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import { SERVICE_TYPES } from '../lib/constants.js';
import { currency, formatDate, formatNumber } from '../lib/utils.js';

export default function ServicesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [vehicleId, setVehicleId] = useState(searchParams.get('vehicle') || '');
  const [type, setType] = useState(searchParams.get('type') || '');
  const [modal, setModal] = useState({ open: false, initial: null, presetType: null, fixedVehicleId: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();

  const { data: vehicles } = useFetch(api.vehicles, []);
  const fetchServices = useCallback(
    () =>
      api.services({
        vehicleId: vehicleId || undefined,
        type: type || undefined,
      }),
    [vehicleId, type],
  );
  const { data: services, loading, error, reload } = useFetch(fetchServices, [vehicleId, type]);

  // Support deep links like /services?new=1&vehicle=2&type=rotation
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      const v = searchParams.get('vehicle');
      const t = searchParams.get('type');
      setModal({
        open: true,
        initial: null,
        presetType: t || null,
        fixedVehicleId: v ? Number(v) : null,
      });
      const next = new URLSearchParams(searchParams);
      next.delete('new');
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const totalCost = (services || []).reduce((sum, s) => sum + Number(s.cost || 0), 0);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.deleteService(deleteTarget.id);
      toast.success('Service record deleted');
      setDeleteTarget(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Wrench}
        title="Service History"
        subtitle="Log rotations, alignments, balancing, puncture repairs, and replacements"
      >
        <Button
          onClick={() =>
            setModal({ open: true, initial: null, presetType: null, fixedVehicleId: null })
          }
        >
          <Plus size={16} strokeWidth={2.5} /> Log service
        </Button>
      </PageHeader>

      {/* Filters & Total */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              className="input w-auto min-w-[200px]"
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
              className="input w-auto min-w-[180px]"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="">All service types</option>
              {SERVICE_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 rounded-xl bg-slate-100 px-3.5 py-2 text-xs font-bold text-slate-700">
            <IndianRupee size={14} className="text-amber-600" />
            <span>
              Total ({services?.length || 0} logs):{' '}
              <span className="text-slate-900">{currency(totalCost)}</span>
            </span>
          </div>
        </div>
      </Card>

      {loading ? (
        <PageLoader label="Loading service history…" />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !services || services.length === 0 ? (
        <Card>
          <EmptyState
            icon={Wrench}
            title="No service records found"
            message="Start logging rotations, alignments, and tyre repairs to track maintenance costs."
            action={
              <Button
                onClick={() =>
                  setModal({ open: true, initial: null, presetType: null, fixedVehicleId: null })
                }
              >
                <Plus size={16} /> Log service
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
                  <th className="px-5 py-3.5">Date</th>
                  <th className="px-5 py-3.5">Vehicle</th>
                  <th className="px-5 py-3.5">Type</th>
                  <th className="px-5 py-3.5">Description</th>
                  <th className="px-5 py-3.5">Workshop</th>
                  <th className="px-5 py-3.5 text-right">Odometer</th>
                  <th className="px-5 py-3.5 text-right">Cost</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3.5 font-medium text-slate-600">
                      {formatDate(s.performed_at)}
                    </td>
                    <td className="px-5 py-3.5">
                      <Link
                        to={`/vehicles/${s.vehicle_id}`}
                        className="font-bold text-slate-900 hover:text-amber-600"
                      >
                        {s.vehicle_name}
                      </Link>
                      {s.plate && <p className="font-mono text-[11px] text-slate-400">{s.plate}</p>}
                    </td>
                    <td className="px-5 py-3.5">
                      <ServiceBadge type={s.type} />
                    </td>
                    <td className="max-w-xs px-5 py-3.5">
                      <p className="truncate font-medium text-slate-800">{s.description || '—'}</p>
                      {s.notes && <p className="truncate text-xs text-slate-400">{s.notes}</p>}
                    </td>
                    <td className="px-5 py-3.5 text-slate-500">{s.service_center || '—'}</td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-medium text-slate-600">
                      {formatNumber(s.odometer_km)} km
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right font-bold text-slate-900">
                      {currency(s.cost)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Edit service"
                          onClick={() =>
                            setModal({
                              open: true,
                              initial: s,
                              presetType: null,
                              fixedVehicleId: null,
                            })
                          }
                        >
                          <Pencil size={15} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Delete service"
                          className="text-rose-600 hover:bg-rose-50"
                          onClick={() => setDeleteTarget(s)}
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

      <ServiceFormModal
        open={modal.open}
        onClose={() => setModal({ open: false, initial: null, presetType: null, fixedVehicleId: null })}
        onSaved={reload}
        initial={modal.initial}
        vehicles={vehicles || []}
        presetType={modal.presetType}
        fixedVehicleId={modal.fixedVehicleId}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Delete service record?"
        message="This maintenance log will be permanently removed."
      />
    </div>
  );
}

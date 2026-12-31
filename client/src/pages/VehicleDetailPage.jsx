import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pencil,
  Trash2,
  Plus,
  Disc3,
  Wrench,
  Gauge,
  Archive,
} from 'lucide-react';
import {
  PageHeader,
  PageLoader,
  ErrorState,
  Card,
  CardHeader,
  Button,
  Badge,
  EmptyState,
  ConfirmDialog,
} from '../components/ui.jsx';
import {
  VehicleTypeIcon,
  HealthBadge,
  PositionBadge,
  StatusBadge,
  TreadCell,
  PressureCell,
  TyreBrand,
  ServiceBadge,
} from '../components/bits.jsx';
import { VehicleFormModal, TyreFormModal, RegisterFourTyresModal, ServiceFormModal } from '../components/forms.jsx';
import { useFetch } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import { currency, formatDate, formatNumber } from '../lib/utils.js';

export default function VehicleDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const fetchVehicle = useCallback(() => api.vehicle(id), [id]);
  const { data: vehicle, loading, error, reload } = useFetch(fetchVehicle, [id]);
  const toast = useToast();

  const [editVehicleOpen, setEditVehicleOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingVehicle, setDeletingVehicle] = useState(false);
  const [tyreModal, setTyreModal] = useState({ open: false, initial: null });
  const [fourModalOpen, setFourModalOpen] = useState(false);
  const [serviceModal, setServiceModal] = useState({ open: false, initial: null });
  const [retireTarget, setRetireTarget] = useState(null);
  const [retiring, setRetiring] = useState(false);

  const handleDeleteVehicle = async () => {
    setDeletingVehicle(true);
    try {
      await api.deleteVehicle(id);
      toast.success('Vehicle deleted');
      navigate('/vehicles', { replace: true });
    } catch (err) {
      toast.error(err.message);
      setDeletingVehicle(false);
    }
  };

  const handleRetire = async () => {
    if (!retireTarget) return;
    setRetiring(true);
    try {
      await api.retireTyre(retireTarget.id, 'Retired from vehicle view');
      toast.success('Tyre marked as retired');
      setRetireTarget(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setRetiring(false);
    }
  };

  if (loading) return <PageLoader label="Loading vehicle details…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!vehicle) return null;

  const tyres = vehicle.tyres || [];
  const services = vehicle.services || [];
  const activeTyres = tyres.filter((t) => t.status === 'active');

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/vehicles"
          className="mb-3 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-900"
        >
          <ArrowLeft size={14} /> Back to vehicles
        </Link>
        <PageHeader
          icon={() => <VehicleTypeIcon type={vehicle.vehicle_type} size={23} />}
          title={vehicle.name}
          subtitle={`${vehicle.year} ${vehicle.make} ${vehicle.model}${vehicle.plate ? ` · ${vehicle.plate}` : ''}`}
        >
          <Button variant="secondary" onClick={() => setEditVehicleOpen(true)}>
            <Pencil size={15} /> Edit vehicle
          </Button>
          <Button
            variant="ghost"
            className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 size={15} /> Delete
          </Button>
          <Button variant="secondary" onClick={() => setServiceModal({ open: true, initial: null })}>
            <Wrench size={15} /> Log service
          </Button>
          <Button onClick={() => setTyreModal({ open: true, initial: null })}>
            <Plus size={15} strokeWidth={2.5} /> Add tyre
          </Button>
        </PageHeader>
      </div>

      {/* Vehicle Spec Strip */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Health Score</p>
          <div className="mt-2">
            <HealthBadge score={vehicle.healthScore} />
          </div>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Mileage</p>
          <p className="mt-1.5 text-lg font-extrabold text-slate-900">
            {formatNumber(vehicle.odometer_km)} km
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Target PSI (F / R)</p>
          <p className="mt-1.5 text-lg font-extrabold text-slate-900">
            {vehicle.recommended_front_psi} / {vehicle.recommended_rear_psi} psi
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Rotation Interval</p>
          <p className="mt-1.5 flex items-center gap-1.5 text-lg font-extrabold text-slate-900">
            <Gauge size={17} className="text-electric-500" />
            {formatNumber(vehicle.rotation_interval_km)} km
          </p>
        </Card>
      </div>

      {/* Tyres */}
      <Card>
        <CardHeader
          icon={Disc3}
          title={`Tyres (${activeTyres.length} active, ${tyres.length - activeTyres.length} retired)`}
          subtitle="Track tread depth, cold pressure, and fitment position"
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant="secondary" onClick={() => setFourModalOpen(true)}>
                <Disc3 size={14} /> Register 4 tyres
              </Button>
              <Button size="sm" onClick={() => setTyreModal({ open: true, initial: null })}>
                <Plus size={14} /> Add tyre
              </Button>
            </div>
          }
        />
        {tyres.length === 0 ? (
          <EmptyState
            icon={Disc3}
            title="No tyres recorded"
            message="Add the tyres mounted on this vehicle to track wear and pressures."
            action={
              <Button size="sm" onClick={() => setTyreModal({ open: true, initial: null })}>
                <Plus size={14} /> Add tyre
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Position</th>
                  <th className="px-5 py-3">Tyre</th>
                  <th className="px-5 py-3">Tread</th>
                  <th className="px-5 py-3">Pressure</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {tyres.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <PositionBadge position={t.position} />
                    </td>
                    <td className="px-5 py-3.5">
                      <TyreBrand brand={t.brand} model={t.model} size={t.size_spec} />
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
                    <td className="px-5 py-3.5">
                      <StatusBadge status={t.status} />
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Edit tyre"
                          onClick={() => setTyreModal({ open: true, initial: t })}
                        >
                          <Pencil size={15} />
                        </Button>
                        {t.status === 'active' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Retire tyre"
                            className="text-electric-600 hover:bg-blue-50"
                            onClick={() => setRetireTarget(t)}
                          >
                            <Archive size={15} />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Services */}
      <Card>
        <CardHeader
          icon={Wrench}
          title="Service History"
          subtitle="Rotations, alignments, puncture repairs, and replacements"
          action={
            <Button size="sm" variant="secondary" onClick={() => setServiceModal({ open: true, initial: null })}>
              <Plus size={14} /> Log service
            </Button>
          }
        />
        {services.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="No service records"
            message="Log your first rotation, alignment, or inspection for this vehicle."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Description</th>
                  <th className="px-5 py-3">Workshop</th>
                  <th className="px-5 py-3 text-right">Odometer</th>
                  <th className="px-5 py-3 text-right">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {services.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-600">
                      {formatDate(s.performed_at)}
                    </td>
                    <td className="px-5 py-3">
                      <ServiceBadge type={s.type} />
                    </td>
                    <td className="px-5 py-3 text-slate-700">{s.description || '—'}</td>
                    <td className="px-5 py-3 text-slate-500">{s.service_center || '—'}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-medium text-slate-600">
                      {formatNumber(s.odometer_km)} km
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-bold text-slate-900">
                      {currency(s.cost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <VehicleFormModal
        open={editVehicleOpen}
        onClose={() => setEditVehicleOpen(false)}
        onSaved={reload}
        initial={vehicle}
      />
      <TyreFormModal
        open={tyreModal.open}
        onClose={() => setTyreModal({ open: false, initial: null })}
        onSaved={reload}
        initial={tyreModal.initial}
        vehicles={[vehicle]}
        fixedVehicleId={vehicle.id}
      />
      <RegisterFourTyresModal
        open={fourModalOpen}
        onClose={() => setFourModalOpen(false)}
        onSaved={reload}
        vehicles={[vehicle]}
        fixedVehicleId={vehicle.id}
      />
      <ServiceFormModal
        open={serviceModal.open}
        onClose={() => setServiceModal({ open: false, initial: null })}
        onSaved={reload}
        initial={serviceModal.initial}
        vehicles={[vehicle]}
        fixedVehicleId={vehicle.id}
      />
      <ConfirmDialog
        open={Boolean(retireTarget)}
        onClose={() => setRetireTarget(null)}
        onConfirm={handleRetire}
        loading={retiring}
        tone="amber"
        confirmText="Retire tyre"
        title="Retire this tyre?"
        message={
          retireTarget
            ? `Mark ${retireTarget.brand} ${retireTarget.model || ''} (${retireTarget.position || 'unassigned'}) as retired? Its history will be preserved.`
            : ''
        }
      />
      <ConfirmDialog
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDeleteVehicle}
        loading={deletingVehicle}
        title="Delete vehicle?"
        message={`This will permanently delete "${vehicle.name}" and all of its tyres and service history.`}
      />
    </div>
  );
}

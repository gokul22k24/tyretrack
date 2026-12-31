import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Car,
  Plus,
  Search,
  Pencil,
  Trash2,
  Gauge,
  Disc3,
  ArrowRight,
  Star,
} from 'lucide-react';
import {
  PageHeader,
  PageLoader,
  ErrorState,
  Card,
  Button,
  Badge,
  EmptyState,
  ConfirmDialog,
} from '../components/ui.jsx';
import { VehicleTypeIcon, HealthBar, HealthBadge } from '../components/bits.jsx';
import { VehicleFormModal } from '../components/forms.jsx';
import { useFetch } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import { formatNumber } from '../lib/utils.js';

export default function VehiclesPage() {
  const { data: vehicles, loading, error, reload } = useFetch(api.vehicles, []);
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busyDelete, setBusyDelete] = useState(false);
  const toast = useToast();

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return vehicles || [];
    return (vehicles || []).filter((v) =>
      [v.name, v.make, v.model, v.plate, v.vehicle_type]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(q)),
    );
  }, [vehicles, query]);

  const handleDelete = async () => {
    if (!deleting) return;
    setBusyDelete(true);
    try {
      await api.deleteVehicle(deleting.id);
      toast.success(`Deleted ${deleting.name}`);
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusyDelete(false);
    }
  };

  if (loading) return <PageLoader label="Loading vehicles…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Car}
        title="Vehicles"
        subtitle="Manage your fleet, target tyre pressures, and rotation intervals"
      >
        <Button
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus size={16} strokeWidth={2.5} /> Add vehicle
        </Button>
      </PageHeader>

      {/* Search bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className="input pl-10"
            placeholder="Search by name, make, model, or plate…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <p className="text-xs font-semibold text-slate-500">
          Showing {filtered.length} of {vehicles?.length || 0} vehicle(s)
        </p>
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={Car}
            title={query ? 'No matching vehicles' : 'No vehicles in your fleet'}
            message={
              query
                ? 'Try clearing your search query.'
                : 'Add your first car, SUV, truck, or motorcycle to begin tracking its tyres.'
            }
            action={
              !query && (
                <Button
                  onClick={() => {
                    setEditing(null);
                    setFormOpen(true);
                  }}
                >
                  <Plus size={16} /> Add vehicle
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((v) => (
            <Card key={v.id} className="flex flex-col justify-between overflow-hidden transition hover:shadow-pop">
              <div className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-navy-900 text-electric-400">
                      <VehicleTypeIcon type={v.vehicle_type} size={22} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/vehicles/${v.id}`}
                          className="truncate text-base font-extrabold text-navy-900 hover:text-electric-500"
                        >
                          {v.name}
                        </Link>
                        {Boolean(v.is_primary) && (
                          <Star size={14} className="shrink-0 fill-electric-500 text-electric-500" title="Primary vehicle" />
                        )}
                      </div>
                      <p className="truncate text-xs font-medium text-slate-500">
                        {v.year} {v.make} {v.model}
                      </p>
                    </div>
                  </div>
                  <HealthBadge score={v.healthScore} />
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {v.plate && (
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-slate-700">
                      {v.plate}
                    </span>
                  )}
                  <Badge tone="slate">{v.vehicle_type}</Badge>
                  <Badge tone="slate">{v.fuel_type}</Badge>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-3 text-center">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Odometer</p>
                    <p className="mt-0.5 text-xs font-extrabold text-slate-800">
                      {formatNumber(v.odometer_km)} km
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Active tyres</p>
                    <p className="mt-0.5 text-xs font-extrabold text-slate-800">
                      {v.activeTyreCount}
                      {v.avgTreadMm !== null ? ` · ${v.avgTreadMm} mm` : ''}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Target PSI</p>
                    <p className="mt-0.5 text-xs font-extrabold text-slate-800">
                      {v.recommended_front_psi}/{v.recommended_rear_psi}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                    <Gauge size={14} /> Rotation every {formatNumber(v.rotation_interval_km)} km
                  </span>
                  <HealthBar score={v.healthScore} showLabel={false} />
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-5 py-3">
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Edit vehicle"
                    onClick={() => {
                      setEditing(v);
                      setFormOpen(true);
                    }}
                  >
                    <Pencil size={15} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Delete vehicle"
                    className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                    onClick={() => setDeleting(v)}
                  >
                    <Trash2 size={15} />
                  </Button>
                </div>
                <Link to={`/vehicles/${v.id}`}>
                  <Button variant="secondary" size="sm">
                    <Disc3 size={14} /> Inspect <ArrowRight size={14} />
                  </Button>
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}

      <VehicleFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={reload}
        initial={editing}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleDelete}
        loading={busyDelete}
        title="Delete vehicle?"
        message={
          deleting
            ? `This will permanently delete "${deleting.name}" along with all its tyres and service logs.`
            : ''
        }
      />
    </div>
  );
}

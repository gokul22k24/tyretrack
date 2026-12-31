import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Car,
  Disc3,
  Bell,
  Wrench,
  IndianRupee,
  ArrowRight,
  ShieldCheck,
  Activity,
  Plus,
  Gauge,
} from 'lucide-react';
import {
  PageHeader,
  PageLoader,
  ErrorState,
  StatCard,
  Card,
  CardHeader,
  Donut,
  ProgressBar,
  Button,
  Badge,
  EmptyState,
} from '../components/ui.jsx';
import {
  VehicleTypeIcon,
  HealthBar,
  HealthBadge,
  PositionBadge,
  PressureBadge,
  SeverityBadge,
  ServiceBadge,
  positionLabel,
} from '../components/bits.jsx';
import { useFetch } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { currency, formatDate, formatNumber, healthTone, psiToBar, treadTone } from '../lib/utils.js';

function TyreConditionCard({ tyre, vehicleId }) {
  if (!tyre || tyre.empty) {
    return (
      <div className="flex flex-col justify-between rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4">
        <div className="flex items-center justify-between">
          <PositionBadge position={tyre?.position} />
          <Badge tone="slate">Empty</Badge>
        </div>
        <p className="mt-3 text-xs font-medium text-slate-500">
          No active tyre assigned to {positionLabel(tyre?.position)}.
        </p>
        <Link to={`/vehicles/${vehicleId}`} className="mt-3 inline-flex">
          <Button variant="secondary" size="sm">
            <Plus size={13} /> Assign tyre
          </Button>
        </Link>
      </div>
    );
  }

  const psiDiff =
    tyre.target_pressure_psi > 0 ? tyre.last_pressure_psi - tyre.target_pressure_psi : 0;
  const psiAlert = Math.abs(psiDiff) >= 4;
  const treadPct = Math.min(100, (Number(tyre.current_tread_mm || 0) / 9) * 100);

  return (
    <div className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-electric-500/40 hover:shadow-card">
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PositionBadge position={tyre.position} />
            <span className="text-xs font-bold text-slate-500">{positionLabel(tyre.position)}</span>
          </div>
          <HealthBadge score={tyre.healthScore} />
        </div>

        <p className="mt-2.5 truncate text-sm font-extrabold text-navy-900">
          {tyre.brand}{' '}
          {tyre.model ? <span className="font-semibold text-slate-600">{tyre.model}</span> : null}
        </p>
        <p className="truncate text-xs text-slate-400">
          {tyre.size_spec || 'Size not set'}
          {tyre.serial_number ? ` · S/N ${tyre.serial_number}` : ''}
        </p>
      </div>

      <div className="mt-4 space-y-2.5">
        <div>
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-500">Tread depth</span>
            <span className="font-extrabold text-navy-900">
              {Number(tyre.current_tread_mm || 0).toFixed(1)} mm
            </span>
          </div>
          <ProgressBar
            value={treadPct}
            tone={treadTone(tyre.current_tread_mm)}
            className="mt-1 h-1.5"
          />
        </div>

        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
          <div>
            <div className="flex items-center justify-between gap-1">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Pressure</p>
              <PressureBadge
                pressurePsi={tyre.last_pressure_psi}
                targetPsi={tyre.target_pressure_psi}
              />
            </div>
            <p className={psiAlert ? 'mt-1 font-extrabold text-rose-600' : 'mt-1 font-extrabold text-navy-900'}>
              {Number(tyre.last_pressure_psi || 0).toFixed(1)} psi
            </p>
            <p className="text-[11px] text-slate-400">
              {psiToBar(tyre.last_pressure_psi).toFixed(2)} bar (rec {Number(tyre.target_pressure_psi || 0).toFixed(0)} psi)
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tyre mileage</p>
            <p className="mt-1 font-extrabold text-navy-900">
              {formatNumber(tyre.current_km)} km
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(api.dashboard, []);
  const [selectedVehicleId, setSelectedVehicleId] = useState(null);

  const healthByVehicle = data?.healthByVehicle || [];

  useEffect(() => {
    if (!selectedVehicleId && healthByVehicle.length > 0) {
      const primary = healthByVehicle.find((v) => v.isPrimary) || healthByVehicle[0];
      setSelectedVehicleId(primary.vehicleId);
    }
  }, [healthByVehicle, selectedVehicleId]);

  if (loading) return <PageLoader label="Loading fleet dashboard…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const {
    counts,
    treadDistribution = [],
    monthlySpend = [],
    topAlerts = [],
    recentServices = [],
  } = data;

  const selectedVehicle =
    healthByVehicle.find((v) => v.vehicleId === Number(selectedVehicleId)) || healthByVehicle[0];

  const maxSpend = Math.max(1, ...monthlySpend.map((m) => m.cost || 0));
  const totalDistTyres = Math.max(1, treadDistribution.reduce((s, b) => s + (b.count || 0), 0));
  const fleetScore = counts.fleetHealth ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        title="Fleet Dashboard"
        subtitle="Real-time four-tyre conditions, health score, pressure, tread depth, mileage & reminders"
      >
        <Link to="/vehicles">
          <Button variant="secondary" size="md">
            <Car size={16} /> Vehicles
          </Button>
        </Link>
        <Link to="/services?new=1">
          <Button size="md">
            <Plus size={16} strokeWidth={2.5} /> Log service
          </Button>
        </Link>
      </PageHeader>

      {/* KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={Car}
          label="Fleet Vehicles"
          value={counts.vehicles}
          hint="Click to manage fleet"
          tone="sky"
          onClick={() => navigate('/vehicles')}
        />
        <StatCard
          icon={Disc3}
          label="Active Tyres"
          value={counts.activeTyres}
          hint={`${counts.retiredTyres} retired in history`}
          tone="amber"
          onClick={() => navigate('/tyres')}
        />
        <StatCard
          icon={Bell}
          label="Reminders & Alerts"
          value={counts.alerts}
          hint={
            counts.criticalAlerts > 0
              ? `${counts.criticalAlerts} critical / high priority`
              : 'No urgent issues'
          }
          tone={counts.criticalAlerts > 0 ? 'rose' : 'emerald'}
          onClick={() => navigate('/alerts')}
        />
        <StatCard
          icon={IndianRupee}
          label="6-Month Spend"
          value={currency(counts.totalSpend6m)}
          hint={`${counts.servicesThisMonth} service(s) this month`}
          tone="violet"
          onClick={() => navigate('/services')}
        />
      </div>

      {/* Four Tyre Conditions (FL, FR, RL, RR) */}
      <Card>
        <CardHeader
          icon={Disc3}
          title="Four Tyre Conditions"
          subtitle="Live tread depth, cold pressure, health score, and mileage per wheel"
          action={
            healthByVehicle.length > 0 && (
              <select
                className="input w-auto min-w-[180px] py-1.5 text-xs font-bold"
                value={selectedVehicle?.vehicleId || ''}
                onChange={(e) => setSelectedVehicleId(Number(e.target.value))}
                aria-label="Select vehicle for 4-tyre overview"
              >
                {healthByVehicle.map((v) => (
                  <option key={v.vehicleId} value={v.vehicleId}>
                    {v.name} {v.plate ? `(${v.plate})` : ''}
                  </option>
                ))}
              </select>
            )
          }
        />

        {!selectedVehicle ? (
          <EmptyState
            icon={Car}
            title="No vehicles yet"
            message="Add a vehicle and register its 4 tyres to see live wheel-by-wheel conditions."
            action={
              <Link to="/vehicles">
                <Button size="sm">Add vehicle</Button>
              </Link>
            }
          />
        ) : (
          <div className="space-y-4 p-5">
            {/* Selected Vehicle Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-navy-900 px-4 py-3 text-white">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-800 text-electric-400">
                  <VehicleTypeIcon type={selectedVehicle.vehicleType} size={20} />
                </span>
                <div>
                  <Link
                    to={`/vehicles/${selectedVehicle.vehicleId}`}
                    className="text-sm font-extrabold hover:text-electric-400"
                  >
                    {selectedVehicle.name}
                    {selectedVehicle.plate ? ` · ${selectedVehicle.plate}` : ''}
                  </Link>
                  <p className="text-xs text-slate-300">
                    {selectedVehicle.year} {selectedVehicle.make} {selectedVehicle.model}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs">
                <div className="flex items-center gap-1.5">
                  <Gauge size={14} className="text-electric-400" />
                  <span className="text-slate-300">Mileage:</span>
                  <strong className="text-white">{formatNumber(selectedVehicle.odometerKm)} km</strong>
                </div>
                <div>
                  <span className="text-slate-300">Target PSI:</span>{' '}
                  <strong className="text-white">
                    {selectedVehicle.recommendedFrontPsi}/{selectedVehicle.recommendedRearPsi}
                  </strong>
                </div>
                <HealthBadge score={selectedVehicle.healthScore} />
              </div>
            </div>

            {/* 4-Tyre Grid */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {(selectedVehicle.fourTyres || []).map((tyre) => (
                <TyreConditionCard
                  key={tyre.position}
                  tyre={tyre}
                  vehicleId={selectedVehicle.vehicleId}
                />
              ))}
            </div>
          </div>
        )}
      </Card>

      {/* Health + Tread Distribution + Monthly Spend */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader
            icon={ShieldCheck}
            title="Overall Fleet Health"
            subtitle="Average across active tyres"
          />
          <div className="flex flex-col items-center justify-center px-6 py-7">
            <Donut
              value={counts.fleetHealth ?? 0}
              size={152}
              stroke={13}
              tone={healthTone(counts.fleetHealth)}
            >
              <span className="text-3xl font-black tracking-tight text-navy-900">
                {counts.fleetHealth !== null && counts.fleetHealth !== undefined
                  ? `${fleetScore}%`
                  : '—'}
              </span>
              <span className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Health score
              </span>
            </Donut>

            <div className="mt-6 w-full space-y-3">
              {treadDistribution.map((b) => {
                const pct = Math.round(((b.count || 0) / totalDistTyres) * 100);
                return (
                  <div key={b.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-600">{b.label}</span>
                      <span className="font-bold text-navy-900">
                        {b.count} <span className="font-medium text-slate-400">({pct}%)</span>
                      </span>
                    </div>
                    <ProgressBar value={pct} tone={b.tone} />
                  </div>
                );
              })}
            </div>
          </div>
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader
            icon={Activity}
            title="Monthly Maintenance Spend"
            subtitle="Last 6 months across all vehicles"
            action={
              <Link
                to="/services"
                className="inline-flex items-center gap-1 text-xs font-bold text-electric-500 hover:text-electric-600"
              >
                All logs <ArrowRight size={14} />
              </Link>
            }
          />
          <div className="p-6">
            <div className="flex h-52 items-end gap-3 sm:gap-5">
              {monthlySpend.map((m) => {
                const heightPct = Math.max(6, Math.round(((m.cost || 0) / maxSpend) * 100));
                return (
                  <div key={m.key} className="flex flex-1 flex-col items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-600">
                      {m.cost > 0 ? currency(m.cost) : '₹0'}
                    </span>
                    <div className="flex h-36 w-full items-end justify-center rounded-xl bg-slate-50 p-1.5">
                      <div
                        className="w-full max-w-[44px] rounded-lg bg-gradient-to-t from-electric-600 to-electric-400 transition-all duration-500"
                        style={{ height: `${m.cost > 0 ? heightPct : 4}%` }}
                        title={`${m.label}: ${currency(m.cost)} (${m.count} service${m.count === 1 ? '' : 's'})`}
                      />
                    </div>
                    <span className="text-xs font-bold text-slate-500">{m.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </Card>
      </div>

      {/* Vehicle Health + Reminders */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            icon={Car}
            title="Vehicle Health & Mileage"
            subtitle="Click a vehicle to inspect tyres & pressures"
            action={
              <Link
                to="/vehicles"
                className="inline-flex items-center gap-1 text-xs font-bold text-electric-500 hover:text-electric-600"
              >
                Manage <ArrowRight size={14} />
              </Link>
            }
          />
          {healthByVehicle.length === 0 ? (
            <EmptyState
              icon={Car}
              title="No vehicles yet"
              message="Add your first vehicle to start tracking tyre wear and pressure."
              action={
                <Link to="/vehicles">
                  <Button size="sm">Add vehicle</Button>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {healthByVehicle.map((v) => (
                <Link
                  key={v.vehicleId}
                  to={`/vehicles/${v.vehicleId}`}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 transition hover:bg-slate-50/80"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-navy-900">
                      <VehicleTypeIcon type={v.vehicleType} size={19} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-navy-900">
                        {v.name}
                        {v.plate ? (
                          <span className="ml-2 font-mono text-xs font-semibold text-slate-400">
                            {v.plate}
                          </span>
                        ) : null}
                      </p>
                      <p className="text-xs text-slate-500">
                        {v.activeTyres} active tyre{v.activeTyres === 1 ? '' : 's'}
                        {v.avgTreadMm !== null ? ` · Avg ${v.avgTreadMm} mm` : ''} ·{' '}
                        {formatNumber(v.odometerKm)} km
                      </p>
                    </div>
                  </div>
                  <HealthBar score={v.healthScore} />
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader
            icon={Bell}
            title="Reminders & Alerts"
            subtitle="Tread depth, pressure & rotation reminders"
            action={
              <Link
                to="/alerts"
                className="inline-flex items-center gap-1 text-xs font-bold text-electric-500 hover:text-electric-600"
              >
                View all <ArrowRight size={14} />
              </Link>
            }
          />
          {topAlerts.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="All clear!"
              message="Every active tyre is within safe tread, pressure, and rotation thresholds."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {topAlerts.map((a) => (
                <div key={a.id} className="flex items-start justify-between gap-3 px-5 py-3.5">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <SeverityBadge severity={a.severity} />
                      <span className="text-xs font-bold text-slate-700">{a.vehicleName}</span>
                    </div>
                    <p className="text-sm font-bold text-navy-900">{a.title}</p>
                    <p className="text-xs leading-relaxed text-slate-500">{a.message}</p>
                  </div>
                  {a.action?.to && (
                    <Link to={a.action.to} className="shrink-0 pt-1">
                      <Button variant="secondary" size="sm">
                        {a.action.label || 'Inspect'}
                      </Button>
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Recent Activities */}
      <Card>
        <CardHeader
          icon={Wrench}
          title="Recent Activities"
          subtitle="Latest maintenance logs across your fleet"
          action={
            <Link
              to="/services"
              className="inline-flex items-center gap-1 text-xs font-bold text-electric-500 hover:text-electric-600"
            >
              Full history <ArrowRight size={14} />
            </Link>
          }
        />
        {recentServices.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="No recent activities"
            message="Record rotations, alignments, puncture repairs, and replacements here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Vehicle</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3">Details</th>
                  <th className="px-5 py-3 text-right">Mileage</th>
                  <th className="px-5 py-3 text-right">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentServices.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-600">
                      {formatDate(s.performed_at)}
                    </td>
                    <td className="px-5 py-3 font-bold text-navy-900">
                      <Link to={`/vehicles/${s.vehicle_id}`} className="hover:text-electric-500">
                        {s.vehicle_name}
                      </Link>
                    </td>
                    <td className="px-5 py-3">
                      <ServiceBadge type={s.type} />
                    </td>
                    <td className="max-w-xs truncate px-5 py-3 text-slate-600">
                      {s.description || s.service_center || '—'}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-medium text-slate-600">
                      {formatNumber(s.odometer_km)} km
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-bold text-navy-900">
                      {currency(s.cost)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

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
  EmptyState,
} from '../components/ui.jsx';
import {
  VehicleTypeIcon,
  HealthBar,
  SeverityBadge,
  ServiceBadge,
} from '../components/bits.jsx';
import { useFetch } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { currency, formatDate, formatNumber, healthTone } from '../lib/utils.js';

export default function DashboardPage() {
  const navigate = useNavigate();
  const { data, loading, error, reload } = useFetch(api.dashboard, []);

  if (loading) return <PageLoader label="Loading fleet dashboard…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  if (!data) return null;

  const {
    counts,
    treadDistribution = [],
    monthlySpend = [],
    healthByVehicle = [],
    topAlerts = [],
    recentServices = [],
  } = data;

  const maxSpend = Math.max(1, ...monthlySpend.map((m) => m.cost || 0));
  const totalDistTyres = Math.max(1, treadDistribution.reduce((s, b) => s + (b.count || 0), 0));
  const fleetScore = counts.fleetHealth ?? 0;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        title="Fleet Dashboard"
        subtitle="Real-time tyre health, tread wear, alerts, and maintenance spend"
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
          label="Open Alerts"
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
              <span className="text-3xl font-black tracking-tight text-slate-900">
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
                      <span className="font-bold text-slate-900">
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

      {/* Vehicle Health + Top Alerts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            icon={Car}
            title="Vehicle Health"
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
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                      <VehicleTypeIcon type={v.vehicleType} size={19} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">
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
            title="Priority Alerts"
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
                    <p className="text-sm font-bold text-slate-900">{a.title}</p>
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

      {/* Recent Services */}
      <Card>
        <CardHeader
          icon={Wrench}
          title="Recent Service Activity"
          subtitle="Latest maintenance logs across your fleet"
          action={
            <Link
              to="/services"
              className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 hover:text-amber-700"
            >
              Full history <ArrowRight size={14} />
            </Link>
          }
        />
        {recentServices.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="No services logged yet"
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
                  <th className="px-5 py-3 text-right">Odometer</th>
                  <th className="px-5 py-3 text-right">Cost</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentServices.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="whitespace-nowrap px-5 py-3 font-medium text-slate-600">
                      {formatDate(s.performed_at)}
                    </td>
                    <td className="px-5 py-3 font-bold text-slate-900">
                      <Link to={`/vehicles/${s.vehicle_id}`} className="hover:text-amber-600">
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
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ShieldCheck, AlertTriangle, ArrowRight } from 'lucide-react';
import {
  PageHeader,
  PageLoader,
  ErrorState,
  Card,
  StatCard,
  Button,
  Badge,
  EmptyState,
} from '../components/ui.jsx';
import { SeverityBadge, PositionBadge } from '../components/bits.jsx';
import { useFetch } from '../lib/hooks.js';
import { api } from '../lib/api.js';

export default function AlertsPage() {
  const { data: alerts, meta, loading, error, reload } = useFetch(api.alerts, []);
  const [severityFilter, setSeverityFilter] = useState('all');

  const summary = meta?.summary || { total: 0, critical: 0, high: 0, warning: 0, info: 0 };

  const filtered = useMemo(() => {
    if (!alerts) return [];
    if (severityFilter === 'all') return alerts;
    return alerts.filter((a) => a.severity === severityFilter);
  }, [alerts, severityFilter]);

  if (loading) return <PageLoader label="Checking fleet alerts…" />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={Bell}
        title="Fleet Alerts"
        subtitle="Automated checks for legal tread limits, pressure drift, tyre age, and rotation intervals"
      />

      {/* Severity Summary Cards */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatCard
          icon={Bell}
          label="All Alerts"
          value={summary.total}
          tone="slate"
          active={severityFilter === 'all'}
          onClick={() => setSeverityFilter('all')}
        />
        <StatCard
          icon={AlertTriangle}
          label="Critical"
          value={summary.critical}
          tone="rose"
          active={severityFilter === 'critical'}
          onClick={() => setSeverityFilter('critical')}
        />
        <StatCard
          icon={AlertTriangle}
          label="High"
          value={summary.high}
          tone="orange"
          active={severityFilter === 'high'}
          onClick={() => setSeverityFilter('high')}
        />
        <StatCard
          icon={Bell}
          label="Warning"
          value={summary.warning}
          tone="amber"
          active={severityFilter === 'warning'}
          onClick={() => setSeverityFilter('warning')}
        />
      </div>

      {filtered.length === 0 ? (
        <Card>
          <EmptyState
            icon={ShieldCheck}
            title={severityFilter === 'all' ? 'All tyres look healthy!' : `No ${severityFilter} alerts`}
            message={
              severityFilter === 'all'
                ? 'No tread, pressure, age, or rotation issues detected across your fleet.'
                : 'Try switching to another severity filter.'
            }
            action={
              severityFilter !== 'all' && (
                <Button variant="secondary" size="sm" onClick={() => setSeverityFilter('all')}>
                  Show all alerts
                </Button>
              )
            }
          />
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((a) => (
            <Card key={a.id} className="p-5 transition hover:shadow-pop">
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={a.severity} />
                    <Badge tone="slate">{a.category}</Badge>
                    <Link
                      to={`/vehicles/${a.vehicleId}`}
                      className="text-xs font-extrabold text-slate-800 hover:text-amber-600"
                    >
                      {a.vehicleName}
                      {a.plate ? ` (${a.plate})` : ''}
                    </Link>
                    {a.position && <PositionBadge position={a.position} />}
                  </div>
                  <h3 className="text-base font-extrabold text-slate-900">{a.title}</h3>
                  <p className="text-sm leading-relaxed text-slate-600">{a.message}</p>
                </div>

                {a.action?.to && (
                  <Link to={a.action.to} className="shrink-0">
                    <Button variant="secondary" size="sm">
                      {a.action.label || 'Resolve'} <ArrowRight size={14} />
                    </Button>
                  </Link>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

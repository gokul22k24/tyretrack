import { useEffect, useState } from 'react';
import { NavLink, Outlet, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Car,
  Disc3,
  Gauge,
  Ruler,
  Wrench,
  Bell,
  Calculator,
  BookOpen,
  UserCog,
  Menu,
  Plus,
  ArrowRight,
  X,
  LogOut,
} from 'lucide-react';
import { Logo } from './Logo.jsx';
import { Button } from './ui.jsx';
import { useFetch } from '../lib/hooks.js';
import { api } from '../lib/api.js';
import { useAuth } from '../lib/auth.jsx';
import { cx, initials } from '../lib/utils.js';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, end: true },
  { to: '/vehicles', label: 'Vehicles', shortLabel: 'Vehicles', icon: Car },
  { to: '/tyres', label: 'Tyres', shortLabel: 'Tyres', icon: Disc3 },
  { to: '/pressure', label: 'Pressure History', icon: Gauge, desktopOnlyMobileBar: true },
  { to: '/tread-wear', label: 'Tread & Wear', icon: Ruler, desktopOnlyMobileBar: true },
  { to: '/services', label: 'Services', shortLabel: 'Services', icon: Wrench },
  { to: '/alerts', label: 'Alerts', shortLabel: 'Alerts', icon: Bell, alertBadge: true },
  { to: '/calculator', label: 'Calculator', icon: Calculator, desktopOnlyMobileBar: true },
  { to: '/guide', label: 'Care Guide', icon: BookOpen, desktopOnlyMobileBar: true },
  { to: '/profile', label: 'Profile & Settings', icon: UserCog, desktopOnlyMobileBar: true },
];

function HealthPill() {
  const [state, setState] = useState('checking');

  useEffect(() => {
    let alive = true;
    const check = () =>
      api
        .health()
        .then(() => alive && setState('ok'))
        .catch(() => alive && setState('down'));
    check();
    const id = setInterval(check, 20000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  return (
    <span
      className={cx(
        'inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors',
        state === 'ok' && 'border-emerald-200 bg-emerald-50 text-emerald-700',
        state === 'down' && 'border-rose-200 bg-rose-50 text-rose-700',
        state === 'checking' && 'border-slate-200 bg-white text-slate-500',
      )}
      title="Express API + MySQL connection status"
    >
      <span className="relative flex h-2 w-2">
        {state === 'ok' && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        )}
        <span
          className={cx(
            'relative inline-flex h-2 w-2 rounded-full',
            state === 'ok' && 'bg-emerald-500',
            state === 'down' && 'bg-rose-500',
            state === 'checking' && 'bg-slate-400',
          )}
        />
      </span>
      <span className="hidden sm:inline">
        {state === 'ok' ? 'System Online' : state === 'down' ? 'Offline' : 'Connecting…'}
      </span>
      <span className="sm:hidden">{state === 'ok' ? 'Online' : state === 'down' ? 'Offline' : '…'}</span>
    </span>
  );
}

function SidebarNav({ urgentCount, totalAlerts, onNavigate, showClose, user, onLogout }) {
  return (
    <div className="flex h-full flex-col bg-navy-900 text-white">
      <div className="flex items-center justify-between px-5 pb-4 pt-6">
        <Logo light />
        {showClose && (
          <button
            type="button"
            onClick={onNavigate}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-white/10 hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X size={18} />
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[0.22em] text-slate-400">
          Navigation
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onNavigate}
              className={({ isActive }) =>
                cx(
                  'group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition-all duration-150',
                  isActive
                    ? 'bg-electric-500 text-white shadow-electric'
                    : 'text-slate-300 hover:bg-navy-800 hover:text-white',
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon size={18} strokeWidth={2.2} className="shrink-0" />
                  <span className="flex-1">{item.label}</span>
                  {item.alertBadge && urgentCount > 0 && (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold leading-none text-white shadow">
                      {urgentCount}
                    </span>
                  )}
                  {item.alertBadge && urgentCount === 0 && totalAlerts > 0 && (
                    <span
                      className={cx(
                        'rounded-full px-2 py-0.5 text-[10px] font-extrabold leading-none',
                        isActive ? 'bg-white/20 text-white' : 'bg-white/10 text-slate-300',
                      )}
                    >
                      {totalAlerts}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="space-y-3 p-4">
        <div className="rounded-2xl border border-white/10 bg-navy-800/80 p-4">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-electric-400">
            Tyre Care Tip
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
            Check cold pressure monthly and inspect tread depth before highway trips.
          </p>
          <Link
            to="/guide"
            onClick={onNavigate}
            className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-white transition hover:gap-2 hover:text-electric-400"
          >
            Open care guide <ArrowRight size={13} />
          </Link>
        </div>

        {user && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-white/10 bg-navy-950/60 px-3 py-2.5">
            <Link
              to="/profile"
              onClick={onNavigate}
              className="flex min-w-0 flex-1 items-center gap-2.5 rounded-lg transition hover:opacity-85"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-electric-500 text-xs font-extrabold text-white">
                {initials(user.name) || 'U'}
              </span>
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-white">{user.name}</p>
                <p className="truncate text-[11px] text-slate-400">{user.email}</p>
              </div>
            </Link>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
              aria-label="Sign out"
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AppLayout() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const { user, logout } = useAuth();

  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname, location.search]);

  const { data: alerts } = useFetch(api.alerts, [location.pathname]);
  const totalAlerts = alerts?.length || 0;
  const urgentCount = (alerts || []).filter(
    (a) => a.severity === 'critical' || a.severity === 'high',
  ).length;

  const todayLabel = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const mobileBarItems = NAV_ITEMS.filter((i) => !i.desktopOnlyMobileBar);

  return (
    <div className="min-h-screen bg-[#F4F7FB]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[260px] border-r border-navy-800 bg-navy-900 lg:block">
        <SidebarNav urgentCount={urgentCount} totalAlerts={totalAlerts} user={user} onLogout={logout} />
      </aside>

      {/* Mobile & Tablet drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-[80] lg:hidden">
          <div
            className="absolute inset-0 bg-navy-950/60 backdrop-blur-[2px] animate-fade-in"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-navy-900 shadow-pop animate-slide-left">
            <SidebarNav
              urgentCount={urgentCount}
              totalAlerts={totalAlerts}
              onNavigate={() => setDrawerOpen(false)}
              showClose
              user={user}
              onLogout={logout}
            />
          </aside>
        </div>
      )}

      <div className="flex min-h-screen flex-col pb-16 md:pb-0 lg:pl-[260px]">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 w-full max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-navy-900 shadow-sm transition hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <div className="lg:hidden">
              <Logo compact />
            </div>
            <p className="hidden items-center gap-2 text-sm font-medium text-slate-500 lg:flex">
              {todayLabel}
            </p>
            <div className="ml-auto flex items-center gap-2.5">
              <HealthPill />
              <Link to="/services?new=1">
                <Button size="sm" variant="primary">
                  <Plus size={15} strokeWidth={2.6} />
                  <span className="hidden sm:inline">Log service</span>
                  <span className="sm:hidden">Log</span>
                </Button>
              </Link>
              <Button size="sm" variant="secondary" onClick={logout} title="Sign out">
                <LogOut size={15} />
                <span className="hidden md:inline">Sign out</span>
              </Button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>

        <footer className="hidden border-t border-slate-200/70 bg-white/70 md:block">
          <div className="mx-auto flex w-full max-w-[1440px] flex-col items-center justify-between gap-1.5 px-4 py-4 text-center text-xs text-slate-400 sm:flex-row sm:px-6 sm:text-left lg:px-8">
            <p className="font-semibold text-navy-900">
              TyreTrack <span className="font-normal text-slate-500">· Automotive Fleet &amp; Tyre Care</span>
            </p>
            <p>Drive safe — inspect tread &amp; cold pressure regularly.</p>
          </div>
        </footer>
      </div>

      {/* Mobile bottom navigation bar */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md md:hidden"
      >
        <div className="grid grid-cols-5">
          {mobileBarItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cx(
                    'relative flex flex-col items-center justify-center gap-1 py-2 text-[11px] font-semibold transition-colors',
                    isActive ? 'text-electric-500' : 'text-slate-500 hover:text-navy-900',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <div className="relative">
                      <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
                      {item.alertBadge && urgentCount > 0 && (
                        <span className="absolute -right-2 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-extrabold text-white">
                          {urgentCount}
                        </span>
                      )}
                    </div>
                    <span>{item.shortLabel || item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

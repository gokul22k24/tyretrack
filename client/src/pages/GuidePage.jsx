import { BookOpen, ShieldCheck, Gauge, RefreshCw, Calendar, Wrench } from 'lucide-react';
import { PageHeader, Card, CardHeader, Badge } from '../components/ui.jsx';

const TREAD_ZONES = [
  {
    range: '≥ 5.0 mm',
    label: 'Good',
    tone: 'emerald',
    desc: 'Healthy wet-weather grip and braking performance. Inspect monthly.',
  },
  {
    range: '3.0 – 4.9 mm',
    label: 'Monitor',
    tone: 'amber',
    desc: 'Wet stopping distance begins to lengthen. Plan rotation and budget for replacements.',
  },
  {
    range: '1.7 – 2.9 mm',
    label: 'Replace Soon',
    tone: 'orange',
    desc: 'High hydroplaning risk in heavy rain. Schedule replacement within ~1,000 km.',
  },
  {
    range: '≤ 1.6 mm',
    label: 'Legal Limit',
    tone: 'rose',
    desc: 'At or below the legal minimum tread depth. Unsafe for road use — replace immediately.',
  },
];

export default function GuidePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        icon={BookOpen}
        title="Tyre Care Guide"
        subtitle="Best practices for tread safety, cold inflation pressure, rotation, and age inspection"
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            icon={ShieldCheck}
            title="Tread Depth Safety Zones"
            subtitle="Measure across inner, centre, and outer grooves"
          />
          <div className="divide-y divide-slate-100">
            {TREAD_ZONES.map((z) => (
              <div key={z.label} className="flex items-start justify-between gap-4 px-5 py-4">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge tone={z.tone}>{z.label}</Badge>
                    <span className="font-mono text-xs font-bold text-slate-700">{z.range}</span>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{z.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            icon={Gauge}
            title="Cold Pressure Rules"
            subtitle="Correct inflation improves grip, fuel economy, and tread life"
          />
          <div className="space-y-4 p-5 text-sm leading-relaxed text-slate-600">
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="font-bold text-slate-900">1. Always measure cold</p>
              <p className="mt-1">
                Check pressure before driving or at least 3 hours after parking. Driving heats air inside
                the tyre and raises readings by 3–5 psi.
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="font-bold text-slate-900">2. Watch for temperature drops</p>
              <p className="mt-1">
                Tyre pressure drops roughly 1 psi for every 5–6 °C drop in ambient temperature.
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4">
              <p className="font-bold text-slate-900">3. Don&apos;t forget the spare</p>
              <p className="mt-1">
                Check your spare tyre every 2–3 months. Compact spares typically require 60 psi.
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            icon={RefreshCw}
            title="Rotation & Alignment"
            subtitle="Even out front-to-rear wear every 8,000–10,000 km"
          />
          <div className="space-y-3 p-5 text-sm leading-relaxed text-slate-600">
            <p>
              <strong className="text-slate-900">Front-Wheel Drive (FWD):</strong> Move front tyres
              straight to the rear; cross rear tyres to the front (RL → FR, RR → FL).
            </p>
            <p>
              <strong className="text-slate-900">Rear / All-Wheel Drive (RWD / AWD):</strong> Move rear
              tyres straight to the front; cross front tyres to the rear (or use X-pattern for AWD).
            </p>
            <p>
              <strong className="text-slate-900">Directional tyres:</strong> Rotate front-to-back on the
              same side only so the tread arrow continues pointing forward.
            </p>
          </div>
        </Card>

        <Card>
          <CardHeader
            icon={Calendar}
            title="Reading the DOT Age Code"
            subtitle="Rubber degrades with time even if tread looks deep"
          />
          <div className="space-y-3 p-5 text-sm leading-relaxed text-slate-600">
            <p>
              Look for the 4-digit code at the end of the DOT stamp on the sidewall — for example,{' '}
              <span className="rounded bg-navy-900 px-2 py-0.5 font-mono text-xs font-bold text-electric-400">
                0522
              </span>
              .
            </p>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>
                The first two digits (<strong className="text-slate-900">05</strong>) are the week of
                manufacture (Week 5).
              </li>
              <li>
                The last two digits (<strong className="text-slate-900">22</strong>) are the year (2022).
              </li>
              <li>
                Inspect tyres closely after <strong className="text-slate-900">5 years</strong> and replace
                by <strong className="text-slate-900">6–8 years</strong> regardless of remaining tread.
              </li>
            </ul>
            <div className="flex items-center gap-2 rounded-xl bg-blue-50 p-3 text-xs font-semibold text-navy-900">
              <Wrench size={15} className="shrink-0 text-electric-500" />
              TyreTrack automatically flags tyres older than 6 years in your Alerts view.
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

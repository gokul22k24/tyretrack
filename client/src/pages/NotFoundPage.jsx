import { Link } from 'react-router-dom';
import { Compass, Home } from 'lucide-react';
import { Button } from '../components/ui.jsx';
import { TyreMark } from '../components/Logo.jsx';

export default function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="relative">
        <TyreMark size={96} />
        <span className="absolute -right-3 -top-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-electric-500 text-white shadow-pop">
          <Compass size={20} />
        </span>
      </div>
      <p className="mt-8 text-6xl font-black tracking-tight text-slate-900">404</p>
      <h1 className="mt-2 text-xl font-bold text-slate-700">This route took a wrong turn</h1>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-slate-500">
        The page you are looking for does not exist or may have been moved. Head back to the dashboard to
        keep tracking your tyres.
      </p>
      <Link to="/" className="mt-7">
        <Button size="lg">
          <Home size={17} /> Back to dashboard
        </Button>
      </Link>
    </div>
  );
}

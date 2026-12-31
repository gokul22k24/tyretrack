import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ArrowRight, ShieldCheck } from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { Button, Field } from '../components/ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useToast } from '../components/Toast.jsx';
import { cx } from '../lib/utils.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/';

  const validate = () => {
    const e = {};
    if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address';
    if (!password) e.password = 'Password is required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      await login({ email: email.trim(), password });
      toast.success('Welcome back to TyreTrack');
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 px-4 py-10 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <div className="mb-7 flex flex-col items-center text-center">
          <Logo light />
          <p className="mt-3 text-sm text-slate-300">
            Sign in to manage your vehicles, tyres, and service alerts
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white p-6 shadow-pop sm:p-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-navy-900">Sign in</h1>
              <p className="mt-0.5 text-xs text-slate-500">Protected by JWT authentication</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-50 text-electric-500">
              <ShieldCheck size={20} />
            </span>
          </div>

          {serverError && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Field label="Email address" required error={errors.email}>
              <div className="relative">
                <Mail
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="email"
                  autoComplete="email"
                  className={cx('input pl-10', errors.email && 'input-error')}
                  placeholder="driver@fleet.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </Field>

            <Field label="Password" required error={errors.password}>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={cx('input pl-10 pr-10', errors.password && 'input-error')}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </Field>

            <div className="flex items-center justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-bold text-electric-500 hover:text-electric-600"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              Sign in <ArrowRight size={16} />
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            New to TyreTrack?{' '}
            <Link to="/register" className="font-bold text-electric-500 hover:text-electric-600">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

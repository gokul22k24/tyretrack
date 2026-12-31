import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, User, ArrowRight, CheckCircle2 } from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { Button, Field } from '../components/ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useToast } from '../components/Toast.jsx';
import { cx } from '../lib/utils.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const hasLen = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);

  const validate = () => {
    const e = {};
    if (name.trim().length < 2) e.name = 'Full name must be at least 2 characters';
    if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address';
    if (!hasLen || !hasLetter || !hasNumber) {
      e.password = 'Use 8+ characters with at least one letter and one number';
    }
    if (confirm !== password) e.confirm = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (!validate()) return;
    setSubmitting(true);
    try {
      await register({ name: name.trim(), email: email.trim(), password });
      toast.success('Account created! Welcome to TyreTrack');
      navigate('/', { replace: true });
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
            Create your fleet account to track tyre wear, pressure &amp; maintenance
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white p-6 shadow-pop sm:p-8">
          <h1 className="text-xl font-extrabold tracking-tight text-navy-900">Create account</h1>
          <p className="mt-0.5 mb-6 text-xs text-slate-500">
            Get started in under a minute
          </p>

          {serverError && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Field label="Full name" required error={errors.name}>
              <div className="relative">
                <User
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type="text"
                  autoComplete="name"
                  className={cx('input pl-10', errors.name && 'input-error')}
                  placeholder="Alex Morgan"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
            </Field>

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
                  autoComplete="new-password"
                  className={cx('input pl-10 pr-10', errors.password && 'input-error')}
                  placeholder="Create a strong password"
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
              <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-medium">
                <span className={cx('inline-flex items-center gap-1', hasLen ? 'text-emerald-600' : 'text-slate-400')}>
                  <CheckCircle2 size={12} /> 8+ characters
                </span>
                <span className={cx('inline-flex items-center gap-1', hasLetter ? 'text-emerald-600' : 'text-slate-400')}>
                  <CheckCircle2 size={12} /> 1 letter
                </span>
                <span className={cx('inline-flex items-center gap-1', hasNumber ? 'text-emerald-600' : 'text-slate-400')}>
                  <CheckCircle2 size={12} /> 1 number
                </span>
              </div>
            </Field>

            <Field label="Confirm password" required error={errors.confirm}>
              <div className="relative">
                <Lock
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  className={cx('input pl-10', errors.confirm && 'input-error')}
                  placeholder="Re-enter password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
            </Field>

            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              Create account <ArrowRight size={16} />
            </Button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-500">
            Already have an account?{' '}
            <Link to="/login" className="font-bold text-electric-500 hover:text-electric-600">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

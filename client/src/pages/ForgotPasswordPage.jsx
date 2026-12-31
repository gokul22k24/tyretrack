import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, KeyRound, ArrowLeft, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { Logo } from '../components/Logo.jsx';
import { Button, Field } from '../components/ui.jsx';
import { api } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import { cx } from '../lib/utils.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const navigate = useNavigate();
  const toast = useToast();

  const [step, setStep] = useState(1); // 1: request code, 2: reset password
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [devCodeHint, setDevCodeHint] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleRequestCode = async (ev) => {
    ev.preventDefault();
    setServerError('');
    if (!EMAIL_RE.test(email.trim())) {
      setErrors({ email: 'Enter a valid email address' });
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const res = await api.auth.forgotPassword({ email: email.trim() });
      if (res?.data?.resetCode) {
        setDevCodeHint(res.data.resetCode);
        setCode(res.data.resetCode);
      }
      toast.success('Reset code generated (valid for 15 minutes)');
      setStep(2);
    } catch (err) {
      setServerError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (ev) => {
    ev.preventDefault();
    setServerError('');
    const e = {};
    if (!code.trim()) e.code = 'Enter your reset code';
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      e.newPassword = 'Use 8+ characters with at least one letter and one number';
    }
    if (confirm !== newPassword) e.confirm = 'Passwords do not match';
    setErrors(e);
    if (Object.keys(e).length > 0) return;

    setSubmitting(true);
    try {
      await api.auth.resetPassword({
        email: email.trim(),
        code: code.trim(),
        newPassword,
      });
      toast.success('Password reset successfully. Please sign in.');
      navigate('/login', { replace: true });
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
            Reset your account password securely
          </p>
        </div>

        <div className="rounded-3xl border border-white/10 bg-white p-6 shadow-pop sm:p-8">
          <Link
            to="/login"
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-navy-900"
          >
            <ArrowLeft size={14} /> Back to sign in
          </Link>

          <h1 className="text-xl font-extrabold tracking-tight text-navy-900">
            {step === 1 ? 'Forgot password' : 'Set a new password'}
          </h1>
          <p className="mt-0.5 mb-5 text-xs text-slate-500">
            {step === 1
              ? 'Enter your registered email to receive a 6-character reset code.'
              : `Enter the reset code for ${email} and choose a new password.`}
          </p>

          {devCodeHint && step === 2 && (
            <div className="mb-4 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs text-navy-900">
              <span className="font-bold text-electric-600">Dev reset code:</span>{' '}
              <span className="font-mono font-extrabold tracking-wider">{devCodeHint}</span>
            </div>
          )}

          {serverError && (
            <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {serverError}
            </div>
          )}

          {step === 1 ? (
            <form onSubmit={handleRequestCode} noValidate className="space-y-4">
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
              <Button type="submit" size="lg" className="w-full" loading={submitting}>
                Send reset code <ArrowRight size={16} />
              </Button>
            </form>
          ) : (
            <form onSubmit={handleReset} noValidate className="space-y-4">
              <Field label="Reset code" required error={errors.code}>
                <div className="relative">
                  <KeyRound
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    className={cx('input pl-10 font-mono uppercase tracking-widest', errors.code && 'input-error')}
                    placeholder="A1B2C3"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </div>
              </Field>

              <Field label="New password" required error={errors.newPassword}>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className={cx('input pl-10 pr-10', errors.newPassword && 'input-error')}
                    placeholder="8+ chars, letter & number"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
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

              <Field label="Confirm new password" required error={errors.confirm}>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className={cx('input pl-10', errors.confirm && 'input-error')}
                    placeholder="Re-enter new password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                  />
                </div>
              </Field>

              <div className="flex gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="lg"
                  onClick={() => setStep(1)}
                  disabled={submitting}
                >
                  Back
                </Button>
                <Button type="submit" size="lg" className="flex-1" loading={submitting}>
                  Reset password
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

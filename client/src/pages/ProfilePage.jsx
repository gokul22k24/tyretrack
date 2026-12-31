import { useEffect, useState } from 'react';
import {
  UserCog,
  User,
  Mail,
  Phone,
  Sliders,
  Lock,
  Save,
  Eye,
  EyeOff,
  CheckCircle2,
} from 'lucide-react';
import { PageHeader, Card, CardHeader, Button, Field, Badge } from '../components/ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { useToast } from '../components/Toast.jsx';
import { cx, formatDate, initials } from '../lib/utils.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[+\d\s\-()]{6,25}$/;

export default function ProfilePage() {
  const { user, updateProfile } = useAuth();
  const toast = useToast();

  // Profile & Account Settings state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [distanceUnit, setDistanceUnit] = useState('km');
  const [pressureUnit, setPressureUnit] = useState('psi');
  const [emailAlerts, setEmailAlerts] = useState(true);
  const [rotationReminders, setRotationReminders] = useState(true);
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [pwdErrors, setPwdErrors] = useState({});
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName(user.name || '');
    setEmail(user.email || '');
    setPhone(user.phone || '');
    setDistanceUnit(user.distance_unit || 'km');
    setPressureUnit(user.pressure_unit || 'psi');
    setEmailAlerts(user.email_alerts ?? true);
    setRotationReminders(user.rotation_reminders ?? true);
  }, [user]);

  const validateProfile = () => {
    const e = {};
    if (name.trim().length < 2) e.name = 'Full name must be at least 2 characters';
    if (!EMAIL_RE.test(email.trim())) e.email = 'Enter a valid email address';
    if (phone.trim() && !PHONE_RE.test(phone.trim())) {
      e.phone = 'Enter a valid phone number (6–25 digits/symbols)';
    }
    setProfileErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSaveProfile = async (ev) => {
    ev.preventDefault();
    if (!validateProfile()) return;
    setSavingProfile(true);
    try {
      await updateProfile({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        distance_unit: distanceUnit,
        pressure_unit: pressureUnit,
        email_alerts: emailAlerts,
        rotation_reminders: rotationReminders,
      });
      toast.success('Profile & account settings saved to MySQL');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (ev) => {
    ev.preventDefault();
    const e = {};
    if (!currentPassword) e.currentPassword = 'Enter your current password';
    if (newPassword.length < 8 || !/[A-Za-z]/.test(newPassword) || !/\d/.test(newPassword)) {
      e.newPassword = 'Use 8+ characters with at least one letter and one number';
    }
    if (confirmPassword !== newPassword) e.confirmPassword = 'Passwords do not match';
    setPwdErrors(e);
    if (Object.keys(e).length > 0) return;

    setSavingPwd(true);
    try {
      await api.auth.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast.success('Password updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPwd(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={UserCog}
        title="Profile & Account Settings"
        subtitle="Manage your personal details, measurement units, and alert preferences"
      />

      {/* Profile Header Summary */}
      <Card className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-900 text-lg font-black text-electric-400 shadow-sm">
              {initials(user?.name) || 'U'}
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-extrabold text-navy-900">{user?.name}</h2>
                <Badge tone="amber">{user?.role || 'owner'}</Badge>
              </div>
              <p className="mt-0.5 text-sm text-slate-500">
                {user?.email}
                {user?.phone ? ` · ${user.phone}` : ''}
              </p>
            </div>
          </div>
          <p className="text-xs font-semibold text-slate-400">
            Member since {formatDate(user?.created_at)}
          </p>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Editable Profile + Account Settings */}
        <form onSubmit={handleSaveProfile} className="space-y-6 lg:col-span-7" noValidate>
          <Card>
            <CardHeader
              icon={User}
              title="Personal Information"
              subtitle="Update your name, email address, and contact phone"
            />
            <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2 sm:p-6">
              <Field label="Full name" required error={profileErrors.name} className="sm:col-span-2">
                <div className="relative">
                  <User
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    className={cx('input pl-10', profileErrors.name && 'input-error')}
                    placeholder="Alex Morgan"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </Field>

              <Field label="Email address" required error={profileErrors.email}>
                <div className="relative">
                  <Mail
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="email"
                    className={cx('input pl-10', profileErrors.email && 'input-error')}
                    placeholder="driver@fleet.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </Field>

              <Field label="Phone number" error={profileErrors.phone} hint="Optional">
                <div className="relative">
                  <Phone
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="tel"
                    className={cx('input pl-10', profileErrors.phone && 'input-error')}
                    placeholder="+91 98765 43210"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader
              icon={Sliders}
              title="Account Settings"
              subtitle="Choose preferred units and notification preferences"
            />
            <div className="space-y-5 p-5 sm:p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Distance unit">
                  <select
                    className="input"
                    value={distanceUnit}
                    onChange={(e) => setDistanceUnit(e.target.value)}
                  >
                    <option value="km">Kilometres (km)</option>
                    <option value="mi">Miles (mi)</option>
                  </select>
                </Field>
                <Field label="Pressure unit">
                  <select
                    className="input"
                    value={pressureUnit}
                    onChange={(e) => setPressureUnit(e.target.value)}
                  >
                    <option value="psi">PSI (lb/in²)</option>
                    <option value="bar">Bar</option>
                    <option value="kpa">kPa</option>
                  </select>
                </Field>
              </div>

              <div className="space-y-3">
                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3.5">
                  <div>
                    <p className="text-sm font-bold text-navy-900">Tread &amp; pressure alerts</p>
                    <p className="text-xs text-slate-500">
                      Highlight tyres approaching legal tread depth or pressure drift
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    className="h-5 w-5 rounded border-slate-300 text-electric-500 focus:ring-electric-500/40"
                    checked={emailAlerts}
                    onChange={(e) => setEmailAlerts(e.target.checked)}
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3.5">
                  <div>
                    <p className="text-sm font-bold text-navy-900">Rotation interval reminders</p>
                    <p className="text-xs text-slate-500">
                      Notify when a vehicle exceeds its scheduled rotation distance
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    className="h-5 w-5 rounded border-slate-300 text-electric-500 focus:ring-electric-500/40"
                    checked={rotationReminders}
                    onChange={(e) => setRotationReminders(e.target.checked)}
                  />
                </label>
              </div>

              <div className="flex justify-end pt-1">
                <Button type="submit" size="lg" loading={savingProfile}>
                  <Save size={16} /> Save changes
                </Button>
              </div>
            </div>
          </Card>
        </form>

        {/* Change Password */}
        <div className="lg:col-span-5">
          <Card>
            <CardHeader
              icon={Lock}
              title="Security & Password"
              subtitle="Update your account password"
            />
            <form onSubmit={handleChangePassword} noValidate className="space-y-4 p-5 sm:p-6">
              <Field label="Current password" required error={pwdErrors.currentPassword}>
                <div className="relative">
                  <Lock
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type={showPasswords ? 'text' : 'password'}
                    className={cx('input pl-10 pr-10', pwdErrors.currentPassword && 'input-error')}
                    placeholder="Enter current password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords((s) => !s)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-navy-900"
                    aria-label={showPasswords ? 'Hide passwords' : 'Show passwords'}
                  >
                    {showPasswords ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </Field>

              <Field label="New password" required error={pwdErrors.newPassword}>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  className={cx('input', pwdErrors.newPassword && 'input-error')}
                  placeholder="8+ chars, letter & number"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
                <div className="mt-2 flex flex-wrap gap-3 text-[11px] font-medium">
                  <span
                    className={cx(
                      'inline-flex items-center gap-1',
                      newPassword.length >= 8 ? 'text-emerald-600' : 'text-slate-400',
                    )}
                  >
                    <CheckCircle2 size={12} /> 8+ chars
                  </span>
                  <span
                    className={cx(
                      'inline-flex items-center gap-1',
                      /[A-Za-z]/.test(newPassword) ? 'text-emerald-600' : 'text-slate-400',
                    )}
                  >
                    <CheckCircle2 size={12} /> 1 letter
                  </span>
                  <span
                    className={cx(
                      'inline-flex items-center gap-1',
                      /\d/.test(newPassword) ? 'text-emerald-600' : 'text-slate-400',
                    )}
                  >
                    <CheckCircle2 size={12} /> 1 number
                  </span>
                </div>
              </Field>

              <Field label="Confirm new password" required error={pwdErrors.confirmPassword}>
                <input
                  type={showPasswords ? 'text' : 'password'}
                  className={cx('input', pwdErrors.confirmPassword && 'input-error')}
                  placeholder="Re-enter new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </Field>

              <Button type="submit" variant="dark" className="w-full" loading={savingPwd}>
                Update password
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}

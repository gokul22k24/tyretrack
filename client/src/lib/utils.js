// Tiny className combiner (filters falsy values).
export function cx(...parts) {
  return parts.filter(Boolean).join(' ');
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

// Parse a MySQL DATE / TIMESTAMP string as a local date without TZ shifts.
export function parseDate(value) {
  if (!value) return null;
  if (value instanceof Date) return value;
  const str = String(value);
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    const [y, m, d] = str.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(str.replace(' ', 'T'));
}

export function formatDate(value, opts = { day: '2-digit', month: 'short', year: 'numeric' }) {
  const d = parseDate(value);
  if (!d || Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-GB', opts);
}

export function formatDateTime(value) {
  const d = parseDate(value);
  if (!d || Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export function currency(value) {
  const n = Number(value || 0);
  return inr.format(Number.isFinite(n) ? n : 0);
}

export function formatNumber(value) {
  return Number(value || 0).toLocaleString('en-IN');
}

export function initials(name = '') {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('');
}

// Health score -> semantic tone used by bars / rings / badges.
export function healthTone(score) {
  if (score === null || score === undefined) return 'slate';
  if (score >= 75) return 'emerald';
  if (score >= 50) return 'amber';
  if (score >= 30) return 'orange';
  return 'rose';
}

// Tread depth -> tone.
export function treadTone(mm) {
  const v = Number(mm || 0);
  if (v < 1.6) return 'rose';
  if (v < 3) return 'rose';
  if (v < 4) return 'orange';
  if (v < 5) return 'amber';
  return 'emerald';
}

export function toDateInputValue(value) {
  const d = parseDate(value);
  if (!d) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

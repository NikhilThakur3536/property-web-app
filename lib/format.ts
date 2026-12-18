// Shared display formatters so every module renders values the same way.

export function formatCurrency(value: number | string | null | undefined, currency = 'AED'): string {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n)) return `${currency} 0`;
  return `${currency} ${new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n)}`;
}

export function formatDate(value: string | number | Date | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(d);
}

// Formats UAE numbers as "+971 50 123 4567"; anything unrecognised is returned as-is.
export function formatPhone(value: string | null | undefined): string {
  if (!value) return '—';
  const digits = String(value).replace(/\D/g, '');
  const m = digits.match(/^971(\d{2})(\d{3})(\d{4})$/);
  return m ? `+971 ${m[1]} ${m[2]} ${m[3]}` : String(value);
}

// "PENDING_VERIFICATION" -> "Pending Verification"
export function enumLabel(value: string | null | undefined): string {
  if (!value) return '—';
  return String(value)
    .toLowerCase()
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

// Normalises a UAE mobile number to E.164 (+971XXXXXXXXX); other numbers are returned trimmed.
export function normalizePhone(value: string | null | undefined): string {
  const raw = String(value ?? '').trim();
  const digits = raw.replace(/\D/g, '');
  if (raw.startsWith('+')) return `+${digits}`;
  if (digits.startsWith('00971')) return `+${digits.slice(2)}`;
  if (digits.startsWith('971')) return `+${digits}`;
  if (/^0?5\d{8}$/.test(digits)) return `+971${digits.replace(/^0/, '')}`;
  return raw;
}

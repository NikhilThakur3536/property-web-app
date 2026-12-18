'use client';

import { TopbarActions, usePageTitle } from '@/components/DashBoardLayout/PageTitle';
import React, { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '@/redux/store';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from '@/components/ui/pagination';
import { Loader2 } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { rentRequest } from '@/redux/actions/domain/rent';

export type Lang = 'en' | 'ar';

export function useLang(): Lang {
  return useSelector((state: RootState) => (state.language?.code || 'en') as Lang);
}

/** Domain admin vs building manager (axiosInstance picks the URL prefix the same way). */
export function useIsAdmin(): boolean {
  const [admin, setAdmin] = useState(true);
  useEffect(() => {
    setAdmin((localStorage.getItem('userRole') || 'admin') !== 'buildingManager');
  }, []);
  return admin;
}

/**
 * Dispatches a thunk, toasts the result, and resolves to { ok, data }.
 */
export function useRun() {
  const dispatch = useDispatch<AppDispatch>();
  return useCallback(
    async <T = any,>(action: any, success?: string): Promise<{ ok: boolean; data?: T }> => {
      const r: any = await dispatch(action);
      if (r?.meta?.requestStatus === 'fulfilled') {
        if (success) toast.success(success);
        return { ok: true, data: r.payload as T };
      }
      toast.error(r?.payload || r?.error?.message || 'Request failed');
      return { ok: false };
    },
    [dispatch]
  );
}

export function tr(v: any, lang: Lang = 'en'): string {
  if (!v) return '';
  if (typeof v === 'string') return v;
  return v[lang] || v.en || v.ar || '';
}

export function personName(p: any, lang: Lang = 'en'): string {
  if (!p) return '—';
  const full = `${tr(p.firstName, lang)} ${tr(p.lastName, lang)}`.trim();
  return full || tr(p.name, lang) || p.email || '—';
}

export function unitName(p: any, lang: Lang = 'en', fallbackId?: string): string {
  if (!p) return fallbackId ? `Unit ${fallbackId.slice(0, 8)}` : '—';
  return tr(p.name, lang) || p.unitNumber || (p.id ? `Unit ${String(p.id).slice(0, 8)}` : '—');
}

export function money(n: any, currency = 'AED'): string {
  let v = Number(n ?? 0);
  if (Number.isNaN(v)) return '—';
  v = Math.round(v * 100) / 100 + 0; // avoid "-0.00"
  return `${currency} ${v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function fmtDate(d: any, withTime = false): string {
  if (!d) return '—';
  const date = new Date(d);
  if (Number.isNaN(date.getTime())) return String(d);
  return format(date, withTime ? 'dd MMM yyyy, HH:mm' : 'dd MMM yyyy');
}

export function humanize(s?: string | null): string {
  if (!s) return '—';
  const t = s.replace(/[_-]+/g, ' ').toLowerCase();
  const cased = t.charAt(0).toUpperCase() + t.slice(1);
  return cased.replace(/\b(upi|vat|aed|id|cheque no)\b/gi, (m) => m.toUpperCase());
}

export const today = () => new Date().toISOString().slice(0, 10);

export function invoiceBalance(inv: any): number {
  if (inv?.balanceDue != null) return Number(inv.balanceDue);
  return Math.max(0, Number(inv?.totalAmount ?? 0) - Number(inv?.amountPaid ?? 0));
}

const COLORS: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-700',
  ACTIVE: 'bg-emerald-100 text-emerald-700',
  ON_HOLD: 'bg-amber-100 text-amber-700',
  TERMINATED: 'bg-red-100 text-red-700',
  ENDED: 'bg-gray-200 text-gray-700',
  UPCOMING: 'bg-sky-100 text-sky-700',
  DUE: 'bg-blue-100 text-blue-700',
  OVERDUE: 'bg-red-100 text-red-700',
  PARTIALLY_PAID: 'bg-amber-100 text-amber-700',
  PAID: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-gray-200 text-gray-600',
  WAIVED: 'bg-purple-100 text-purple-700',
  PENDING: 'bg-amber-100 text-amber-700',
  PENDING_VERIFICATION: 'bg-amber-100 text-amber-700',
  COMPLETED: 'bg-emerald-100 text-emerald-700',
  FAILED: 'bg-red-100 text-red-700',
  REJECTED: 'bg-red-100 text-red-700',
  REFUNDED: 'bg-purple-100 text-purple-700',
  SENT_TO_TENANT: 'bg-sky-100 text-sky-700',
  TENANT_CONFIRMED: 'bg-emerald-100 text-emerald-700',
  TENANT_DISPUTED: 'bg-red-100 text-red-700',
  RESOLVED: 'bg-teal-100 text-teal-700',
  CLOSED: 'bg-gray-800 text-white',
  NEW: 'bg-emerald-100 text-emerald-700',
  GOOD: 'bg-emerald-100 text-emerald-700',
  FAIR: 'bg-amber-100 text-amber-700',
  POOR: 'bg-orange-100 text-orange-700',
  DAMAGED: 'bg-red-100 text-red-700',
  MISSING: 'bg-red-200 text-red-800',
  NOT_APPLICABLE: 'bg-gray-100 text-gray-600',
  ACCEPTED: 'bg-emerald-100 text-emerald-700',
  DISPUTED: 'bg-red-100 text-red-700',
};

export function StatusBadge({ status }: { status?: string | null }) {
  if (!status) return null;
  return <Badge className={cn('border-0', COLORS[status] || 'bg-gray-100 text-gray-700')}>{humanize(status)}</Badge>;
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = 'bg-blue-100 text-blue-700',
  loading,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  tone?: string;
  loading?: boolean;
}) {
  return (
    <Card className="border-0 shadow-sm py-0 gap-0">
      <CardContent className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-col min-w-0 gap-0.5">
          <span className="text-sm text-muted-foreground">{label}</span>
          <span className="text-xl font-bold leading-tight break-words tabular-nums">{loading ? <Skeleton className="h-8 w-28" /> : value}</span>
          {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
        </div>
        <div className={cn('p-2.5 rounded-xl shrink-0', tone)}>
          <Icon className="h-5 w-5" />
        </div>
      </CardContent>
    </Card>
  );
}

export function Field({ label, hint, className, children, required, error }: { label: string; hint?: string; className?: string; children: React.ReactNode; required?: boolean; error?: string }) {
  const autoId = React.useId();
  const only = React.Children.count(children) === 1 && React.isValidElement(children) ? (children as React.ReactElement<any>) : null;
  const controlId = (only?.props as any)?.id ?? autoId;
  const control = only && (only.props as any).id === undefined ? React.cloneElement(only, { id: controlId } as any) : children;
  return (
    <div className={cn('space-y-1.5', className)}>
      <Label htmlFor={controlId} className="text-sm">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </Label>
      {control}
      {error && <p className="text-xs text-red-500" role="alert">{error}</p>}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Native select styled like Input; simpler than Radix Select for dense forms. */
export function NativeSelect({
  value,
  onChange,
  options,
  placeholder,
  className,
  disabled,
  id,
}: {
  id?: string;
  value: string;
  onChange: (v: string) => void;
  options: ReadonlyArray<string | { value: string; label: string }>;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <select
      id={id}
      aria-label={id ? undefined : placeholder || 'Select'}
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        'h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50',
        className
      )}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {options.map((o) => {
        const opt = typeof o === 'string' ? { value: o, label: humanize(o) } : o;
        return (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        );
      })}
    </select>
  );
}

/**
 * Confirm dialog for state transitions. onConfirm returns false to stay open.
 */
export function ActionDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = 'Confirm',
  destructive,
  reasonLabel,
  reasonRequired,
  onConfirm,
  children,
  wide,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  confirmLabel?: string;
  destructive?: boolean;
  reasonLabel?: string;
  reasonRequired?: boolean;
  onConfirm: (reason: string) => Promise<boolean | void> | boolean | void;
  children?: React.ReactNode;
  wide?: boolean;
}) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState('');
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        if (!busy) onOpenChange(o);
        if (!o) {
          setReason('');
          setFailed('');
        }
      }}
    >
      <DialogContent className={cn('max-h-[90vh] max-w-[calc(100vw-2rem)] overflow-x-hidden overflow-y-auto', wide ? 'sm:max-w-3xl' : 'sm:max-w-md')}>
        <DialogHeader className="pr-8">
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <div className="space-y-4">
          {children}
          {failed && (
            <p role="alert" className="text-sm text-red-600">
              {failed}
            </p>
          )}
          {reasonLabel && (
            <Field label={reasonLabel}>
              <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={busy} onClick={() => onOpenChange(false)}>
            Close
          </Button>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            className={destructive ? '' : 'bg-emerald-600 hover:bg-emerald-700'}
            disabled={busy || (reasonRequired && !reason.trim())}
            onClick={async () => {
              setBusy(true);
              setFailed('');
              // capture the specific message the form raises so it also shows inside the dialog
              const origError = toast.error;
              let lastMsg = '';
              (toast as any).error = (m: any, ...a: any[]) => {
                lastMsg = typeof m === 'string' ? m : lastMsg;
                return (origError as any)(m, ...a);
              };
              try {
                const r = await onConfirm(reason.trim());
                setFailed(r === false ? lastMsg || 'Please complete the required fields and try again.' : '');
                if (r !== false) {
                  setReason('');
                  onOpenChange(false);
                }
              } finally {
                (toast as any).error = origError;
                setBusy(false);
              }
            }}
          >
            {busy && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function Pager({ page, total, perPage, onChange }: { page: number; total: number; perPage: number; onChange: (p: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  if (pages <= 1) return null;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter((p) => p === 1 || p === pages || Math.abs(p - page) <= 2);
  return (
    <Pagination className="pt-4">
      <PaginationContent>
        <PaginationItem>
          <PaginationPrevious
            href="#"
            onClick={(e) => {
              e.preventDefault();
              if (page > 1) onChange(page - 1);
            }}
            className={page === 1 ? 'pointer-events-none opacity-50' : ''}
          />
        </PaginationItem>
        {nums.map((p, idx) => (
          <PaginationItem key={p}>
            {idx > 0 && p - nums[idx - 1] > 1 && (
              p - nums[idx - 1] === 2 ? (
                <PaginationLink
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    onChange(p - 1);
                  }}
                >
                  {p - 1}
                </PaginationLink>
              ) : (
                <PaginationEllipsis />
              )
            )}
            <PaginationLink
              href="#"
              isActive={p === page}
              onClick={(e) => {
                e.preventDefault();
                onChange(p);
              }}
            >
              {p}
            </PaginationLink>
          </PaginationItem>
        ))}
        <PaginationItem>
          <PaginationNext
            href="#"
            onClick={(e) => {
              e.preventDefault();
              if (page < pages) onChange(page + 1);
            }}
            className={page === pages ? 'pointer-events-none opacity-50' : ''}
          />
        </PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

export function TableSkeleton({ cols, rows = 5 }: { cols: number; rows?: number }) {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <tr key={i}>
          {Array.from({ length: cols }).map((__, j) => (
            <td key={j} className="p-2">
              <Skeleton className="h-4 w-24" />
            </td>
          ))}
        </tr>
      ))}
    </>
  );
}

/* ---------------- Picker options (buildings, units, tenants) ---------------- */

type Opt = { value: string; label: string };

/**
 * Loads dropdown options straight from the list endpoints so the pickers
 * don't overwrite the building/property/tenant slices other pages use.
 */
export function useOptions(kind: 'building' | 'property' | 'tenant', filter?: { buildingId?: string }, enabled = true): Opt[] {
  const lang = useLang();
  const [rows, setRows] = useState<any[]>([]);
  const buildingId = filter?.buildingId;
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    rentRequest<any>('post', `/${kind}/list`, { limit: 500, offset: 0, ...(buildingId ? { buildingId } : {}) })
      .then((d) => live && setRows(Array.isArray(d) ? d : d?.rows ?? []))
      .catch(() => live && setRows([]));
    return () => {
      live = false;
    };
  }, [kind, buildingId, enabled]);
  return rows.map((r) => ({
    value: r.id,
    label: kind === 'tenant' ? `${personName(r, lang)}${r.email ? ` (${r.email})` : ''}` : kind === 'property' ? unitName(r, lang) : tr(r.name, lang) || r.id,
  }));
}

/** The title is shown in the top bar (e.g. a reference number on a detail page). */
export function PageHeader({ title, subtitle, actions, inTopbar }: { title: string; subtitle?: string; actions?: React.ReactNode; inTopbar?: boolean }) {
  usePageTitle(title, subtitle);
  // the title, subtitle and actions live in the top bar (actions fall back to an inline row on narrow screens)
  return (
    <>
      {actions &&
        (inTopbar ? (
          // detail pages carry several actions: keep them in a compact row in the page
          <div className="flex flex-wrap items-center justify-end gap-2">{actions}</div>
        ) : (
          <TopbarActions>{actions}</TopbarActions>
        ))}
    </>
  );
}

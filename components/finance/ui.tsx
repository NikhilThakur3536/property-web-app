'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { FlaskConical } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TableCell, TableRow } from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { humanize, NativeSelect } from '@/components/rent-inventory/shared';
import { lookups } from '@/lib/finance/api';

export { money, fmtDate, humanize, StatCard, PageHeader, Field, NativeSelect, ActionDialog, Pager, TableSkeleton } from '@/components/rent-inventory/shared';

/** Loads data from lib/finance/api.ts. setData lets pages apply demo actions locally. */
export function useQuery<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(fn, deps);
  const reload = useCallback(() => {
    let live = true;
    setLoading(true);
    load()
      .then((d) => live && setData(d))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [load]);
  useEffect(() => reload(), [reload]);
  return { data, setData, loading, reload };
}

/** Plain number with 2 decimals, for dense money columns where the currency is in the header. */
export const amt = (n: number | null | undefined) =>
  n == null || Number.isNaN(Number(n)) ? '—' : Number(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const pct = (n: number | null | undefined) => (n == null ? '—' : `${n}%`);

const COLORS: Record<string, string> = {
  DRAFT: 'bg-gray-100 text-gray-700',
  ACTIVE: 'bg-emerald-100 text-emerald-700',
  INACTIVE: 'bg-gray-100 text-gray-500',
  ENDED: 'bg-gray-200 text-gray-700',
  TERMINATED: 'bg-red-100 text-red-700',
  APPROVED: 'bg-blue-100 text-blue-700',
  PARTIALLY_PAID: 'bg-amber-100 text-amber-700',
  PAID: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-gray-200 text-gray-600',
  UPCOMING: 'bg-sky-100 text-sky-700',
  DUE: 'bg-blue-100 text-blue-700',
  OVERDUE: 'bg-red-100 text-red-700',
  WAIVED: 'bg-purple-100 text-purple-700',
  PENDING_VERIFICATION: 'bg-amber-100 text-amber-700',
  COMPLETED: 'bg-emerald-100 text-emerald-700',
  REJECTED: 'bg-red-100 text-red-700',
  REFUNDED: 'bg-purple-100 text-purple-700',
  POSTED: 'bg-emerald-100 text-emerald-700',
  REVERSED: 'bg-purple-100 text-purple-700',
  PENDING: 'bg-amber-100 text-amber-700',
  FAILED: 'bg-red-100 text-red-700',
  SKIPPED: 'bg-gray-100 text-gray-600',
  SENT: 'bg-emerald-100 text-emerald-700',
  OPEN: 'bg-emerald-100 text-emerald-700',
  CLOSED: 'bg-gray-800 text-white',
  HELD: 'bg-blue-100 text-blue-700',
  PARTIALLY_HELD: 'bg-amber-100 text-amber-700',
  SETTLED: 'bg-gray-200 text-gray-700',
  FORFEITED: 'bg-red-100 text-red-700',
  INCLUDED_IN_RENT: 'bg-emerald-100 text-emerald-700',
  SEPARATE_INVOICE: 'bg-blue-100 text-blue-700',
  THIRD_PARTY: 'bg-gray-100 text-gray-700',
  TENANT: 'bg-sky-100 text-sky-700',
  LANDLORD: 'bg-orange-100 text-orange-700',
  VENDOR: 'bg-violet-100 text-violet-700',
  DOMAIN: 'bg-gray-100 text-gray-700',
  SYSTEM: 'bg-slate-100 text-slate-700',
  MANUAL: 'bg-indigo-100 text-indigo-700',
};

export function FinBadge({ status, className }: { status?: string | null; className?: string }) {
  if (!status) return null;
  return <Badge className={cn('border-0 whitespace-nowrap', COLORS[status] || 'bg-gray-100 text-gray-700', className)}>{humanize(status)}</Badge>;
}

/** Shown on every page while the backend is not ready. */
export function DemoNotice({ text }: { text?: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">
      <FlaskConical className="h-4 w-4 mt-0.5 shrink-0" />
      <span>{text ?? 'Preview with sample data. Actions only change this screen until the backend APIs are connected.'}</span>
    </div>
  );
}

export function Panel({ title, actions, children, className, contentClassName }: { title?: React.ReactNode; actions?: React.ReactNode; children: React.ReactNode; className?: string; contentClassName?: string }) {
  return (
    <Card className={cn('border-0 shadow-sm', className)}>
      {(title || actions) && (
        <CardHeader className="flex flex-row items-center justify-between gap-2 space-y-0">
          {title && <CardTitle className="text-base">{title}</CardTitle>}
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </CardHeader>
      )}
      <CardContent className={cn('overflow-x-auto', contentClassName)}>{children}</CardContent>
    </Card>
  );
}

export function KV({ rows }: { rows: [React.ReactNode, React.ReactNode][] }) {
  return (
    <dl className="space-y-2 text-sm">
      {rows.map(([k, v], i) => (
        <div key={i} className="flex justify-between gap-4">
          <dt className="text-muted-foreground">{k}</dt>
          <dd className="text-right font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function EmptyRow({ cols, text = 'Nothing to show.' }: { cols: number; text?: string }) {
  return (
    <TableRow>
      <TableCell colSpan={cols} className="text-center text-muted-foreground py-8">
        {text}
      </TableCell>
    </TableRow>
  );
}

export function RowLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-medium text-emerald-700 hover:underline">
      {children}
    </Link>
  );
}

export function BuildingSelect({ value, onChange, className, placeholder = 'All buildings' }: { value: string; onChange: (v: string) => void; className?: string; placeholder?: string }) {
  return <NativeSelect value={value} onChange={onChange} options={lookups.buildings.map((b) => ({ value: b.id, label: b.name }))} placeholder={placeholder} className={cn('sm:w-52', className)} />;
}

export const ALLOCATION_METHOD_LABEL: Record<string, string> = {
  EQUAL: 'Equal per unit',
  AREA: 'By unit area',
  OCCUPIED_EQUAL: 'Occupied units only',
  NONE: 'Building only (no unit split)',
};

export const BILLING_MODE_LABEL: Record<string, string> = {
  INCLUDED_IN_RENT: 'Included in rent',
  SEPARATE_INVOICE: 'Separate invoice',
  THIRD_PARTY: 'Third party',
};

export const CALC_TYPE_LABEL: Record<string, string> = {
  FIXED_PER_UNIT: 'Fixed per unit',
  PER_AREA: 'Per sq ft',
  PERCENT_OF_RENT: '% of rent',
  COST_RECOVERY: 'Cost recovery',
};

export const thisMonth = () => lookups.today.slice(0, 7);
export const newId = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}`;

/** Collection category groups. */
export const GROUP_LABEL: Record<import('@/lib/finance/types').CollectionCategoryGroup, string> = {
  RENT: 'Rent',
  SERVICE_CHARGE: 'Service charge',
  UTILITY: 'Utility',
  TAX: 'Tax',
  PARKING: 'Parking',
  AMENITY: 'Amenity',
  COST_RECOVERY: 'Cost recovery',
  FEE: 'Fee',
  OTHER: 'Other',
};

'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Inbox, LayoutDashboard, FileSignature, Receipt, Wallet, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { TopbarActions, usePageTitle } from '@/components/DashBoardLayout/PageTitle';
import { humanize } from './shared';

const NAV = [
  { href: '/rent', label: 'Overview', icon: LayoutDashboard },
  { href: '/rent/agreements', label: 'Agreements', icon: FileSignature },
  { href: '/rent/invoices', label: 'Invoices', icon: Receipt },
  { href: '/rent/payments', label: 'Payments', icon: Wallet },
];

export type RentStat = { label: string; value: React.ReactNode; hint?: React.ReactNode; tone?: string; loading?: boolean };

/**
 * Page frame for the rent module. The section nav, the record count and the page actions share one row
 * (the top bar already shows the page name), and an optional stat strip fills the width below it.
 */
export function RentShell({ title, subtitle, actions, stats, children }: { title: string; subtitle?: string; actions?: React.ReactNode; stats?: RentStat[]; children: React.ReactNode }) {
  const pathname = usePathname();
  usePageTitle(title, subtitle);
  return (
    <div className="space-y-4 p-4 sm:p-5">
      <h1 className="sr-only">{title}</h1>
      <div className="flex flex-col gap-2 border-b lg:flex-row lg:items-end lg:justify-between">
        <nav aria-label="Rent sections" className="-mx-1 overflow-x-auto">
          <ul className="flex min-w-max gap-1 px-1">
            {NAV.map((n) => {
              const active = n.href === '/rent' ? pathname === '/rent' : pathname === n.href || pathname.startsWith(`${n.href}/`);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      '-mb-px flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-medium transition-colors',
                      active ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-muted-foreground hover:border-gray-300 hover:text-foreground'
                    )}
                  >
                    <n.icon className="h-4 w-4" />
                    {n.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        {actions && (
          <div className="pb-2 lg:hidden">
            <TopbarActions>{actions}</TopbarActions>
          </div>
        )}
      </div>
      {stats && stats.length > 0 && (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((st) => (
            <div key={st.label} className="rounded-lg border bg-white px-4 py-2.5">
              <div className="text-xs text-muted-foreground">{st.label}</div>
              <div className={cn('text-lg font-semibold tabular-nums leading-snug', st.tone)}>{st.loading ? <Skeleton className="mt-1 h-5 w-24" /> : st.value}</div>
              {st.hint && <div className="text-xs text-muted-foreground">{st.hint}</div>}
            </div>
          ))}
        </div>
      )}
      {children}
    </div>
  );
}

/** Card that holds a page's filters, with a clear-all button once any is set. */
export function FilterBar({ children, active, onClear, className }: { children: React.ReactNode; active?: boolean; onClear?: () => void; className?: string }) {
  return (
    <Card className="border shadow-none py-0 gap-0">
      <CardContent className={cn('flex flex-wrap items-center gap-3 p-3', className)}>
        {children}
        {active && onClear && (
          <Button variant="ghost" size="sm" className="ml-auto text-muted-foreground" onClick={onClear}>
            <X className="mr-1 h-4 w-4" /> Clear filters
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

/** One-tap status filter, like the status chips in Buildium and TenantCloud. */
export function StatusPills({ value, onChange, options, allLabel = 'All' }: { value: string; onChange: (v: string) => void; options: readonly string[]; allLabel?: string }) {
  const items = [{ value: '', label: allLabel }, ...options.map((o) => ({ value: o, label: humanize(o) }))];
  return (
    <div role="tablist" aria-label="Status" className="flex flex-wrap gap-1.5">
      {items.map((i) => (
        <button
          key={i.value || 'all'}
          role="tab"
          aria-selected={value === i.value}
          onClick={() => onChange(i.value)}
          className={cn(
            'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
            value === i.value ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-gray-200 bg-white text-gray-600 hover:border-emerald-300 hover:bg-emerald-50'
          )}
        >
          {i.label}
        </button>
      ))}
    </div>
  );
}

/** Headline number with an accent bar, optional progress and link. */
export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = 'bg-emerald-500',
  tone = 'bg-emerald-50 text-emerald-700',
  progress,
  href,
  loading,
}: {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: React.ComponentType<{ className?: string }>;
  accent?: string;
  tone?: string;
  progress?: number;
  href?: string;
  loading?: boolean;
}) {
  const body = (
    <Card className={cn('relative overflow-hidden border shadow-none py-0 gap-0', href && 'transition-shadow hover:shadow-md')}>
      <span className={cn('absolute inset-y-0 left-0 w-1', accent)} />
      <CardContent className="space-y-2 p-4 pl-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted-foreground">{label}</span>
          <span className={cn('rounded-lg p-2', tone)}>
            <Icon className="h-4 w-4" />
          </span>
        </div>
        <div className="text-2xl font-bold tabular-nums leading-none">{loading ? <Skeleton className="h-7 w-28" /> : value}</div>
        {progress !== undefined && (
          <div className="h-1.5 overflow-hidden rounded-full bg-gray-100" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
            <div className={cn('h-full rounded-full', accent)} style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
          </div>
        )}
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
  return href ? (
    <Link href={href} className="block">
      {body}
    </Link>
  ) : (
    body
  );
}

export function EmptyState({ title, text, action }: { title: string; text?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-14 text-center">
      <div className="rounded-full bg-gray-100 p-3 text-gray-400">
        <Inbox className="h-6 w-6" />
      </div>
      <p className="font-medium">{title}</p>
      {text && <p className="max-w-sm text-sm text-muted-foreground">{text}</p>}
      {action}
    </div>
  );
}

/** Titled card for a block of a page (a table, a short list). */
export function Section({ title, action, children, className }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <Card className={cn('border shadow-none py-0 gap-0', className)}>
      <div className="flex items-center justify-between border-b px-4 py-3">
        <h2 className="text-sm font-semibold">{title}</h2>
        {action}
      </div>
      <CardContent className="p-0">{children}</CardContent>
    </Card>
  );
}

/** Underlined tab strip, matching the rent section nav. */
export function UnderlineTabsList({ children }: { children: React.ReactNode }) {
  return <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-none border-b bg-transparent p-0">{children}</TabsList>;
}
export function UnderlineTab({ value, children }: { value: string; children: React.ReactNode }) {
  return (
    <TabsTrigger
      value={value}
      className="-mb-px flex-none rounded-none border-0 border-b-2 border-transparent bg-transparent px-3 py-2.5 text-muted-foreground shadow-none data-[state=active]:border-emerald-600 data-[state=active]:bg-transparent data-[state=active]:text-emerald-700 data-[state=active]:shadow-none"
    >
      {children}
    </TabsTrigger>
  );
}

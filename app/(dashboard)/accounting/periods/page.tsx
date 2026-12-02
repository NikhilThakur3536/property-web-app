'use client';

import { useState } from 'react';
import { Lock, LockOpen, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups } from '@/lib/finance/api';
import type { AccountingPeriod, FiscalYear } from '@/lib/finance/types';
import { Skeleton } from '@/components/ui/skeleton';
import { ActionDialog, DemoNotice, FinBadge, PageHeader, Panel, fmtDate, money, useQuery } from '@/components/finance/ui';

type Pending = { kind: 'close' | 'reopen'; year: FiscalYear; period: AccountingPeriod } | { kind: 'closeYear' | 'reopenYear'; year: FiscalYear } | { kind: 'newYear' } | null;

export default function PeriodsPage() {
  const { data: years, setData, loading } = useQuery(() => accountingApi.listFiscalYears());
  const { data: pl } = useQuery(() => accountingApi.profitLoss('2026-01-01', '2026-12-31'));
  const [pending, setPending] = useState<Pending>(null);

  const setPeriod = (yearId: string, periodId: string, isClosed: boolean) =>
    setData((ys) => (ys ?? []).map((y) => (y.id !== yearId ? y : { ...y, periods: y.periods.map((p) => (p.id === periodId ? { ...p, isClosed, closedAt: isClosed ? new Date().toISOString() : null } : p)) })));

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Fiscal years & periods"
        subtitle="Close months once they are reconciled. Late entries for a closed month post to the first open month."
        actions={
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setPending({ kind: 'newYear' })}>
            <Plus className="h-4 w-4 mr-1" /> New fiscal year
          </Button>
        }
      />
      <DemoNotice />
      {loading && <Skeleton className="h-64 w-full" />}
      {(years ?? []).map((y) => {
        const closedCount = y.periods.filter((p) => p.isClosed).length;
        return (
          <Panel
            key={y.id}
            title={
              <span className="flex items-center gap-3">
                {y.name}
                <FinBadge status={y.isClosed ? 'CLOSED' : 'OPEN'} />
                <span className="text-sm font-normal text-muted-foreground">
                  {fmtDate(y.startDate)} – {fmtDate(y.endDate)} · {closedCount}/12 months closed
                </span>
              </span>
            }
            actions={
              y.isClosed ? (
                <Button size="sm" variant="outline" onClick={() => setPending({ kind: 'reopenYear', year: y })}>
                  <LockOpen className="h-4 w-4 mr-1" /> Reopen year
                </Button>
              ) : (
                <Button size="sm" variant="outline" disabled={y.endDate > lookups.today} title={y.endDate > lookups.today ? 'Available after the year ends' : undefined} onClick={() => setPending({ kind: 'closeYear', year: y })}>
                  <Lock className="h-4 w-4 mr-1" /> Year-end close
                </Button>
              )
            }
          >
            <Table>
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead>#</TableHead>
                  <TableHead>Period</TableHead>
                  <TableHead>Dates</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Closed on</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {y.periods.map((p, i) => {
                  const prevOpen = i > 0 && !y.periods[i - 1].isClosed;
                  const nextClosed = i < 11 && y.periods[i + 1].isClosed;
                  const current = p.startDate <= lookups.today && p.endDate >= lookups.today;
                  return (
                    <TableRow key={p.id} className={current ? 'bg-emerald-50/60' : ''}>
                      <TableCell className="text-muted-foreground">{p.periodNo}</TableCell>
                      <TableCell className="font-medium">
                        {p.name}
                        {current && <span className="ml-2 text-xs text-emerald-700">current</span>}
                      </TableCell>
                      <TableCell>
                        {fmtDate(p.startDate)} – {fmtDate(p.endDate)}
                      </TableCell>
                      <TableCell>
                        <FinBadge status={p.isClosed ? 'CLOSED' : 'OPEN'} />
                      </TableCell>
                      <TableCell>{p.closedAt ? fmtDate(p.closedAt) : '—'}</TableCell>
                      <TableCell className="text-right">
                        {y.isClosed ? null : p.isClosed ? (
                          <Button size="sm" variant="ghost" disabled={nextClosed} title={nextClosed ? 'Reopen later months first' : undefined} onClick={() => setPending({ kind: 'reopen', year: y, period: p })}>
                            <LockOpen className="h-4 w-4 mr-1" /> Reopen
                          </Button>
                        ) : (
                          <Button size="sm" variant="ghost" disabled={prevOpen || p.endDate >= lookups.today} title={prevOpen ? 'Close earlier months first' : undefined} onClick={() => setPending({ kind: 'close', year: y, period: p })}>
                            <Lock className="h-4 w-4 mr-1" /> Close
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Panel>
        );
      })}

      <ActionDialog
        open={!!pending && (pending.kind === 'close' || pending.kind === 'reopen')}
        onOpenChange={(o) => !o && setPending(null)}
        title={pending && 'period' in pending ? `${pending.kind === 'close' ? 'Close' : 'Reopen'} ${pending.period.name}` : ''}
        description={pending?.kind === 'close' ? 'No entries can be dated in this month after closing. Late entries roll forward to the next open month.' : 'Entries can be posted to this month again. The reopen is logged.'}
        reasonLabel={pending?.kind === 'reopen' ? 'Reason' : undefined}
        reasonRequired={pending?.kind === 'reopen'}
        confirmLabel={pending?.kind === 'close' ? 'Close period' : 'Reopen'}
        onConfirm={() => {
          if (!pending || !('period' in pending)) return;
          setPeriod(pending.year.id, pending.period.id, pending.kind === 'close');
          toast.success(pending.kind === 'close' ? 'Period closed' : 'Period reopened');
        }}
      />
      <ActionDialog
        open={pending?.kind === 'closeYear' || pending?.kind === 'reopenYear'}
        onOpenChange={(o) => !o && setPending(null)}
        title={pending && 'year' in pending ? `${pending.kind === 'closeYear' ? 'Year-end close' : 'Reopen'} ${pending.year.name}` : ''}
        description={
          pending?.kind === 'closeYear'
            ? `Posts a closing entry that moves the year's result (${money(pl?.net ?? 0)}) from income and expense accounts into Retained Earnings, then carries balances into next year as opening balances.`
            : 'Reverses the closing entry and reopens the year. Logged with your name.'
        }
        reasonLabel={pending?.kind === 'reopenYear' ? 'Reason' : undefined}
        reasonRequired={pending?.kind === 'reopenYear'}
        confirmLabel={pending?.kind === 'closeYear' ? 'Close year' : 'Reopen year'}
        onConfirm={() => {
          if (!pending || !('year' in pending)) return;
          const close = pending.kind === 'closeYear';
          setData((ys) => (ys ?? []).map((y) => (y.id === pending.year.id ? { ...y, isClosed: close } : y)));
          toast.success(close ? 'Year closed' : 'Year reopened');
        }}
      />
      <ActionDialog
        open={pending?.kind === 'newYear'}
        onOpenChange={(o) => !o && setPending(null)}
        title="Create fiscal year"
        description="Years are also created automatically when the first entry falls in them. This creates FY 2028 with 12 monthly periods."
        confirmLabel="Create"
        onConfirm={() => {
          toast.success('FY 2028 created');
        }}
      />
    </div>
  );
}

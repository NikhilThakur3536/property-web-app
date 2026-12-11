'use client';

import { useState } from 'react';
import { CalendarMinus, CalendarPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups } from '@/lib/finance/api';
import { ActionDialog, FinBadge, PageHeader, Panel, attempt, fmtDate, useQuery } from '@/components/finance/ui';
import { usePermissions } from '@/components/finance/permissions';

export default function PeriodsPage() {
  const { data: years, loading, reload } = useQuery(() => accountingApi.listFiscalYears());
  const { can, domainWide } = usePermissions();
  const [creating, setCreating] = useState<'NEXT' | 'PREVIOUS' | null>(null);
  const sorted = [...(years ?? [])].sort((a, b) => b.startDate.localeCompare(a.startDate));
  const canCreate = can('FISCAL_YEAR', 'CREATE') && domainWide;

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Fiscal years & periods"
        subtitle="Each fiscal year has 12 monthly periods. Years are also created automatically when the first entry falls in them."
        actions={
          canCreate && (
            <>
              <Button variant="outline" disabled={!sorted.length} onClick={() => setCreating('PREVIOUS')} title="Add the year before the earliest one, e.g. to load history">
                <CalendarMinus className="h-4 w-4 mr-1" /> Previous year
              </Button>
              <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setCreating('NEXT')}>
                <CalendarPlus className="h-4 w-4 mr-1" /> Next year
              </Button>
            </>
          )
        }
      />
      {loading && !years && <Skeleton className="h-64 w-full" />}
      {!loading && !sorted.length && <p className="rounded-lg border bg-white p-6 text-sm text-muted-foreground">No fiscal years yet. Turn on accounting in Settings, or create the first year.</p>}
      {sorted.map((y) => {
        const closedCount = y.periods.filter((p) => p.isClosed).length;
        return (
          <Panel
            key={y.id}
            title={
              <span className="flex flex-wrap items-center gap-3">
                {y.name}
                <FinBadge status={y.isClosed ? 'CLOSED' : 'OPEN'} />
                <span className="text-sm font-normal text-muted-foreground">
                  {fmtDate(y.startDate)} – {fmtDate(y.endDate)} · {closedCount}/{y.periods.length} months closed
                </span>
              </span>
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
                </TableRow>
              </TableHeader>
              <TableBody>
                {y.periods.map((p) => {
                  const current = p.startDate <= lookups.today && p.endDate >= lookups.today;
                  return (
                    <TableRow key={p.id} className={current ? 'bg-emerald-50/60' : ''}>
                      <TableCell className="text-muted-foreground">{p.periodNo}</TableCell>
                      <TableCell className="font-medium">
                        {p.name}
                        {current && <span className="ml-2 inline-block rounded bg-emerald-100 px-1.5 py-0.5 text-xs text-emerald-700">current</span>}
                      </TableCell>
                      <TableCell>
                        {fmtDate(p.startDate)} – {fmtDate(p.endDate)}
                      </TableCell>
                      <TableCell>
                        <FinBadge status={p.isClosed ? 'CLOSED' : 'OPEN'} />
                      </TableCell>
                      <TableCell>{p.closedAt ? fmtDate(p.closedAt) : '—'}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </Panel>
        );
      })}
      <p className="text-xs text-muted-foreground">Month and year-end closing will appear here once the backend supports it.</p>

      <ActionDialog
        open={!!creating}
        onOpenChange={(o) => !o && setCreating(null)}
        title={creating === 'PREVIOUS' ? 'Add previous fiscal year' : 'Add next fiscal year'}
        description={
          creating === 'PREVIOUS'
            ? 'Creates the year before the earliest one, with 12 monthly periods.'
            : 'Creates the year after the latest one (or the current year if there is none), with 12 monthly periods.'
        }
        confirmLabel="Create"
        onConfirm={async () => {
          if (!creating) return;
          const ok = await attempt(() => accountingApi.createFiscalYear(creating), 'Fiscal year created');
          if (ok === false) return false;
          reload();
        }}
      />
    </div>
  );
}

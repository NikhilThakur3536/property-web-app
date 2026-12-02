'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AlertOctagon, BookOpen, CalendarCheck, CheckCircle2, FilePen, RotateCw, Scale } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups } from '@/lib/finance/api';
import { DemoNotice, EmptyRow, FinBadge, KV, NativeSelect, PageHeader, Pager, Panel, RowLink, StatCard, TableSkeleton, amt, fmtDate, humanize, useQuery } from '@/components/finance/ui';

const PER_PAGE = 8;

export default function AccountingOverviewPage() {
  const { data: settings } = useQuery(() => accountingApi.getSettings());
  const { data: journals, loading: jl } = useQuery(() => accountingApi.listJournals());
  const { data: events, setData: setEvents, loading: el } = useQuery(() => accountingApi.listEvents());
  const { data: years } = useQuery(() => accountingApi.listFiscalYears());
  const { data: tb } = useQuery(() => accountingApi.trialBalance('1900-01-01', lookups.today));
  const [status, setStatus] = useState('FAILED');
  const [page, setPage] = useState(1);

  const month = lookups.today.slice(0, 7);
  const postedThisMonth = (journals ?? []).filter((j) => j.journalStatus === 'POSTED' && j.postingDate.startsWith('2026-11')).length;
  const drafts = (journals ?? []).filter((j) => j.journalStatus === 'DRAFT');
  const failed = (events ?? []).filter((e) => e.postStatus === 'FAILED' || e.postStatus === 'PENDING');
  const openPeriod = years?.flatMap((y) => y.periods).find((p) => !p.isClosed && p.startDate <= lookups.today);
  const dr = (tb ?? []).reduce((a, r) => a + r.debit, 0);
  const cr = (tb ?? []).reduce((a, r) => a + r.credit, 0);
  const rows = useMemo(() => (events ?? []).filter((e) => !status || e.postStatus === status || (status === 'FAILED' && e.postStatus === 'PENDING')), [events, status]);

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Accounting"
        subtitle="The books under rent, expense and collection. Entries are posted automatically."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/accounting/reports">Reports</Link>
            </Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" asChild>
              <Link href="/accounting/journals">Journals</Link>
            </Button>
          </>
        }
      />
      <DemoNotice />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Journals posted (Nov)" value={postedThisMonth} icon={BookOpen} loading={jl} />
        <StatCard label="Draft journals" value={drafts.length} hint="Manual entries waiting to post" icon={FilePen} tone="bg-amber-100 text-amber-700" loading={jl} />
        <StatCard label="Posting problems" value={failed.length} hint="Retried every 10 minutes" icon={AlertOctagon} tone="bg-red-100 text-red-700" loading={el} />
        <StatCard
          label="Trial balance"
          value={Math.abs(dr - cr) < 0.01 ? 'Balanced' : 'Out by ' + amt(dr - cr)}
          hint={`Debits ${amt(dr)}`}
          icon={Scale}
          tone={Math.abs(dr - cr) < 0.01 ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}
          loading={!tb}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel
          title="Setup"
          actions={
            <Button size="sm" variant="outline" asChild>
              <Link href="/accounting/settings">Settings</Link>
            </Button>
          }
        >
          <KV
            rows={[
              ['Status', settings?.isEnabled ? <FinBadge key="s" status="ACTIVE" /> : <FinBadge key="s" status="INACTIVE" />],
              ['Go-live date', fmtDate(settings?.goLiveDate)],
              ['Fiscal year starts', settings ? new Date(2000, settings.fiscalYearStartMonth - 1, 1).toLocaleString('en', { month: 'long' }) : '—'],
              ['Currency', settings?.baseCurrencyCode ?? '—'],
              ['Rent income booked', settings?.revenueRecognition === 'OVER_PERIOD' ? 'Spread over period' : 'On invoice date'],
            ]}
          />
        </Panel>
        <Panel
          title="Current period"
          actions={
            <Button size="sm" variant="outline" asChild>
              <Link href="/accounting/periods">Periods</Link>
            </Button>
          }
        >
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-100 p-3 text-emerald-700">
              <CalendarCheck className="h-6 w-6" />
            </div>
            <div>
              <div className="text-lg font-semibold">{openPeriod?.name ?? '—'}</div>
              <div className="text-sm text-muted-foreground">First open period. Entries dated in closed months roll forward here.</div>
            </div>
          </div>
          <div className="mt-4 text-sm text-muted-foreground">
            Closed through {years?.flatMap((y) => y.periods).filter((p) => p.isClosed).sort((a, b) => b.endDate.localeCompare(a.endDate))[0]?.name ?? '—'}
          </div>
        </Panel>
        <Panel title="Latest journals">
          <div className="space-y-2 text-sm">
            {(journals ?? []).slice(0, 6).map((j) => (
              <div key={j.id} className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <RowLink href={`/accounting/journals/${j.id}`}>{j.voucherNo}</RowLink>
                  <div className="truncate text-xs text-muted-foreground">{j.narration}</div>
                </div>
                <span className="tabular-nums">{amt(j.totalDebit)}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel
        title="Posting queue"
        actions={
          <>
            <NativeSelect
              value={status}
              onChange={(v) => {
                setStatus(v);
                setPage(1);
              }}
              options={[
                { value: 'FAILED', label: 'Needs attention' },
                { value: 'POSTED', label: 'Posted' },
                { value: 'SKIPPED', label: 'Skipped' },
              ]}
              placeholder="All events"
              className="w-48"
            />
            <Button
              size="sm"
              variant="outline"
              disabled={!failed.length}
              onClick={() => {
                setEvents((ev) => (ev ?? []).map((e) => (e.postStatus === 'PENDING' ? { ...e, postStatus: 'POSTED', attempts: e.attempts + 1, journalVoucherNo: 'SI/2026/09999' } : e.postStatus === 'FAILED' ? { ...e, attempts: e.attempts + 1 } : e)));
                toast.success('Retry queued for all failed events');
              }}
            >
              <RotateCw className="h-4 w-4 mr-1" /> Retry all
            </Button>
          </>
        }
      >
        <p className="mb-3 text-sm text-muted-foreground">Every money event creates a posting event in the same transaction as the business action. A failure never blocks the payment or invoice; it waits here and is retried automatically.</p>
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Event</TableHead>
              <TableHead>Source</TableHead>
              <TableHead className="text-right">Rev.</TableHead>
              <TableHead className="text-right">Attempts</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Journal / error</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {el ? (
              <TableSkeleton cols={8} />
            ) : rows.length === 0 ? (
              <EmptyRow cols={8} text={status === 'FAILED' ? 'Nothing waiting. All events are posted.' : 'No events.'} />
            ) : (
              rows.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="whitespace-nowrap">{fmtDate(e.eventDate)}</TableCell>
                  <TableCell className="font-mono text-xs">{e.eventCode}</TableCell>
                  <TableCell>
                    {humanize(e.sourceType)}
                    <div className="text-xs text-muted-foreground">{e.sourceRef}</div>
                  </TableCell>
                  <TableCell className="text-right">{e.revision}</TableCell>
                  <TableCell className="text-right">{e.attempts}</TableCell>
                  <TableCell>
                    <FinBadge status={e.postStatus} />
                  </TableCell>
                  <TableCell className="max-w-80">{e.journalVoucherNo ?? <span className="text-xs text-red-700">{e.lastError}</span>}</TableCell>
                  <TableCell>
                    {(e.postStatus === 'FAILED' || e.postStatus === 'PENDING') && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => {
                          setEvents((ev) => (ev ?? []).map((x) => (x.id === e.id ? { ...x, postStatus: 'POSTED', attempts: x.attempts + 1, lastError: null, journalVoucherNo: 'RV/2026/09999' } : x)));
                          toast.success('Posted');
                        }}
                      >
                        <CheckCircle2 className="h-4 w-4 mr-1" /> Retry
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <Pager page={page} total={rows.length} perPage={PER_PAGE} onChange={setPage} />
      </Panel>
      <p className="text-xs text-muted-foreground">Today is {fmtDate(lookups.today)} ({month}).</p>
    </div>
  );
}

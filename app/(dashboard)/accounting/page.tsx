'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AlertOctagon, BookOpen, Bot, CalendarCheck, CheckCircle2, FilePen, RotateCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups } from '@/lib/finance/api';
import { EmptyRow, FinBadge, KV, NativeSelect, PageHeader, Pager, Panel, RowLink, StatCard, TableSkeleton, amt, fmtDate, humanize, useQuery } from '@/components/finance/ui';

const PER_PAGE = 8;

export default function AccountingOverviewPage() {
  const { data: settings } = useQuery(() => accountingApi.getSettings());
  const month = lookups.today.slice(0, 7);
  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'short' });
  // this month's journals for the counters, plus the latest few for the side list
  const { data: journals, loading: jl } = useQuery(() => accountingApi.listJournals({ dateFrom: `${month}-01`, dateTo: lookups.today }).catch(() => []));
  const { data: drafts } = useQuery(() => accountingApi.listJournals({ journalStatus: 'DRAFT' }).catch(() => []));
  const [status, setStatus] = useState<'FAILED' | 'STUCK'>('FAILED');
  const [page, setPage] = useState(1);
  const [retrying, setRetrying] = useState(false);
  const { data: events, loading: el, reload: reloadEvents } = useQuery(() => accountingApi.listPostingEvents(status).catch(() => []), [status]);
  const { data: queue, reload: reloadQueue } = useQuery(() => accountingApi.postingEventSummary().catch(() => null));
  const { data: years } = useQuery(() => accountingApi.listFiscalYears().catch(() => []));

  const posted = (journals ?? []).filter((j) => j.journalStatus === 'POSTED');
  const automatic = posted.filter((j) => j.entryType === 'SYSTEM').length;
  const problems = (queue?.failed.total ?? 0) + (queue?.stuck ?? 0);
  const openPeriod = years?.flatMap((y) => y.periods).find((p) => !p.isClosed && p.startDate <= lookups.today);
  const rows = useMemo(() => events ?? [], [events]);
  const refresh = () => {
    reloadEvents();
    reloadQueue();
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={`Journals posted (${monthLabel})`} value={posted.length} hint={`${amt(posted.reduce((a, j) => a + j.totalDebit, 0))} AED`} icon={BookOpen} loading={jl} />
        <StatCard label="Posted automatically" value={automatic} hint={`From bills, invoices and payments in ${monthLabel}`} icon={Bot} tone="bg-emerald-100 text-emerald-700" loading={jl} />
        <StatCard label="Draft journals" value={drafts?.length ?? 0} hint="Manual entries waiting to post" icon={FilePen} tone="bg-amber-100 text-amber-700" loading={!drafts} />
        <StatCard label="Posting problems" value={problems} hint={queue ? `${queue.needsAttention} need a person to fix` : 'Failed or stuck postings'} icon={AlertOctagon} tone="bg-red-100 text-red-700" loading={!queue} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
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
              <div className="text-sm text-muted-foreground">First open period of the current fiscal year.</div>
            </div>
          </div>
          <div className="mt-4 text-sm text-muted-foreground">
            Closed through {years?.flatMap((y) => y.periods).filter((p) => p.isClosed).sort((a, b) => b.endDate.localeCompare(a.endDate))[0]?.name ?? '—'}
          </div>
        </Panel>
        <Panel title="Latest journals">
          <div className="space-y-2 text-sm">
            {!journals?.length && <p className="text-muted-foreground">No journals this month.</p>}
            {[...(journals ?? [])].sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')).slice(0, 6).map((j) => (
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
                setStatus((v || 'FAILED') as 'FAILED' | 'STUCK');
                setPage(1);
              }}
              options={[
                { value: 'FAILED', label: 'Failed' },
                { value: 'STUCK', label: 'Stuck (pending too long)' },
              ]}
              className="w-48"
            />
            <Button
              size="sm"
              variant="outline"
              disabled={retrying || status !== 'FAILED' || !rows.length}
              onClick={async () => {
                setRetrying(true);
                try {
                  const r = await accountingApi.retryPostingBatch();
                  toast.success(`Retried ${r.attempted}: ${r.posted} posted, ${r.skipped} skipped, ${r.failed} failed${r.remaining ? `, ${r.remaining} left (run again)` : ''}`);
                } catch (e: any) {
                  toast.error(e?.message || 'Retry failed');
                } finally {
                  setRetrying(false);
                  refresh();
                }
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
              <TableHead>Reason</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {el ? (
              <TableSkeleton cols={8} />
            ) : rows.length === 0 ? (
              <EmptyRow cols={8} text={status === 'FAILED' ? 'Nothing waiting. All events are posted.' : 'No stuck events.'} />
            ) : (
              rows.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((e) => (
                <TableRow key={e.id}>
                  <TableCell className="whitespace-nowrap">{fmtDate(e.eventDate)}</TableCell>
                  <TableCell className="font-mono text-xs">{e.eventCode}</TableCell>
                  <TableCell>
                    {humanize(e.sourceType)}
                    <div className="font-mono text-xs text-muted-foreground">{e.sourceId.slice(0, 8)}</div>
                  </TableCell>
                  <TableCell className="text-right">{e.revision}</TableCell>
                  <TableCell className="text-right">{e.attempts}{e.maxAttempts ? `/${e.maxAttempts}` : ''}</TableCell>
                  <TableCell>
                    <FinBadge status={e.postStatus} />
                  </TableCell>
                  <TableCell className="max-w-80 whitespace-normal break-words">
                    <span className="text-xs text-red-700">{e.reason ?? e.lastError ?? '—'}</span>
                    {e.hint && <div className="text-xs text-muted-foreground">{e.hint}</div>}
                  </TableCell>
                  <TableCell>
                    {e.canRetry && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          try {
                            const r = await accountingApi.retryPostingEvent(e.id);
                            if (r.outcome === 'POSTED') toast.success('Posted');
                            else if (r.outcome === 'FAILED') toast.error('Retry failed again. See the reason.');
                            else toast.info(r.outcome === 'NOT_DUE' ? 'Not due for retry yet' : humanize(r.outcome));
                          } catch (err: any) {
                            toast.error(err?.message || 'Retry failed');
                          }
                          refresh();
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
    </div>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { financeReportsApi, lookups } from '@/lib/finance/api';
import type { CashPnlRow } from '@/lib/finance/reports';
import { usePermissions } from '@/components/finance/permissions';
import { RawFallback } from '@/components/finance/report-ui';
import { Statement } from '@/components/finance/statement';
import { UnitView } from '@/components/finance/unit-view';
import { BuildingSelect, EmptyRow, NativeSelect, PageHeader, Panel, StatStrip, TableSkeleton, amt, downloadCsv, fmtDate, humanize, money, useQuery } from '@/components/finance/ui';

const sum = <T,>(rows: T[], f: (r: T) => number) => rows.reduce((a, r) => a + f(r), 0);
const exportBtn = (onClick: () => void, disabled = false) => (
  <Button variant="outline" size="sm" disabled={disabled} onClick={onClick}>
    <Download className="h-4 w-4 mr-1" /> Export
  </Button>
);
const lastDay = (month: string) => {
  const [y, m] = month.split('-').map(Number);
  return `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`;
};

export default function FinanceReportsPage() {
  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader title="Finance reports" subtitle="Building cost, collections and profit per building" />
      <Tabs defaultValue="pnl">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="pnl">Building P&L</TabsTrigger>
          <TabsTrigger value="expense">Building expense</TabsTrigger>
          <TabsTrigger value="collection">Collection summary</TabsTrigger>
          <TabsTrigger value="vendor">Supplier outstanding</TabsTrigger>
          <TabsTrigger value="statement">Statement</TabsTrigger>
          <TabsTrigger value="units">Unit view</TabsTrigger>
        </TabsList>
        <TabsContent value="expense" className="pt-4">
          <ExpenseSummary />
        </TabsContent>
        <TabsContent value="collection" className="pt-4">
          <CollectionSummary />
        </TabsContent>
        <TabsContent value="pnl" className="pt-4">
          <BuildingPnl />
        </TabsContent>
        <TabsContent value="vendor" className="pt-4">
          <VendorOutstanding />
        </TabsContent>
        <TabsContent value="statement" className="pt-4">
          <Statement />
        </TabsContent>
        <TabsContent value="units" className="pt-4">
          <UnitView />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ExpenseSummary() {
  const [month, setMonth] = useState(lookups.today.slice(0, 7));
  const [buildingId, setBuildingId] = useState('');
  const { data, loading } = useQuery(
    () => financeReportsApi.expenseSummary({ fromMonth: month, toMonth: month, buildingId: buildingId || undefined }),
    [month, buildingId]
  );
  const rows = data?.rows ?? [];
  const buildingIds = [...new Set(rows.map((r) => r.buildingId))];
  const exportCsv = () =>
    downloadCsv(
      `building-expense-${month}`,
      ['Month', 'Building', 'Expense', 'Building cost', 'VAT', 'Units', 'Unit cost'],
      rows.map((r) => [r.month, r.buildingName, r.categoryName, r.buildingCost, r.taxAmount, r.unitCount, r.unitCost ?? ''])
    );
  return (
    <Panel
      title="Building expense summary"
      actions={
        <>
          <Input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="w-40" aria-label="Month" />
          <BuildingSelect value={buildingId} onChange={setBuildingId} />
          {exportBtn(exportCsv, !rows.length)}
        </>
      }
    >
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Building</TableHead>
            <TableHead>Expense</TableHead>
            <TableHead className="text-right">Building cost / month</TableHead>
            <TableHead className="text-right">VAT</TableHead>
            <TableHead className="text-right">Units</TableHead>
            <TableHead className="text-right">Unit cost / month</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={6} />
          ) : rows.length === 0 ? (
            <EmptyRow cols={6} text="No approved bills for this month." />
          ) : (
            buildingIds.flatMap((id) => {
              const br = rows.filter((r) => r.buildingId === id);
              const name = br[0]?.buildingName;
              return [
                ...br.map((r, i) => (
                  <TableRow key={`${r.buildingId}-${r.categoryId}`}>
                    <TableCell className="font-medium">{i === 0 ? name : ''}</TableCell>
                    <TableCell>{r.categoryName}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(r.buildingCost)}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">{amt(r.taxAmount)}</TableCell>
                    <TableCell className="text-right">{r.unitCount || '—'}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.unitCost == null ? '—' : amt(r.unitCost)}</TableCell>
                  </TableRow>
                )),
                <TableRow key={`${id}-total`} className="bg-gray-50 font-medium">
                  <TableCell colSpan={2} className="text-right">
                    {name} total
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{amt(sum(br, (r) => r.buildingCost))}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(sum(br, (r) => r.taxAmount))}</TableCell>
                  <TableCell />
                  <TableCell className="text-right tabular-nums">{amt(sum(br, (r) => r.unitCost ?? 0))}</TableCell>
                </TableRow>,
              ];
            })
          )}
        </TableBody>
        {rows.length > 0 && (
          <TableFooter>
            <TableRow>
              <TableCell colSpan={2} className="text-right">
                All buildings
              </TableCell>
              <TableCell className="text-right tabular-nums">{amt(data?.totals.buildingCost)}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(data?.totals.taxAmount)}</TableCell>
              <TableCell colSpan={2} />
            </TableRow>
          </TableFooter>
        )}
      </Table>
      <p className="mt-3 text-xs text-muted-foreground">Approved bills only, amounts before VAT. Unit cost is the average per unit; the exact split per unit is on each bill.</p>
    </Panel>
  );
}

function CollectionSummary() {
  const [month, setMonth] = useState(lookups.today.slice(0, 7));
  const [buildingId, setBuildingId] = useState('');
  const { data, loading } = useQuery(
    () => financeReportsApi.collectionSummary({ fromDate: `${month}-01`, toDate: lastDay(month), buildingId: buildingId || undefined }),
    [month, buildingId]
  );
  const t = data?.totals;
  const payers = data?.byPayerType ?? [];
  const cats = data?.byCategory ?? [];
  const pctOf = (collected: number, billed: number) => (billed ? Math.round((collected / billed) * 100) : 0);
  const exportCsv = () =>
    downloadCsv(
      `collection-summary-${month}`,
      ['Charge category', 'Lines', 'Amount', 'VAT', 'Total'],
      cats.map((c) => [c.name, c.lineCount, c.amount, c.taxAmount, c.total])
    );
  return (
    <div className="space-y-4">
      <StatStrip
        loading={loading}
        items={[
          { label: 'Billed', value: money(t?.billed ?? 0), hint: `${t?.invoiceCount ?? 0} invoices` },
          { label: 'Collected', value: money(t?.collected ?? 0), tone: 'text-emerald-700' },
          { label: 'Outstanding', value: money(t?.outstanding ?? 0) },
          { label: 'Overdue', value: money(t?.overdue ?? 0), tone: (t?.overdue ?? 0) > 0 ? 'text-red-600' : undefined },
        ]}
      />
      <Panel
        title="Collection summary"
        actions={
          <>
            <Input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="w-40" aria-label="Month" />
            <BuildingSelect value={buildingId} onChange={setBuildingId} />
            {exportBtn(exportCsv, !cats.length)}
          </>
        }
      >
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Paid by</TableHead>
              <TableHead className="text-right">Invoices</TableHead>
              <TableHead className="text-right">Billed</TableHead>
              <TableHead className="text-right">Collected</TableHead>
              <TableHead className="text-right">Outstanding</TableHead>
              <TableHead className="w-40">Collected %</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton cols={6} />
            ) : payers.length === 0 ? (
              <EmptyRow cols={6} text="No collection invoices issued in this month." />
            ) : (
              payers.map((r) => (
                <TableRow key={r.payerType}>
                  <TableCell className="font-medium">{humanize(r.payerType)}</TableCell>
                  <TableCell className="text-right">{r.invoiceCount}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(r.billed)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(r.collected)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(r.outstanding)}</TableCell>
                  <TableCell>
                    <Bar value={pctOf(r.collected, r.billed)} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <Table className="mt-4">
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Charge category</TableHead>
              <TableHead className="text-right">Lines</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">VAT</TableHead>
              <TableHead className="text-right">Billed total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton cols={5} />
            ) : cats.length === 0 ? (
              <EmptyRow cols={5} text="No charges billed in this month." />
            ) : (
              cats.map((c) => (
                <TableRow key={c.categoryId ?? c.name}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-right">{c.lineCount}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(c.amount)}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{amt(c.taxAmount)}</TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">{amt(c.total)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        <p className="mt-3 text-xs text-muted-foreground">Invoices are placed by issue date. Cancelled invoices are excluded.</p>
      </Panel>
    </div>
  );
}

function Bar({ value, tone = 'bg-emerald-500' }: { value: number; tone?: string }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 rounded-full bg-gray-100">
        <div className={`h-2 rounded-full ${tone}`} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
      </div>
      <span className="w-10 text-right text-xs tabular-nums">{value}%</span>
    </div>
  );
}

const PNL_MAIN = new Set(['total_collected', 'expenses_paid', 'net_cash', 'held_for_landlords', 'held_for_landlord', 'net', 'recovery_percent']);
const rpct = (n: number) => `${Math.round(n * 10) / 10}%`;
const pnlTitle = (k: string) => humanize(k.replace(/^(categories|collected|income|expenses)_/, '').toUpperCase());

/** Cash view: money received against supplier payments, by payment date (/finance/report/building-pnl). */
function BuildingPnl() {
  const { ready, can } = usePermissions();
  const thisYear = lookups.today.slice(0, 4);
  const [f, setF] = useState({ fromMonth: `${thisYear}-01`, toMonth: lookups.today.slice(0, 7), buildingId: '' });
  const [view, setView] = useState<'buildings' | 'months'>('buildings');
  const allowed = !ready || can('FINANCE_REPORT');
  const { data, loading } = useQuery(
    () => (allowed ? financeReportsApi.buildingPnl({ fromMonth: f.fromMonth || undefined, toMonth: f.toMonth || undefined, buildingId: f.buildingId || undefined }) : Promise.resolve(null)),
    [f.fromMonth, f.toMonth, f.buildingId, allowed]
  );
  const rows = useMemo(() => (view === 'buildings' ? data?.buildings ?? [] : data?.rows ?? []), [data, view]);
  const cols = useMemo(() => {
    const keys = new Set<string>();
    [...rows, ...(data?.totals ? [data.totals] : [])].forEach((r) => Object.keys(r.figures).forEach((k) => !PNL_MAIN.has(k) && keys.add(k)));
    return [...keys];
  }, [rows, data]);
  const t = data?.totals;
  const max = Math.max(1, ...(data?.buildings ?? []).map((r) => Math.max(r.totalCollected, r.expensesPaid)));
  const label = (r: CashPnlRow) => r.buildingName || (r.buildingId ? lookups.buildingName(r.buildingId) : 'All buildings');
  const monthLabel = (m: string | null) => (m ? new Date(`${m}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' }) : '—');

  if (ready && !can('FINANCE_REPORT')) {
    return <Panel title="Building profit & loss"><p className="text-sm text-muted-foreground">Your role cannot read finance reports (FINANCE_REPORT).</p></Panel>;
  }

  const exportCsv = () =>
    downloadCsv(
      `building-pnl-${view}`,
      [...(view === 'months' ? ['Month'] : []), 'Building', ...cols.map(pnlTitle), 'Total collected', 'Expenses paid', 'Net cash', 'Recovery %', 'Held for landlords'],
      rows.map((r) => [...(view === 'months' ? [r.month ?? ''] : []), label(r), ...cols.map((c) => r.figures[c] ?? 0), r.totalCollected, r.expensesPaid, r.netCash, r.recoveryPercent ?? '', r.heldForLandlords])
    );

  return (
    <div className="space-y-6">
      <StatStrip
        loading={loading}
        items={[
          { label: 'Money received', value: money(t?.totalCollected ?? 0) },
          { label: 'Supplier payments', value: money(t?.expensesPaid ?? 0) },
          { label: 'Net cash', value: <span className={(t?.netCash ?? 0) < 0 ? 'text-red-600' : 'text-emerald-700'}>{money(t?.netCash ?? 0)}</span> },
          {
            label: 'Cost recovery',
            value: t?.recoveryPercent == null ? '—' : rpct(t.recoveryPercent),
            hint: t?.heldForLandlords ? `${money(t.heldForLandlords)} held for landlords (not in totals)` : 'Building charges collected ÷ supplier payments',
          },
        ]}
      />
      <Panel
        title="Building profit & loss (cash)"
        actions={
          <Button variant="outline" size="sm" disabled={!rows.length} onClick={exportCsv}>
            <Download className="h-4 w-4 mr-1" /> Export
          </Button>
        }
      >
        <div className="mb-4 flex flex-wrap gap-3 pt-2">
          <BuildingSelect value={f.buildingId} onChange={(v) => setF({ ...f, buildingId: v })} />
          <Input type="month" value={f.fromMonth} onChange={(e) => setF({ ...f, fromMonth: e.target.value })} className="w-40" title="From month" />
          <Input type="month" value={f.toMonth} onChange={(e) => setF({ ...f, toMonth: e.target.value })} className="w-40" title="To month" />
          <NativeSelect
            value={view}
            onChange={(v) => setView(v as 'buildings' | 'months')}
            options={[
              { value: 'buildings', label: 'Per building' },
              { value: 'months', label: 'Per month' },
            ]}
            className="sm:w-40"
          />
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                {view === 'months' && <TableHead>Month</TableHead>}
                <TableHead>Building</TableHead>
                {cols.map((c) => (
                  <TableHead key={c} className="text-right whitespace-nowrap">
                    {pnlTitle(c)}
                  </TableHead>
                ))}
                <TableHead className="text-right whitespace-nowrap">Total collected</TableHead>
                <TableHead className="text-right whitespace-nowrap">Expenses paid</TableHead>
                <TableHead className="text-right whitespace-nowrap">Net cash</TableHead>
                <TableHead className="text-right">Recovery</TableHead>
                <TableHead className="text-right whitespace-nowrap">Held for landlords</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeleton cols={cols.length + 6} />
              ) : !rows.length ? (
                <EmptyRow cols={cols.length + 7} text="No money received or paid out in this period." />
              ) : (
                rows.map((r, i) => (
                  <TableRow key={`${r.month}-${r.buildingId}-${i}`}>
                    {view === 'months' && <TableCell className="whitespace-nowrap">{monthLabel(r.month)}</TableCell>}
                    <TableCell className="font-medium">{label(r)}</TableCell>
                    {cols.map((c) => (
                      <TableCell key={c} className="text-right tabular-nums">
                        {r.figures[c] ? amt(r.figures[c]) : ''}
                      </TableCell>
                    ))}
                    <TableCell className="text-right tabular-nums">{amt(r.totalCollected)}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(r.expensesPaid)}</TableCell>
                    <TableCell className={`text-right tabular-nums font-semibold ${r.netCash < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{amt(r.netCash)}</TableCell>
                    <TableCell className="text-right">{r.recoveryPercent == null ? '—' : rpct(r.recoveryPercent)}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">{r.heldForLandlords ? amt(r.heldForLandlords) : ''}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
            {t && rows.length > 0 && (
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={view === 'months' ? 2 : 1}>All buildings</TableCell>
                  {cols.map((c) => (
                    <TableCell key={c} className="text-right tabular-nums">
                      {amt(t.figures[c] ?? sum(rows, (r) => r.figures[c] ?? 0))}
                    </TableCell>
                  ))}
                  <TableCell className="text-right tabular-nums">{amt(t.totalCollected)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(t.expensesPaid)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(t.netCash)}</TableCell>
                  <TableCell className="text-right">{t.recoveryPercent == null ? '—' : rpct(t.recoveryPercent)}</TableCell>
                  <TableCell className="text-right tabular-nums text-muted-foreground">{t.heldForLandlords ? amt(t.heldForLandlords) : ''}</TableCell>
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </div>
        {data && <RawFallback raw={data.raw} empty={!data.rows.length && !data.buildings.length && !data.totals} />}
        <p className="mt-3 text-xs text-muted-foreground">
          By payment date: rent, charges billed with rent, separate charge invoices and advances received, against supplier payments made. Rent held for landlords is shown apart and is not in the totals.
        </p>
      </Panel>
      {(data?.buildings.length ?? 0) > 0 && (
        <Panel title="Received vs paid out">
          <div className="space-y-4">
            {data!.buildings.map((r, i) => (
              <div key={`${r.buildingId}-${i}`} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="font-medium">{label(r)}</span>
                  <span className="text-muted-foreground">Net {money(r.netCash)}</span>
                </div>
                <div className="h-3 rounded bg-emerald-500" style={{ width: `${(r.totalCollected / max) * 100}%` }} title={`Received ${money(r.totalCollected)}`} />
                <div className="h-3 rounded bg-red-400" style={{ width: `${(r.expensesPaid / max) * 100}%` }} title={`Paid out ${money(r.expensesPaid)}`} />
              </div>
            ))}
            <div className="flex gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <span className="h-2 w-3 rounded bg-emerald-500" /> Received
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-3 rounded bg-red-400" /> Paid out
              </span>
            </div>
          </div>
        </Panel>
      )}
    </div>
  );
}

function VendorOutstanding() {
  const [asOf, setAsOf] = useState(lookups.today);
  const [buildingId, setBuildingId] = useState('');
  const { data, loading } = useQuery(() => financeReportsApi.supplierOutstanding({ asOfDate: asOf || undefined, buildingId: buildingId || undefined }), [asOf, buildingId]);
  const rows = data?.rows ?? [];
  const buckets = data?.buckets ?? [];
  const cols = 3 + buckets.length;
  const exportCsv = () =>
    downloadCsv(
      `supplier-outstanding-${asOf}`,
      ['Supplier', 'Bills', ...buckets.map((b) => b.label), 'Outstanding'],
      rows.map((r) => [r.vendorName, r.billCount, ...buckets.map((b) => r.buckets[b.key] ?? 0), r.outstanding])
    );
  return (
    <Panel
      title={`Supplier outstanding as of ${asOf ? fmtDate(asOf) : 'today'}`}
      actions={
        <>
          <Input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="w-40" aria-label="As of date" />
          <BuildingSelect value={buildingId} onChange={setBuildingId} />
          {exportBtn(exportCsv, !rows.length)}
        </>
      }
    >
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Supplier</TableHead>
            <TableHead className="text-right">Bills</TableHead>
            {buckets.map((b) => (
              <TableHead key={b.key} className="text-right">
                {b.label}
              </TableHead>
            ))}
            <TableHead className="text-right">Outstanding</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={cols} />
          ) : rows.length === 0 ? (
            <EmptyRow cols={cols} text="No supplier bills outstanding at this date." />
          ) : (
            rows.map((r) => (
              <TableRow key={r.vendorId}>
                <TableCell className="font-medium">{r.vendorName}</TableCell>
                <TableCell className="text-right">{r.billCount}</TableCell>
                {buckets.map((b, i) => (
                  <TableCell key={b.key} className={`text-right tabular-nums ${i === buckets.length - 1 && (r.buckets[b.key] ?? 0) > 0 ? 'text-red-600' : ''}`}>
                    {amt(r.buckets[b.key] ?? 0)}
                  </TableCell>
                ))}
                <TableCell className="text-right tabular-nums font-semibold">{amt(r.outstanding)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        {rows.length > 0 && (
          <TableFooter>
            <TableRow>
              <TableCell>Total</TableCell>
              <TableCell className="text-right">{sum(rows, (r) => r.billCount)}</TableCell>
              {buckets.map((b) => (
                <TableCell key={b.key} className="text-right tabular-nums">
                  {amt(sum(rows, (r) => r.buckets[b.key] ?? 0))}
                </TableCell>
              ))}
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.outstanding))}</TableCell>
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </Panel>
  );
}

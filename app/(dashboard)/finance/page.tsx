'use client';

import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { financeReportsApi, lookups, sampleApi, sampleLookups } from '@/lib/finance/api';
import type { CashPnlRow } from '@/lib/finance/reports';
import { usePermissions } from '@/components/finance/permissions';
import { RawFallback } from '@/components/finance/report-ui';
import { Statement } from '@/components/finance/statement';
import { BuildingSelect, EmptyRow, NativeSelect, PageHeader, Panel, StatStrip, TableSkeleton, amt, downloadCsv, fmtDate, humanize, money, useQuery, SampleNotice } from '@/components/finance/ui';

const sum = <T,>(rows: T[], f: (r: T) => number) => rows.reduce((a, r) => a + f(r), 0);
const exportBtn = (
  <Button variant="outline" size="sm" onClick={() => toast.info('Export will download the report as Excel once the API is connected')}>
    <Download className="h-4 w-4 mr-1" /> Export
  </Button>
);

export default function FinanceReportsPage() {
  return (
    <div className="space-y-6 p-6">
      <PageHeader title="Finance reports" subtitle="Building cost, collections and profit per building" />
      <SampleNotice what="Building expense, Collection summary and Supplier outstanding" />
      <Tabs defaultValue="pnl">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="pnl">Building P&L</TabsTrigger>
          <TabsTrigger value="expense">Building expense</TabsTrigger>
          <TabsTrigger value="collection">Collection summary</TabsTrigger>
          <TabsTrigger value="vendor">Supplier outstanding</TabsTrigger>
          <TabsTrigger value="statement">Statement</TabsTrigger>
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
      </Tabs>
    </div>
  );
}

function ExpenseSummary() {
  const [month, setMonth] = useState('2026-11');
  const [buildingId, setBuildingId] = useState('');
  const { data, loading } = useQuery(() => sampleApi.buildingExpenseSummary(month, buildingId || undefined), [month, buildingId]);
  const rows = data ?? [];
  const byBuilding = sampleLookups.buildings.filter((b) => rows.some((r) => r.buildingId === b.id));
  return (
    <Panel
      title="Building expense summary"
      actions={
        <>
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-40" />
          <BuildingSelect buildings={sampleLookups.buildings} value={buildingId} onChange={setBuildingId} />
          {exportBtn}
        </>
      }
    >
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Property</TableHead>
            <TableHead>Expense</TableHead>
            <TableHead>Provider</TableHead>
            <TableHead className="text-right">Total cost / month</TableHead>
            <TableHead className="text-right">Building cost / month</TableHead>
            <TableHead className="text-right">Units</TableHead>
            <TableHead className="text-right">Unit cost / month</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={7} />
          ) : rows.length === 0 ? (
            <EmptyRow cols={7} text="No approved bills for this month." />
          ) : (
            byBuilding.flatMap((b) => {
              const br = rows.filter((r) => r.buildingId === b.id);
              return [
                ...br.map((r, i) => (
                  <TableRow key={`${r.buildingId}-${r.categoryId}-${r.vendorId}`}>
                    <TableCell className="font-medium">{i === 0 ? b.name : ''}</TableCell>
                    <TableCell>{sampleLookups.categoryName(r.categoryId)}</TableCell>
                    <TableCell>{sampleLookups.vendorName(r.vendorId)}</TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">{amt(r.totalCost)}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(r.buildingCost)}</TableCell>
                    <TableCell className="text-right">{r.units}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(r.unitCost)}</TableCell>
                  </TableRow>
                )),
                <TableRow key={`${b.id}-total`} className="bg-gray-50 font-medium">
                  <TableCell colSpan={4} className="text-right">
                    {b.name} total
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{amt(sum(br, (r) => r.buildingCost))}</TableCell>
                  <TableCell className="text-right">{br[0]?.units}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(sum(br, (r) => r.unitCost))}</TableCell>
                </TableRow>,
              ];
            })
          )}
        </TableBody>
        {rows.length > 0 && (
          <TableFooter>
            <TableRow>
              <TableCell colSpan={4} className="text-right">
                All buildings
              </TableCell>
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.buildingCost))}</TableCell>
              <TableCell colSpan={2} />
            </TableRow>
          </TableFooter>
        )}
      </Table>
      <p className="mt-3 text-xs text-muted-foreground">Amounts before VAT. Unit cost is the average per unit; the exact split per unit is on each bill.</p>
    </Panel>
  );
}

function CollectionSummary() {
  const [month, setMonth] = useState('2026-11');
  const [buildingId, setBuildingId] = useState('');
  const { data, loading } = useQuery(() => sampleApi.collectionSummary(month, buildingId || undefined), [month, buildingId]);
  const rows = data ?? [];
  return (
    <Panel
      title="Collection summary"
      actions={
        <>
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-40" />
          <BuildingSelect buildings={sampleLookups.buildings} value={buildingId} onChange={setBuildingId} />
          {exportBtn}
        </>
      }
    >
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Charge category</TableHead>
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
            <TableSkeleton cols={7} />
          ) : rows.length === 0 ? (
            <EmptyRow cols={7} text="No collection invoices for this month." />
          ) : (
            rows.map((r) => {
              const p = r.billed ? Math.round((r.collected / r.billed) * 100) : 0;
              return (
                <TableRow key={`${r.categoryId}-${r.payerType}`}>
                  <TableCell className="font-medium">{sampleLookups.collectionCategoryName(r.categoryId)}</TableCell>
                  <TableCell>{r.payerType.toLowerCase()}</TableCell>
                  <TableCell className="text-right">{r.invoices}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(r.billed)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(r.collected)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(r.outstanding)}</TableCell>
                  <TableCell>
                    <Bar value={p} />
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
        {rows.length > 0 && (
          <TableFooter>
            <TableRow>
              <TableCell colSpan={3} className="text-right">
                Total
              </TableCell>
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.billed))}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.collected))}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.outstanding))}</TableCell>
              <TableCell />
            </TableRow>
          </TableFooter>
        )}
      </Table>
      <p className="mt-3 text-xs text-muted-foreground">Separate invoices only. Charges included in rent (e.g. Security) are reported with rent.</p>
    </Panel>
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
  const { data, loading } = useQuery(() => sampleApi.vendorOutstanding());
  const rows = data ?? [];
  return (
    <Panel title={`Supplier outstanding as of ${fmtDate(sampleLookups.today)}`} actions={exportBtn}>
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Supplier</TableHead>
            <TableHead className="text-right">Bills</TableHead>
            <TableHead className="text-right">Billed</TableHead>
            <TableHead className="text-right">Paid</TableHead>
            <TableHead className="text-right">Not yet due</TableHead>
            <TableHead className="text-right">1–30 days</TableHead>
            <TableHead className="text-right">31–60</TableHead>
            <TableHead className="text-right">60+</TableHead>
            <TableHead className="text-right">Outstanding</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={9} />
          ) : rows.length === 0 ? (
            <EmptyRow cols={9} />
          ) : (
            rows.map((r) => (
              <TableRow key={r.vendorId}>
                <TableCell className="font-medium">{sampleLookups.vendorName(r.vendorId)}</TableCell>
                <TableCell className="text-right">{r.bills}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(r.billed)}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(r.paid)}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(r.current)}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(r.d30)}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(r.d60)}</TableCell>
                <TableCell className="text-right tabular-nums text-red-600">{amt(r.d90)}</TableCell>
                <TableCell className="text-right tabular-nums font-semibold">{amt(r.outstanding)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        {rows.length > 0 && (
          <TableFooter>
            <TableRow>
              <TableCell colSpan={2}>Total</TableCell>
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.billed))}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.paid))}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.current))}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.d30))}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.d60))}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.d90))}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.outstanding))}</TableCell>
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </Panel>
  );
}

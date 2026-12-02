'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { financeApi, lookups } from '@/lib/finance/api';
import { Statement } from '@/components/finance/statement';
import { BuildingSelect, DemoNotice, EmptyRow, PageHeader, Panel, TableSkeleton, amt, fmtDate, money, pct, useQuery } from '@/components/finance/ui';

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
      <DemoNotice />
      <Tabs defaultValue="expense">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="expense">Building expense</TabsTrigger>
          <TabsTrigger value="collection">Collection summary</TabsTrigger>
          <TabsTrigger value="pnl">Building P&L</TabsTrigger>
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
  const { data, loading } = useQuery(() => financeApi.buildingExpenseSummary(month, buildingId || undefined), [month, buildingId]);
  const rows = data ?? [];
  const byBuilding = lookups.buildings.filter((b) => rows.some((r) => r.buildingId === b.id));
  return (
    <Panel
      title="Building expense summary"
      actions={
        <>
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-40" />
          <BuildingSelect value={buildingId} onChange={setBuildingId} />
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
                    <TableCell>{lookups.categoryName(r.categoryId)}</TableCell>
                    <TableCell>{lookups.vendorName(r.vendorId)}</TableCell>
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
  const { data, loading } = useQuery(() => financeApi.collectionSummary(month, buildingId || undefined), [month, buildingId]);
  const rows = data ?? [];
  return (
    <Panel
      title="Collection summary"
      actions={
        <>
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="w-40" />
          <BuildingSelect value={buildingId} onChange={setBuildingId} />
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
                  <TableCell className="font-medium">{lookups.collectionCategoryName(r.categoryId)}</TableCell>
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

function BuildingPnl() {
  const [from, setFrom] = useState('2026-09-01');
  const [to, setTo] = useState('2026-11-30');
  const { data, loading } = useQuery(() => financeApi.buildingPnl(from, to), [from, to]);
  const rows = data ?? [];
  const max = Math.max(1, ...rows.map((r) => Math.max(r.totalIncome, r.expenses)));
  return (
    <div className="space-y-6">
      <Panel
        title="Building profit & loss"
        actions={
          <>
            <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
            <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
            {exportBtn}
          </>
        }
      >
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Building</TableHead>
              <TableHead className="text-right">Rent income</TableHead>
              <TableHead className="text-right">Charges collected</TableHead>
              <TableHead className="text-right">Other income</TableHead>
              <TableHead className="text-right">Expenses</TableHead>
              <TableHead className="text-right">Net</TableHead>
              <TableHead className="text-right">Margin</TableHead>
              <TableHead className="text-right">Cost recovery</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton cols={8} />
            ) : (
              rows.map((r) => (
                <TableRow key={r.buildingId}>
                  <TableCell className="font-medium">{lookups.buildingName(r.buildingId)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(r.rentIncome)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(r.chargeIncome)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(r.otherIncome)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(r.expenses)}</TableCell>
                  <TableCell className={`text-right tabular-nums font-semibold ${r.net < 0 ? 'text-red-600' : 'text-emerald-700'}`}>{amt(r.net)}</TableCell>
                  <TableCell className="text-right">{pct(r.margin)}</TableCell>
                  <TableCell className="text-right" title={`Recoverable cost ${money(r.recoverableCost)}, recovered ${money(r.recovered)}`}>
                    {pct(r.recoveryPct)}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
          {rows.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell>All buildings</TableCell>
                <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.rentIncome))}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.chargeIncome))}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.otherIncome))}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.expenses))}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.net))}</TableCell>
                <TableCell colSpan={2} />
              </TableRow>
            </TableFooter>
          )}
        </Table>
        <p className="mt-3 text-xs text-muted-foreground">Read from the posted ledger. Cost recovery = charges collected for recoverable categories ÷ recoverable supplier cost.</p>
      </Panel>
      <Panel title="Income vs expenses">
        <div className="space-y-4">
          {rows.map((r) => (
            <div key={r.buildingId} className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="font-medium">{lookups.buildingName(r.buildingId)}</span>
                <span className="text-muted-foreground">Net {money(r.net)}</span>
              </div>
              <div className="h-3 rounded bg-emerald-500" style={{ width: `${(r.totalIncome / max) * 100}%` }} title={`Income ${money(r.totalIncome)}`} />
              <div className="h-3 rounded bg-red-400" style={{ width: `${(r.expenses / max) * 100}%` }} title={`Expenses ${money(r.expenses)}`} />
            </div>
          ))}
          <div className="flex gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <span className="h-2 w-3 rounded bg-emerald-500" /> Income
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-3 rounded bg-red-400" /> Expenses
            </span>
          </div>
        </div>
      </Panel>
    </div>
  );
}

function VendorOutstanding() {
  const { data, loading } = useQuery(() => financeApi.vendorOutstanding());
  const rows = data ?? [];
  return (
    <Panel title={`Supplier outstanding as of ${fmtDate(lookups.today)}`} actions={exportBtn}>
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
                <TableCell className="font-medium">{lookups.vendorName(r.vendorId)}</TableCell>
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

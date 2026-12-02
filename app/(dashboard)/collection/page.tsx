'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AlertTriangle, Banknote, Bell, FilePlus2, Percent, Search, Wallet, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { collectionApi, lookups } from '@/lib/finance/api';
import {
  ActionDialog,
  BuildingSelect,
  DemoNotice,
  EmptyRow,
  FinBadge,
  NativeSelect,
  PageHeader,
  Pager,
  Panel,
  RowLink,
  StatCard,
  TableSkeleton,
  amt,
  fmtDate,
  humanize,
  money,
  useQuery,
} from '@/components/finance/ui';
import { GenerateInvoicesDialog, OPEN_COLLECTION, RecordCollectionPaymentDialog, applyCollectionPayment } from '@/components/finance/collection-dialogs';
import { OneOffInvoiceDialog } from '@/components/finance/one-off-invoice';

const PER_PAGE = 10;
const STATUSES = ['UPCOMING', 'DUE', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED', 'WAIVED'];

export default function CollectionPage() {
  const { data, setData, loading } = useQuery(() => collectionApi.listInvoices());
  const { data: cats } = useQuery(() => collectionApi.listCategories());
  const [f, setF] = useState({ status: '', category: '', unitId: '', payerType: '', buildingId: '', invoiceType: '', month: '', search: '' });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [dialog, setDialog] = useState<'remind' | 'generate' | 'pay' | 'oneoff' | null>(null);
  const invoices = data ?? [];

  const rows = useMemo(
    () =>
      invoices.filter(
        (i) =>
          (!f.status || i.invoiceStatus === f.status) &&
          (!f.category || i.items.some((x) => x.collectionCategoryId === f.category)) &&
          (!f.payerType || i.payerType === f.payerType) &&
          (!f.buildingId || i.buildingId === f.buildingId) &&
          (!f.unitId || i.items.some((x) => x.propertyId === f.unitId)) &&
          (!f.invoiceType || i.invoiceType === f.invoiceType) &&
          (!f.month || i.periodStart.startsWith(f.month)) &&
          (!f.search || `${i.invoiceNumber} ${lookups.personName(i.payerUserId)} ${[...new Set(i.items.map((x) => lookups.unitLabel(x.propertyId)))].join(' ')}`.toLowerCase().includes(f.search.toLowerCase()))
      ),
    [invoices, f]
  );
  const pageRows = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const set = (k: keyof typeof f) => (v: string) => {
    setF((p) => ({ ...p, [k]: v }));
    setPage(1);
  };

  const nov = invoices.filter((i) => i.periodStart.startsWith('2026-11') && i.invoiceStatus !== 'CANCELLED');
  const billed = nov.reduce((a, i) => a + i.totalAmount, 0);
  const collected = nov.reduce((a, i) => a + i.paidAmount, 0);
  const overdue = invoices.filter((i) => i.invoiceStatus === 'OVERDUE');
  const openSelected = invoices.filter((i) => selected.includes(i.id) && OPEN_COLLECTION.includes(i.invoiceStatus));

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Collection invoices"
        subtitle="Separate invoices to tenants and landlords for building charges (maintenance, tax, parking, cost recovery)"
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/collection/charges">Building charges</Link>
            </Button>
            <Button variant="outline" onClick={() => setDialog('oneoff')}>
              <FilePlus2 className="h-4 w-4 mr-1" /> One-off invoice
            </Button>
            <Button variant="outline" onClick={() => setDialog('pay')}>
              <Banknote className="h-4 w-4 mr-1" /> Record payment
            </Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('generate')}>
              <Zap className="h-4 w-4 mr-1" /> Generate
            </Button>
          </>
        }
      />
      <DemoNotice />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Billed (Nov 2026)" value={money(billed)} icon={Wallet} loading={loading} />
        <StatCard label="Collected (Nov 2026)" value={money(collected)} icon={Banknote} tone="bg-emerald-100 text-emerald-700" loading={loading} />
        <StatCard label="Collection rate" value={billed ? `${Math.round((collected / billed) * 100)}%` : '—'} hint={`Outstanding ${money(billed - collected)}`} icon={Percent} tone="bg-purple-100 text-purple-700" loading={loading} />
        <StatCard label="Overdue" value={overdue.length} hint={money(overdue.reduce((a, i) => a + i.balanceAmount, 0))} icon={AlertTriangle} tone="bg-red-100 text-red-700" loading={loading} />
      </div>

      <Panel>
        <div className="space-y-4 pt-2">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative sm:col-span-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Invoice, payer or unit" value={f.search} onChange={(e) => set('search')(e.target.value)} />
            </div>
            <NativeSelect value={f.status} onChange={set('status')} options={STATUSES} placeholder="All statuses" />
            <NativeSelect value={f.category} onChange={set('category')} options={(cats ?? []).filter((c) => !c.billedElsewhere).map((c) => ({ value: c.id, label: c.name }))} placeholder="All categories" />
            <NativeSelect value={f.payerType} onChange={set('payerType')} options={['TENANT', 'LANDLORD']} placeholder="Tenants & landlords" />
            <NativeSelect value={f.invoiceType} onChange={set('invoiceType')} options={['RECURRING', 'ONE_OFF', 'COST_RECOVERY']} placeholder="All types" />
            <BuildingSelect value={f.buildingId} onChange={(v) => setF((p) => ({ ...p, buildingId: v, unitId: '' }))} className="sm:w-full" />
            <NativeSelect
              value={f.unitId}
              onChange={set('unitId')}
              options={(f.buildingId ? lookups.unitsOf(f.buildingId) : lookups.buildings.flatMap((b) => lookups.unitsOf(b.id))).map((u) => ({ value: u.id, label: lookups.unitLabel(u.id) }))}
              placeholder="All units"
            />
            <Input type="month" value={f.month} onChange={(e) => set('month')(e.target.value)} />
          </div>
          {selected.length > 0 && (
            <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-4 py-2 text-sm">
              <span>
                {selected.length} selected, {openSelected.length} unpaid
              </span>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" disabled={!openSelected.length} onClick={() => setDialog('remind')}>
                <Bell className="h-4 w-4 mr-1" /> Send reminder
              </Button>
            </div>
          )}
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead className="w-8">
                  <input type="checkbox" checked={pageRows.length > 0 && pageRows.every((r) => selected.includes(r.id))} onChange={(e) => setSelected(e.target.checked ? pageRows.map((r) => r.id) : [])} />
                </TableHead>
                <TableHead>Invoice</TableHead>
                <TableHead>Payer</TableHead>
                <TableHead>Building</TableHead>
                <TableHead>Unit(s)</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="text-right">Total (AED)</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeleton cols={10} />
              ) : pageRows.length === 0 ? (
                <EmptyRow cols={10} text="No invoices match these filters." />
              ) : (
                pageRows.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>
                      <input type="checkbox" checked={selected.includes(i.id)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, i.id] : s.filter((x) => x !== i.id)))} />
                    </TableCell>
                    <TableCell>
                      <RowLink href={`/collection/invoices/${i.id}`}>{i.invoiceNumber}</RowLink>
                      <div className="text-xs text-muted-foreground">{humanize(i.invoiceType)}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {[...new Set(i.items.map((x) => x.collectionCategoryId))].map((c) => (
                          <span key={c ?? 'none'} className="rounded-full bg-emerald-50 px-1.5 py-0 text-[10px] font-medium text-emerald-700">
                            {lookups.collectionCategoryName(c)}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {lookups.personName(i.payerUserId)}
                      <div className="mt-0.5">
                        <FinBadge status={i.payerType} className="text-[10px] px-1.5 py-0" />
                      </div>
                    </TableCell>
                    <TableCell>
                      {lookups.buildingName(i.buildingId)}
                    </TableCell>
                    <TableCell className="max-w-48">
                      <UnitList ids={[...new Set(i.items.map((x) => x.propertyId))]} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDate(i.periodStart).slice(3)}</TableCell>
                    <TableCell className={`whitespace-nowrap ${i.invoiceStatus === 'OVERDUE' ? 'text-red-600 font-medium' : ''}`}>{fmtDate(i.dueDate)}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(i.totalAmount)}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(i.balanceAmount)}</TableCell>
                    <TableCell>
                      <FinBadge status={i.invoiceStatus} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pager page={page} total={rows.length} perPage={PER_PAGE} onChange={setPage} />
        </div>
      </Panel>

      <ActionDialog
        open={dialog === 'remind'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={`Remind ${openSelected.length} payer(s)`}
        description="Emails each payer their invoice PDF with the balance due, and logs it on the invoice."
        reasonLabel="Message (optional)"
        confirmLabel="Send reminder"
        onConfirm={() => {
          const ids = openSelected.map((i) => i.id);
          setData((d) => (d ?? []).map((i) => (ids.includes(i.id) ? { ...i, lastReminderAt: new Date().toISOString() } : i)));
          setSelected([]);
          toast.success(`${ids.length} reminder(s) sent`);
        }}
      />
      <GenerateInvoicesDialog open={dialog === 'generate'} onOpenChange={(o) => !o && setDialog(null)} />
      <OneOffInvoiceDialog open={dialog === 'oneoff'} onOpenChange={(o) => !o && setDialog(null)} onSaved={(inv) => setData((d) => [inv, ...(d ?? [])])} />
      <RecordCollectionPaymentDialog open={dialog === 'pay'} onOpenChange={(o) => !o && setDialog(null)} invoices={invoices} onSaved={(p) => setData((d) => applyCollectionPayment(d ?? [], p))} />
    </div>
  );
}

function UnitList({ ids }: { ids: string[] }) {
  const shown = ids.slice(0, 2).map((u) => lookups.unitLabel(u));
  return (
    <span title={ids.map((u) => lookups.unitLabel(u)).join(', ')}>
      {shown.join(', ')}
      {ids.length > 2 && <span className="text-xs text-muted-foreground"> +{ids.length - 2} more</span>}
    </span>
  );
}

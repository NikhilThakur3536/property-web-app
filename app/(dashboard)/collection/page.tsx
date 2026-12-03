'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Banknote, Bell, Download, FilePlus2, Search, Settings2, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { collectionApi, lookups } from '@/lib/finance/api';
import {
  ActionDialog,
  BuildingSelect,
  EmptyRow,
  FinBadge,
  NativeSelect,
  Pager,
  Panel,
  RowLink,
  StatStrip,
  TableSkeleton,
  amt,
  downloadCsv,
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
  const exportRows = () => {
    const list = selected.length ? rows.filter((i) => selected.includes(i.id)) : rows;
    if (!list.length) return toast.error('No invoices to export');
    downloadCsv(
      `collection-invoices-${lookups.today}.csv`,
      ['Invoice', 'Type', 'Categories', 'Payer', 'Payer type', 'Building', 'Units', 'Period start', 'Period end', 'Issued', 'Due', 'Subtotal', 'VAT', 'Late fee', 'Total', 'Paid', 'Balance', 'Status'],
      list.map((i) => [
        i.invoiceNumber,
        humanize(i.invoiceType),
        [...new Set(i.items.map((x) => lookups.collectionCategoryName(x.collectionCategoryId)))].join('; '),
        lookups.personName(i.payerUserId),
        humanize(i.payerType),
        lookups.buildingName(i.buildingId),
        [...new Set(i.items.map((x) => lookups.unitLabel(x.propertyId)))].join('; '),
        i.periodStart,
        i.periodEnd,
        i.issueDate,
        i.dueDate,
        i.subtotal.toFixed(2),
        i.taxAmount.toFixed(2),
        i.lateFeeAmount.toFixed(2),
        i.totalAmount.toFixed(2),
        i.paidAmount.toFixed(2),
        i.balanceAmount.toFixed(2),
        humanize(i.invoiceStatus),
      ])
    );
    toast.success(`Exported ${list.length} invoice(s)`);
  };
  const openSelected = invoices.filter((i) => selected.includes(i.id) && OPEN_COLLECTION.includes(i.invoiceStatus));

  return (
    <div className="space-y-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="text-xl font-bold leading-tight">Collection invoices</h1>
          <p className="text-xs text-muted-foreground">Rent, building charges, cost recovery and one-off fees</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ghost" asChild title="Building charges">
            <Link href="/collection/charges">
              <Settings2 className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">Charges</span>
            </Link>
          </Button>
          <Button size="sm" variant="outline" onClick={exportRows} disabled={loading} title={selected.length ? `Export ${selected.length} selected` : 'Export invoices matching the filters (CSV)'}>
            <Download className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">{selected.length ? `Export (${selected.length})` : 'Export'}</span>
          </Button>
          <Button size="sm" variant="outline" onClick={() => setDialog('oneoff')} title="One-off invoice">
            <FilePlus2 className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">One-off</span>
          </Button>
          <Button size="sm" variant="outline" onClick={() => setDialog('pay')} title="Record payment">
            <Banknote className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">Record payment</span>
          </Button>
          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('generate')}>
            <Zap className="h-4 w-4 mr-1" /> Generate
          </Button>
        </div>
      </div>

      <StatStrip
        loading={loading}
        items={[
          { label: 'Billed · Nov 2026', value: money(billed) },
          { label: 'Collected · Nov 2026', value: money(collected), tone: 'text-emerald-700' },
          { label: 'Collection rate', value: billed ? `${Math.round((collected / billed) * 100)}%` : '—', hint: `Outstanding ${money(billed - collected)}` },
          { label: 'Overdue invoices', value: overdue.length, hint: money(overdue.reduce((a, i) => a + i.balanceAmount, 0)), tone: overdue.length ? 'text-red-600' : undefined },
        ]}
      />

      <Panel className="py-4" contentClassName="px-4">
        <div className="space-y-3">
          <div className="grid gap-2 grid-cols-2 lg:grid-cols-4 [&_select]:h-9 [&_input]:h-9">
            <div className="relative col-span-2 lg:col-span-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Invoice, payer or unit" value={f.search} onChange={(e) => set('search')(e.target.value)} />
            </div>
            <NativeSelect value={f.status} onChange={set('status')} options={STATUSES} placeholder="All statuses" />
            <NativeSelect value={f.category} onChange={set('category')} options={(cats ?? []).map((c) => ({ value: c.id, label: c.name }))} placeholder="All categories" />
            <NativeSelect value={f.payerType} onChange={set('payerType')} options={['TENANT', 'LANDLORD']} placeholder="Tenants & landlords" />
            <NativeSelect value={f.invoiceType} onChange={set('invoiceType')} options={['RENT', 'RECURRING', 'ONE_OFF', 'COST_RECOVERY']} placeholder="All types" />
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

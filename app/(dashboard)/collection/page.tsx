'use client';

import { DownloadButton } from '@/components/finance/download-button';
import { download } from '@/lib/finance/http';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { Banknote, Bell, Download, Loader2, Search, Settings2, Zap } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RENT_CATEGORY_ID, collectionApi, lookups } from '@/lib/finance/api';
import type { CollectionInvoice } from '@/lib/finance/types';
import { usePermissions } from '@/components/finance/permissions';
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
  attempt,
  downloadCsv,
  fmtDate,
  humanize,
  money,
  useQuery,
} from '@/components/finance/ui';
import { GenerateInvoicesDialog, OPEN_COLLECTION, RecordCollectionPaymentDialog } from '@/components/finance/collection-dialogs';

const PER_PAGE = 10;
const units = (i: CollectionInvoice) => (i.items.length ? [...new Set(i.items.map((x) => lookups.unitLabel(x.propertyId)))] : i.unitLabels ?? []);
const payer = (i: CollectionInvoice) => i.payerName || lookups.personName(i.payerUserId);
const STATUSES = ['UPCOMING', 'DUE', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED', 'WAIVED'];

export default function CollectionPage() {
  const { can } = usePermissions();
  const { data, setData, loading, reload } = useQuery(() => collectionApi.listInvoices({}, { includeRent: can('RENT_INVOICE') }));
  const { data: cats } = useQuery(() => collectionApi.listCategories());
  const [f, setF] = useState({ status: '', category: '', unitId: '', payerType: '', buildingId: '', invoiceType: '', month: '', search: '' });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [dialog, setDialog] = useState<'remind' | 'generate' | 'pay' | null>(null);
  // the list endpoint has no lines: load them when a category / unit filter or an export needs them
  const [details, setDetails] = useState<Record<string, CollectionInvoice>>({});
  const [loadingLines, setLoadingLines] = useState(false);
  const invoices = useMemo(() => (data ?? []).map((i) => details[i.id] ?? i), [data, details]);
  const lacksLines = (i: CollectionInvoice) => i.invoiceType !== 'RENT' && !i.items.length;
  const ensureLines = async (list: CollectionInvoice[]) => {
    const missing = list.filter(lacksLines);
    if (!missing.length) return list;
    setLoadingLines(true);
    const got: Record<string, CollectionInvoice> = {};
    for (let k = 0; k < missing.length; k += 8) {
      const part = await Promise.all(missing.slice(k, k + 8).map((i) => collectionApi.getInvoice(i.id).catch(() => null)));
      for (const d of part) if (d) got[d.id] = { ...d, payerName: d.payerName ?? missing.find((m) => m.id === d.id)?.payerName };
    }
    setDetails((x) => ({ ...x, ...got }));
    setLoadingLines(false);
    return list.map((i) => got[i.id] ?? i);
  };
  const needLines = (!!f.category && f.category !== RENT_CATEGORY_ID) || !!f.unitId;
  useEffect(() => {
    if (needLines && data) ensureLines(invoices);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [needLines, data]);

  const rows = useMemo(
    () =>
      invoices.filter(
        (i) =>
          (!f.status || i.invoiceStatus === f.status) &&
          (!f.category || (f.category === RENT_CATEGORY_ID ? i.invoiceType === 'RENT' : i.items.some((x) => x.collectionCategoryId === f.category))) &&
          (!f.payerType || i.payerType === f.payerType) &&
          (!f.buildingId || i.buildingId === f.buildingId) &&
          (!f.unitId || i.items.some((x) => x.propertyId === f.unitId)) &&
          (!f.invoiceType || i.invoiceType === f.invoiceType) &&
          (!f.month || i.periodStart.startsWith(f.month)) &&
          (!f.search || `${i.invoiceNumber} ${payer(i)} ${units(i).join(' ')}`.toLowerCase().includes(f.search.toLowerCase()))
      ),
    [invoices, f]
  );
  const pageRows = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const set = (k: keyof typeof f) => (v: string) => {
    setF((p) => ({ ...p, [k]: v }));
    setPage(1);
  };

  const month = lookups.today.slice(0, 7);
  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const thisMonth = invoices.filter((i) => i.periodStart.startsWith(month) && !['CANCELLED', 'WAIVED'].includes(i.invoiceStatus));
  const billed = thisMonth.reduce((a, i) => a + i.totalAmount, 0);
  const collected = thisMonth.reduce((a, i) => a + i.paidAmount, 0);
  const overdue = invoices.filter((i) => i.invoiceStatus === 'OVERDUE');
  const exportRows = async () => {
    let list = selected.length ? rows.filter((i) => selected.includes(i.id)) : rows;
    if (!list.length) return toast.error('No invoices to export');
    list = await ensureLines(list);
    downloadCsv(
      `collection-invoices-${lookups.today}.csv`,
      ['Invoice', 'Type', 'Categories', 'Payer', 'Payer type', 'Building', 'Units', 'Period start', 'Period end', 'Issued', 'Due', 'Subtotal', 'VAT', 'Late fee', 'Total', 'Paid', 'Balance', 'Status'],
      list.map((i) => [
        i.invoiceNumber,
        humanize(i.invoiceType),
        [...new Set(i.items.map((x) => lookups.collectionCategoryName(x.collectionCategoryId)))].join('; '),
        payer(i),
        humanize(i.payerType),
        lookups.buildingName(i.buildingId),
        units(i).join('; '),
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
  // reminders go out for collection invoices; rent has its own reminders
  const openSelected = invoices.filter((i) => selected.includes(i.id) && i.invoiceType !== 'RENT' && OPEN_COLLECTION.includes(i.invoiceStatus));

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="sr-only">Collection invoices</h1>
          <p className="text-sm text-muted-foreground">Rent and building charges billed to tenants and landlords</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ghost" asChild title="Building charges">
            <Link href="/collection/charges">
              <Settings2 className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">Charges</span>
            </Link>
          </Button>
          <DownloadButton
            size="sm"
            label="Excel"
            title="Building-charge invoices for the building, status and month filters (rent invoices are exported from Rent)"
            run={() =>
              download(
                '/collection/invoice/export',
                {
                  buildingId: f.buildingId,
                  invoiceStatus: f.status ? [f.status] : undefined,
                  fromDate: f.month ? `${f.month}-01` : undefined,
                  toDate: f.month ? `${f.month}-${String(new Date(Number(f.month.slice(0, 4)), Number(f.month.slice(5, 7)), 0).getDate()).padStart(2, '0')}` : undefined,
                },
                `collection-invoices-${lookups.today}.xlsx`
              )
            }
          />
          <Button size="sm" variant="outline" onClick={exportRows} disabled={loading} title={selected.length ? `Export ${selected.length} selected` : 'Export invoices matching the filters (CSV)'}>
            <Download className="h-4 w-4 sm:mr-1" />
            <span className="hidden sm:inline">{selected.length ? `Export (${selected.length})` : 'Export'}</span>
          </Button>
          {can('COLLECTION_PAYMENT', 'CREATE') && (
            <Button size="sm" variant="outline" onClick={() => setDialog('pay')} title="Record payment">
              <Banknote className="h-4 w-4 sm:mr-1" />
              <span className="hidden sm:inline">Record payment</span>
            </Button>
          )}
          {can('COLLECTION_INVOICE', 'CREATE') && (
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('generate')}>
              <Zap className="h-4 w-4 mr-1" /> Generate
            </Button>
          )}
        </div>
      </div>

      <StatStrip
        loading={loading}
        items={[
          { label: `Billed · ${monthLabel}`, value: money(billed) },
          { label: `Collected · ${monthLabel}`, value: money(collected), tone: 'text-emerald-700' },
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
          {loadingLines && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> Loading invoice lines for this filter…
            </p>
          )}
          {selected.length > 0 && (
            <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-4 py-2 text-sm">
              <span>
                {selected.length} selected, {openSelected.length} unpaid
              </span>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" disabled={!openSelected.length || !can('COLLECTION_INVOICE', 'UPDATE')} onClick={() => setDialog('remind')}>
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
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeleton cols={11} />
              ) : pageRows.length === 0 ? (
                <EmptyRow cols={11} text="No invoices match these filters." />
              ) : (
                pageRows.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>
                      <input type="checkbox" checked={selected.includes(i.id)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, i.id] : s.filter((x) => x !== i.id)))} />
                    </TableCell>
                    <TableCell>
                      <RowLink href={i.href ?? `/collection/invoices/${i.id}`}>{i.invoiceNumber}</RowLink>
                      <div className="text-xs text-muted-foreground">{humanize(i.invoiceType)}{i.billingCycle && i.invoiceType === 'RECURRING' ? ` · ${humanize(i.billingCycle)}` : ''}</div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {[...new Set(i.items.map((x) => x.collectionCategoryId))].map((c) => (
                          <span key={c ?? 'none'} className="rounded-full bg-emerald-50 px-1.5 py-0 text-[10px] font-medium text-emerald-700">
                            {lookups.collectionCategoryName(c)}
                          </span>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell>
                      {payer(i)}
                      {i.payerContact && <div className="text-xs text-muted-foreground">{i.payerContact}</div>}
                      <div className="mt-0.5">
                        <FinBadge status={i.payerType} className="text-[10px] px-1.5 py-0" />
                      </div>
                    </TableCell>
                    <TableCell>
                      {lookups.buildingName(i.buildingId)}
                    </TableCell>
                    <TableCell className="max-w-48">
                      <UnitList labels={units(i)} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDate(i.periodStart).slice(3)}</TableCell>
                    <TableCell className={`whitespace-nowrap ${i.invoiceStatus === 'OVERDUE' ? 'text-red-600 font-medium' : ''}`}>{fmtDate(i.dueDate)}<div className="text-xs font-normal text-muted-foreground">Issued {fmtDate(i.issueDate)}</div></TableCell>
                    <TableCell className="text-right tabular-nums">{amt(i.totalAmount)}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(i.paidAmount)}</TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">{amt(i.balanceAmount)}</TableCell>
                    <TableCell>
                      <FinBadge status={i.invoiceStatus} />
                      {i.lastReminderAt && <div className="mt-0.5 text-[10px] text-muted-foreground">Reminded {fmtDate(i.lastReminderAt)}</div>}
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
        onConfirm={async (message) => {
          const ids = openSelected.map((i) => i.id);
          const ok = await attempt(() => collectionApi.sendReminders(ids, message || undefined), `${ids.length} reminder(s) sent`);
          if (ok === false) return false;
          setData((d) => (d ?? []).map((i) => (ids.includes(i.id) ? { ...i, lastReminderAt: new Date().toISOString() } : i)));
          setSelected([]);
        }}
      />
      <GenerateInvoicesDialog open={dialog === 'generate'} onOpenChange={(o) => !o && setDialog(null)} onDone={reload} />
      <RecordCollectionPaymentDialog open={dialog === 'pay'} onOpenChange={(o) => !o && setDialog(null)} invoices={invoices} onSaved={() => (setDetails({}), reload())} />
    </div>
  );
}

function UnitList({ labels }: { labels: string[] }) {
  if (!labels.length) return <span className="text-muted-foreground">—</span>;
  return (
    <span title={labels.join(', ')}>
      {labels.slice(0, 2).join(', ')}
      {labels.length > 2 && <span className="text-xs text-muted-foreground"> +{labels.length - 2} more</span>}
    </span>
  );
}

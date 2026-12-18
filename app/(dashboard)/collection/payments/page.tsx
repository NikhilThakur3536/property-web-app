'use client';

import { DownloadButton } from '@/components/finance/download-button';
import { download, downloadFile } from '@/lib/finance/http';
import { useMemo, useState } from 'react';
import { Check, Clock, Paperclip, Plus, Receipt, Undo2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { RENT_CATEGORY_ID, collectionApi, lookups } from '@/lib/finance/api';
import { usePermissions } from '@/components/finance/permissions';
import type { CollectionPayment } from '@/lib/finance/types';
import { ActionDialog, BuildingSelect, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Pager, Panel, RowLink, StatCard, TableSkeleton, amt, attempt, fmtDate, humanize, money, useQuery } from '@/components/finance/ui';
import { PaymentInfoText } from '@/components/finance/payment-details';
import { RecordCollectionPaymentDialog } from '@/components/finance/collection-dialogs';

const PER_PAGE = 10;

export default function CollectionPaymentsPage() {
  const { can, domainWide } = usePermissions();
  const withRent = can('RENT_PAYMENT');
  const { data, loading, reload } = useQuery(() => collectionApi.listPayments({}, { includeRent: withRent }));
  const { data: invoices, reload: reloadInvoices } = useQuery(() => collectionApi.listInvoices({}, { includeRent: can('RENT_INVOICE') }));
  const [f, setF] = useState({ status: '', method: '', buildingId: '', categoryId: '' });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [review, setReview] = useState<{ p: CollectionPayment; approve: boolean } | null>(null);
  const [refunding, setRefunding] = useState<CollectionPayment | null>(null);
  const [refundDate, setRefundDate] = useState(lookups.today);
  const refresh = () => {
    reload();
    reloadInvoices();
  };
  // collection payments do not carry their charge categories, so the filter is Rent vs building charges
  const SOURCES = [
    { value: RENT_CATEGORY_ID, label: 'Rent' },
    { value: 'COLLECTION', label: 'Building charges' },
  ];

  const rows = useMemo(
    () => (data ?? []).filter((p) => (!f.status || p.paymentStatus === f.status) && (!f.method || p.method === f.method) && (!f.buildingId || p.buildingId === f.buildingId) && (!f.categoryId || (f.categoryId === RENT_CATEGORY_ID ? p.source === 'RENT' : p.source !== 'RENT'))),
    [data, f]
  );
  const pending = (data ?? []).filter((p) => p.paymentStatus === 'PENDING_VERIFICATION');
  const month = lookups.today.slice(0, 7);
  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const received = (data ?? []).filter((p) => p.paymentStatus === 'COMPLETED' && p.paymentDate.startsWith(month));
  const invNo = (id: string) => invoices?.find((i) => i.id === id)?.invoiceNumber ?? id.slice(0, 8).toUpperCase();
  const invHref = (p: CollectionPayment, id: string) => (p.source === 'RENT' ? `/rent/invoices/${id}` : `/collection/invoices/${id}`);
  const canVerify = (p: CollectionPayment) => can(p.source === 'RENT' ? 'RENT_PAYMENT' : 'COLLECTION_PAYMENT', 'APPROVE');
  const canRefund = (p: CollectionPayment) => domainWide && can(p.source === 'RENT' ? 'RENT_PAYMENT' : 'COLLECTION_PAYMENT', 'UPDATE');

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Collection payments"
        subtitle="Every payment received for rent and building charges: online, by uploaded proof or recorded by staff"
        actions={
          <>
            <DownloadButton label="Export" run={() => download('/collection/payment/export', { buildingId: f.buildingId, paymentStatus: f.status }, `collection-payments-${lookups.today}.xlsx`)} />
            {can('COLLECTION_PAYMENT', 'CREATE') && (
              <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setOpen(true)}>
                <Plus className="h-4 w-4 mr-1" /> Record payment
              </Button>
            )}
          </>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Waiting for verification" value={pending.length} hint={money(pending.reduce((a, p) => a + p.amount, 0))} icon={Clock} tone="bg-amber-100 text-amber-700" loading={loading} />
        <StatCard label={`Received in ${monthLabel}`} value={money(received.reduce((a, p) => a + p.amount, 0))} hint={`${received.length} payment(s) this month`} icon={Receipt} tone="bg-emerald-100 text-emerald-700" loading={loading} />
        <StatCard label="Paid online" value={`${Math.round(((data ?? []).filter((p) => p.method === 'STRIPE').length / Math.max(1, (data ?? []).length)) * 100)}%`} hint="Share of all payments" icon={Receipt} loading={loading} />
      </div>
      <Panel>
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row gap-3">
            <NativeSelect value={f.status} onChange={(v) => { setF({ ...f, status: v }); setPage(1); }} options={['PENDING', 'PENDING_VERIFICATION', 'COMPLETED', 'FAILED', 'REJECTED', 'REFUNDED']} placeholder="All statuses" className="sm:w-56" />
            <NativeSelect value={f.method} onChange={(v) => { setF({ ...f, method: v }); setPage(1); }} options={['STRIPE', 'BANK_TRANSFER', 'CHEQUE', 'CASH', 'UPI', 'CARD', 'OTHER']} placeholder="All methods" className="sm:w-44" />
            <NativeSelect value={f.categoryId} onChange={(v) => { setF({ ...f, categoryId: v }); setPage(1); }} options={SOURCES} placeholder="All categories" className="sm:w-48" />
            <BuildingSelect value={f.buildingId} onChange={(v) => { setF({ ...f, buildingId: v }); setPage(1); }} />
          </div>
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead>Receipt</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Payer</TableHead>
                <TableHead>Building</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Invoices</TableHead>
                <TableHead className="text-right">Amount (AED)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeleton cols={10} />
              ) : rows.length === 0 ? (
                <EmptyRow cols={10} />
              ) : (
                rows.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <span className="font-medium">{p.receiptNumber}</span>
                      <div className="text-xs text-muted-foreground">{p.reference}</div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDate(p.paymentDate)}</TableCell>
                    <TableCell>
                      {p.payerName || lookups.personName(p.payerUserId)}
                      <div className="text-xs text-muted-foreground">{p.payerType.toLowerCase()}</div>
                    </TableCell>
                    <TableCell>
                      {lookups.buildingName(p.buildingId)}
                      {p.propertyId && <div className="text-xs text-muted-foreground">{lookups.unitLabel(p.propertyId)}</div>}
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">{p.source === 'RENT' ? 'Rent' : 'Building charges'}</span>
                      {p.description && <div className="mt-0.5 text-xs text-muted-foreground">{p.description}</div>}
                    </TableCell>
                    <TableCell>
                      {humanize(p.method)}
                      <div className="text-xs text-muted-foreground">by {p.recordedByType.toLowerCase().replace('_', ' ')}</div>
                      <PaymentInfoText info={p} />
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        {p.allocations.length ? (
                          p.allocations.map((a) => (
                            <RowLink key={a.collectionInvoiceId} href={invHref(p, a.collectionInvoiceId)}>
                              {invNo(a.collectionInvoiceId)}
                            </RowLink>
                          ))
                        ) : p.rentInvoiceRef ? (
                          <span className="font-medium">{p.rentInvoiceRef}</span>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{amt(p.amount)}</TableCell>
                    <TableCell>
                      <FinBadge status={p.paymentStatus} />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {p.paymentStatus === 'COMPLETED' && p.source !== 'DIRECT' && (
                          <DownloadButton
                            size="icon"
                            variant="ghost"
                            title="Receipt PDF"
                            icon={<Receipt className="h-4 w-4" />}
                            run={() => downloadFile(p.source === 'RENT' ? `/rent/payment/${p.id}/receipt/download` : `/collection/payment/${p.id}/receipt-pdf`, `receipt-${p.receiptNumber}.pdf`)}
                          />
                        )}
                        {p.proofMediaId && !p.proofUrl && (
                          <span className="inline-flex h-9 w-9 items-center justify-center text-muted-foreground" title="Proof uploaded">
                            <Paperclip className="h-4 w-4" />
                          </span>
                        )}
                        {p.paymentStatus === 'COMPLETED' && p.method !== 'STRIPE' && canRefund(p) && (
                          <Button size="icon" variant="ghost" title="Mark refunded" onClick={() => {
                            setRefundDate(lookups.today);
                            setRefunding(p);
                          }} aria-label="Mark refunded">
                            <Undo2 className="h-4 w-4" />
                          </Button>
                        )}
                        {p.paymentStatus === 'PENDING_VERIFICATION' && canVerify(p) && (
                          <>
                            <Button size="icon" variant="ghost" className="text-emerald-700" title="Approve" onClick={() => setReview({ p, approve: true })} aria-label="Approve">
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="text-red-600" title="Reject" onClick={() => setReview({ p, approve: false })} aria-label="Reject">
                              <X className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pager page={page} total={rows.length} perPage={PER_PAGE} onChange={setPage} />
        </div>
      </Panel>
      <RecordCollectionPaymentDialog
        open={open}
        onOpenChange={setOpen}
        invoices={invoices ?? []}
        onSaved={refresh}
      />
      <ActionDialog
        open={!!review}
        onOpenChange={(o) => !o && setReview(null)}
        title={review?.approve ? 'Approve payment proof' : 'Reject payment proof'}
        description={
          review?.approve
            ? `Marks ${money(review.p.amount)} from ${review.p.payerName || lookups.personName(review.p.payerUserId)} as received, applies it to the invoice and emails a receipt.`
            : 'The payer is emailed with your reason and asked to upload again.'
        }
        destructive={!review?.approve}
        reasonLabel={review?.approve ? undefined : 'Reason'}
        reasonRequired={!review?.approve}
        confirmLabel={review?.approve ? 'Approve' : 'Reject'}
        onConfirm={async (reason) => {
          if (!review) return;
          const ok = await attempt(() => collectionApi.verifyPayment(review.p, review.approve, reason || undefined), review.approve ? 'Payment approved' : 'Proof rejected');
          if (ok === false) return false;
          refresh();
        }}
      />
      <ActionDialog
        open={!!refunding}
        onOpenChange={(o) => !o && setRefunding(null)}
        title="Mark payment refunded"
        description={refunding ? `Records that ${money(refunding.amount)} was paid back. The invoice balance goes back up by the amount this payment covered.` : ''}
        destructive
        reasonLabel="Reason"
        confirmLabel="Mark refunded"
        onConfirm={async (reason) => {
          if (!refunding) return;
          const ok = await attempt(() => collectionApi.refundPayment(refunding, reason || undefined, refundDate || undefined), 'Payment marked refunded');
          if (ok === false) return false;
          refresh();
        }}
      >
        <Field label="Refund date" hint="Not before the payment date or in the future.">
          <Input type="date" value={refundDate} min={refunding?.paymentDate || undefined} max={lookups.today} onChange={(e) => setRefundDate(e.target.value)} />
        </Field>
      </ActionDialog>
    </div>
  );
}

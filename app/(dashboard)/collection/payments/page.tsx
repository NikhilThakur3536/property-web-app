'use client';

import { useMemo, useState } from 'react';
import { Check, Clock, Eye, Plus, Receipt, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { collectionApi, lookups } from '@/lib/finance/api';
import type { CollectionPayment } from '@/lib/finance/types';
import { ActionDialog, BuildingSelect, EmptyRow, FinBadge, NativeSelect, PageHeader, Pager, Panel, RowLink, StatCard, TableSkeleton, amt, fmtDate, humanize, money, useQuery } from '@/components/finance/ui';
import { RecordCollectionPaymentDialog, applyCollectionPayment } from '@/components/finance/collection-dialogs';

const PER_PAGE = 10;

export default function CollectionPaymentsPage() {
  const { data, setData, loading } = useQuery(() => collectionApi.listPayments());
  const { data: invoices, setData: setInvoices } = useQuery(() => collectionApi.listInvoices());
  const { data: categories } = useQuery(() => collectionApi.listCategories());
  const [f, setF] = useState({ status: '', method: '', buildingId: '', categoryId: '' });
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [review, setReview] = useState<{ p: CollectionPayment; approve: boolean } | null>(null);

  const rows = useMemo(
    () => (data ?? []).filter((p) => (!f.status || p.paymentStatus === f.status) && (!f.method || p.method === f.method) && (!f.buildingId || p.buildingId === f.buildingId) && (!f.categoryId || (p.categoryIds ?? []).includes(f.categoryId))),
    [data, f]
  );
  const pending = (data ?? []).filter((p) => p.paymentStatus === 'PENDING_VERIFICATION');
  const nov = (data ?? []).filter((p) => p.paymentStatus === 'COMPLETED' && p.paymentDate.startsWith('2026-11'));
  const invNo = (id: string) => invoices?.find((i) => i.id === id)?.invoiceNumber ?? id;

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Collection payments"
        subtitle="Every payment received — rent, service charges, utilities, parking, amenities and fees — online, by uploaded proof or recorded by admins"
        actions={
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Record payment
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Waiting for verification" value={pending.length} hint={money(pending.reduce((a, p) => a + p.amount, 0))} icon={Clock} tone="bg-amber-100 text-amber-700" loading={loading} />
        <StatCard label="Received in Nov 2026" value={money(nov.reduce((a, p) => a + p.amount, 0))} hint={`${nov.length} payment(s)`} icon={Receipt} tone="bg-emerald-100 text-emerald-700" loading={loading} />
        <StatCard label="Paid online" value={`${Math.round(((data ?? []).filter((p) => p.method === 'STRIPE').length / Math.max(1, (data ?? []).length)) * 100)}%`} hint="Share of all payments" icon={Receipt} loading={loading} />
      </div>
      <Panel>
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row gap-3">
            <NativeSelect value={f.status} onChange={(v) => { setF({ ...f, status: v }); setPage(1); }} options={['PENDING_VERIFICATION', 'COMPLETED', 'REJECTED', 'REFUNDED']} placeholder="All statuses" className="sm:w-56" />
            <NativeSelect value={f.method} onChange={(v) => { setF({ ...f, method: v }); setPage(1); }} options={['STRIPE', 'BANK_TRANSFER', 'CHEQUE', 'CASH']} placeholder="All methods" className="sm:w-44" />
            <NativeSelect value={f.categoryId} onChange={(v) => { setF({ ...f, categoryId: v }); setPage(1); }} options={(categories ?? []).map((c) => ({ value: c.id, label: c.name }))} placeholder="All categories" className="sm:w-48" />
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
                      {lookups.personName(p.payerUserId)}
                      <div className="text-xs text-muted-foreground">{p.payerType.toLowerCase()}</div>
                    </TableCell>
                    <TableCell>
                      {lookups.buildingName(p.buildingId)}
                      {p.propertyId && <div className="text-xs text-muted-foreground">{lookups.unitLabel(p.propertyId)}</div>}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {(p.categoryIds ?? []).map((c) => (
                          <span key={c} className="inline-flex whitespace-nowrap rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">
                            {lookups.collectionCategoryName(c)}
                          </span>
                        ))}
                      </div>
                      {p.description && <div className="mt-0.5 text-xs text-muted-foreground">{p.description}</div>}
                    </TableCell>
                    <TableCell>
                      {humanize(p.method)}
                      <div className="text-xs text-muted-foreground">by {p.recordedByType.toLowerCase().replace('_', ' ')}</div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        {p.allocations.length ? (
                          p.allocations.map((a) => <RowLink key={a.collectionInvoiceId} href={`/collection/invoices/${a.collectionInvoiceId}`}>{invNo(a.collectionInvoiceId)}</RowLink>)
                        ) : p.rentInvoiceRef ? (
                          <span className="font-medium">{p.rentInvoiceRef}</span>
                        ) : (
                          <span className="text-muted-foreground">{p.source === 'DIRECT' ? 'No invoice' : '—'}</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{amt(p.amount)}</TableCell>
                    <TableCell>
                      <FinBadge status={p.paymentStatus} />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {p.proofName && (
                          <Button size="icon" variant="ghost" title={p.proofName} onClick={() => toast.info(`Proof: ${p.proofName}`)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                        )}
                        {p.paymentStatus === 'PENDING_VERIFICATION' && (
                          <>
                            <Button size="icon" variant="ghost" className="text-emerald-700" title="Approve" onClick={() => setReview({ p, approve: true })}>
                              <Check className="h-4 w-4" />
                            </Button>
                            <Button size="icon" variant="ghost" className="text-red-600" title="Reject" onClick={() => setReview({ p, approve: false })}>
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
        onSaved={(p) => {
          setData((d) => [p, ...(d ?? [])]);
          setInvoices((i) => applyCollectionPayment(i ?? [], p));
        }}
      />
      <ActionDialog
        open={!!review}
        onOpenChange={(o) => !o && setReview(null)}
        title={review?.approve ? 'Approve payment proof' : 'Reject payment proof'}
        description={
          review?.approve
            ? `Marks ${money(review.p.amount)} from ${lookups.personName(review.p.payerUserId)} as received, applies it to the invoice and emails a receipt.`
            : 'The payer is emailed with your reason and asked to upload again.'
        }
        destructive={!review?.approve}
        reasonLabel={review?.approve ? undefined : 'Reason'}
        reasonRequired={!review?.approve}
        confirmLabel={review?.approve ? 'Approve' : 'Reject'}
        onConfirm={() => {
          if (!review) return;
          const status = review.approve ? 'COMPLETED' : 'REJECTED';
          setData((d) => (d ?? []).map((x) => (x.id === review.p.id ? { ...x, paymentStatus: status } : x)));
          if (review.approve) setInvoices((i) => applyCollectionPayment(i ?? [], review.p));
          toast.success(review.approve ? 'Payment approved' : 'Proof rejected');
        }}
      />
    </div>
  );
}

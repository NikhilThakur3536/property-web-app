'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Ban, Bell, FileText, HandCoins, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { collectionApi, lookups } from '@/lib/finance/api';
import type { CollectionInvoice } from '@/lib/finance/types';
import { ActionDialog, CALC_TYPE_LABEL, DemoNotice, EmptyRow, FinBadge, KV, PageHeader, Panel, amt, fmtDate, humanize, money, useQuery } from '@/components/finance/ui';
import { OPEN_COLLECTION, RecordCollectionPaymentDialog, applyCollectionPayment } from '@/components/finance/collection-dialogs';
import { RelatedJournals } from '@/components/finance/journal-view';

type D = 'pay' | 'remind' | 'waive' | 'cancel' | null;

export default function CollectionInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const { data: inv, setData: setInv, loading } = useQuery(() => collectionApi.getInvoice(id), [id]);
  const { data: payments, setData: setPayments } = useQuery(() => collectionApi.listPayments());
  const { data: log, setData: setLog } = useQuery(() => collectionApi.listReminders(id), [id]);
  const [dialog, setDialog] = useState<D>(null);

  if (!inv) return <div className="p-6">{loading ? <Skeleton className="h-64 w-full" /> : <p className="text-muted-foreground">Invoice not found.</p>}</div>;

  const payer = lookups.personById(inv.payerUserId);
  const isOpen = OPEN_COLLECTION.includes(inv.invoiceStatus);
  const invPayments = (payments ?? []).filter((p) => p.allocations.some((a) => a.collectionInvoiceId === id));
  const update = (p: Partial<CollectionInvoice>) => setInv((x) => (x ? { ...x, ...p } : x));
  const byUnit = [...new Set(inv.items.map((i) => i.propertyId))];

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title={`Invoice ${inv.invoiceNumber}`}
        subtitle={`${lookups.buildingName(inv.buildingId)} · ${payer?.name ?? '—'} (${inv.payerType.toLowerCase()})`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/collection">
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Link>
            </Button>
            <Button variant="outline" onClick={() => toast.info('Opens collection/invoice/:id/pdf')}>
              <FileText className="h-4 w-4 mr-1" /> PDF
            </Button>
            {isOpen && (
              <>
                <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('pay')}>
                  <HandCoins className="h-4 w-4 mr-1" /> Record payment
                </Button>
                <Button variant="outline" onClick={() => setDialog('remind')}>
                  <Bell className="h-4 w-4 mr-1" /> Remind
                </Button>
                <Button variant="outline" onClick={() => setDialog('waive')}>
                  <Sparkles className="h-4 w-4 mr-1" /> Waive
                </Button>
                {inv.paidAmount === 0 && (
                  <Button variant="destructive" onClick={() => setDialog('cancel')}>
                    <Ban className="h-4 w-4 mr-1" /> Cancel
                  </Button>
                )}
              </>
            )}
          </>
        }
      />
      <DemoNotice />

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel
          title={
            <span className="flex items-center justify-between w-full">
              Summary <FinBadge status={inv.invoiceStatus} />
            </span>
          }
        >
          <KV
            rows={[
              ['Type', humanize(inv.invoiceType)],
              ['Building', lookups.buildingName(inv.buildingId)],
              ['Units', <span key="u" className="text-right">{byUnit.map((u) => lookups.unitLabel(u)).join(', ')}</span>],
              ['Period', `${fmtDate(inv.periodStart)} – ${fmtDate(inv.periodEnd)}`],
              ['Issued', fmtDate(inv.issueDate)],
              ['Due', fmtDate(inv.dueDate)],
              ['Last reminder', inv.lastReminderAt ? fmtDate(inv.lastReminderAt, true) : '—'],
            ]}
          />
        </Panel>
        <Panel title="Amounts">
          <KV
            rows={[
              ['Subtotal', money(inv.subtotal)],
              ['VAT', money(inv.taxAmount)],
              ['Late fee', money(inv.lateFeeAmount)],
              ['Total', money(inv.totalAmount)],
              ['Paid', money(inv.paidAmount)],
              ['Balance', <span key="b" className={inv.balanceAmount > 0 ? 'text-red-600' : 'text-emerald-700'}>{money(inv.balanceAmount)}</span>],
            ]}
          />
        </Panel>
        <Panel title="Payer">
          <KV
            rows={[
              ['Name', payer?.name ?? '—'],
              ['Role', <FinBadge key="r" status={inv.payerType} />],
              ['Email', payer?.email ?? '—'],
              ['Phone', payer?.phone ?? '—'],
              ['Units on invoice', byUnit.length],
            ]}
          />
        </Panel>
      </div>

      <Panel title="Lines">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Unit</TableHead>
              <TableHead>Charge</TableHead>
              <TableHead>Calculation</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">Rate</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">VAT</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {inv.items.map((it) => (
              <TableRow key={it.id}>
                <TableCell className="font-medium">{lookups.unitLabel(it.propertyId)}</TableCell>
                <TableCell>
                  {it.name}
                  <div className="text-xs text-muted-foreground">{lookups.collectionCategoryName(it.collectionCategoryId)}</div>
                </TableCell>
                <TableCell>{CALC_TYPE_LABEL[it.calcType] ?? it.calcType}</TableCell>
                <TableCell className="text-right tabular-nums">{it.calcType === 'PER_AREA' ? `${it.quantity} sq ft` : it.quantity}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(it.unitAmount)}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(it.amount)}</TableCell>
                <TableCell className="text-right tabular-nums">{it.taxAmount ? `${amt(it.taxAmount)} (${it.taxPercent}%)` : '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={5} className="text-right">
                Total
              </TableCell>
              <TableCell className="text-right tabular-nums">{amt(inv.subtotal)}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(inv.taxAmount)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Payments">
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead>Receipt</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {invPayments.length === 0 ? (
                <EmptyRow cols={5} text="No payments yet." />
              ) : (
                invPayments.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="font-medium">{p.receiptNumber}</TableCell>
                    <TableCell>{fmtDate(p.paymentDate)}</TableCell>
                    <TableCell>
                      {humanize(p.method)}
                      <div className="text-xs text-muted-foreground">by {p.recordedByType.toLowerCase().replace('_', ' ')}</div>
                    </TableCell>
                    <TableCell>
                      <FinBadge status={p.paymentStatus} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{amt(p.allocations.find((a) => a.collectionInvoiceId === id)?.amount)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Panel>
        <Panel title="Emails & reminders">
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead>Sent</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!log?.length ? (
                <EmptyRow cols={4} text="Nothing sent yet." />
              ) : (
                log.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="whitespace-nowrap">{fmtDate(r.sentAt, true)}</TableCell>
                    <TableCell>{humanize(r.reminderType)}</TableCell>
                    <TableCell className="max-w-48 truncate">{r.recipient}</TableCell>
                    <TableCell>
                      <FinBadge status={r.deliveryStatus} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Panel>
      </div>

      <RelatedJournals sourceId={inv.id} />

      <RecordCollectionPaymentDialog
        open={dialog === 'pay'}
        onOpenChange={(o) => !o && setDialog(null)}
        invoices={[inv]}
        fixedInvoice={inv}
        onSaved={(p) => {
          setInv((x) => (x ? applyCollectionPayment([x], p)[0] : x));
          setPayments((ps) => [p, ...(ps ?? [])]);
        }}
      />
      <ActionDialog
        open={dialog === 'remind'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Send reminder"
        description={`Emails ${payer?.email ?? 'the payer'} the invoice PDF with the balance of ${money(inv.balanceAmount)}.`}
        reasonLabel="Message (optional)"
        confirmLabel="Send"
        onConfirm={() => {
          const now = new Date().toISOString();
          update({ lastReminderAt: now });
          setLog((l) => [{ id: `m-${now}`, collectionInvoiceId: inv.id, reminderType: 'MANUAL', channel: 'EMAIL', recipient: payer?.email ?? '', deliveryStatus: 'SENT', sentAt: now }, ...(l ?? [])]);
          toast.success('Reminder sent');
        }}
      />
      <ActionDialog
        open={dialog === 'waive'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Waive balance"
        description={`Forgives ${money(inv.balanceAmount)}. The books record it as a waiver against income.`}
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Waive"
        onConfirm={() => {
          update({ invoiceStatus: 'WAIVED', balanceAmount: 0 });
          toast.success('Invoice waived');
        }}
      />
      <ActionDialog
        open={dialog === 'cancel'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Cancel invoice"
        description="Use when the invoice was issued in error. Its journal is reversed on the cancel date."
        destructive
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Cancel invoice"
        onConfirm={() => {
          update({ invoiceStatus: 'CANCELLED', balanceAmount: 0 });
          toast.success('Invoice cancelled');
        }}
      />
    </div>
  );
}

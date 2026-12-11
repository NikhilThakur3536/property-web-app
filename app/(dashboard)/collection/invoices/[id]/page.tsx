'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Ban, Bell, HandCoins, Percent, RefreshCw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { collectionApi, lookups } from '@/lib/finance/api';
import { usePermissions } from '@/components/finance/permissions';
import { ActionDialog, CALC_TYPE_LABEL, EmptyRow, FinBadge, Field, KV, PageHeader, Panel, amt, attempt, fmtDate, humanize, money, useQuery } from '@/components/finance/ui';
import { OPEN_COLLECTION, RecordCollectionPaymentDialog } from '@/components/finance/collection-dialogs';
import { RelatedJournals } from '@/components/finance/journal-view';

type D = 'pay' | 'remind' | 'waive' | 'cancel' | 'discount' | 'regenerate' | null;

export default function CollectionInvoicePage() {
  const { id } = useParams<{ id: string }>();
  const { data: inv, setData: setInv, loading } = useQuery(() => collectionApi.getInvoice(id), [id]);
  const { data: payments, reload: reloadPayments } = useQuery(() => collectionApi.listPayments({ collectionInvoiceId: id }, { includeRent: false }), [id]);
  const { data: log, reload: reloadLog } = useQuery(() => collectionApi.listReminders(id), [id]);
  const [dialog, setDialog] = useState<D>(null);
  const [discount, setDiscount] = useState('');
  const { can } = usePermissions();

  if (!inv) return <div className="p-6">{loading ? <Skeleton className="h-64 w-full" /> : <p className="text-muted-foreground">Invoice not found.</p>}</div>;

  const person = lookups.personById(inv.payerUserId);
  const payer = { name: inv.payerName || person?.name || '—', email: person?.email, phone: person?.phone };
  const isOpen = OPEN_COLLECTION.includes(inv.invoiceStatus);
  const invPayments = payments ?? [];
  const canEdit = can('COLLECTION_INVOICE', 'UPDATE');
  const canClose = can('COLLECTION_INVOICE', 'CLOSE');
  const byUnit = [...new Set(inv.items.map((i) => i.propertyId))];

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        inTopbar
        title={`Invoice ${inv.invoiceNumber}`}
        subtitle={`${lookups.buildingName(inv.buildingId)} · ${payer.name} (${inv.payerType.toLowerCase()})`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/collection">
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Link>
            </Button>
            {isOpen && (
              <>
                {can('COLLECTION_PAYMENT', 'CREATE') && (
                  <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('pay')}>
                    <HandCoins className="h-4 w-4 mr-1" /> Record payment
                  </Button>
                )}
                {canEdit && (
                  <>
                    <Button variant="outline" onClick={() => setDialog('remind')}>
                      <Bell className="h-4 w-4 mr-1" /> Remind
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setDiscount(String(inv.discountAmount || ''));
                        setDialog('discount');
                      }}
                    >
                      <Percent className="h-4 w-4 mr-1" /> Discount
                    </Button>
                    {inv.paidAmount === 0 && inv.invoiceType !== 'COST_RECOVERY' && (
                      <Button variant="outline" onClick={() => setDialog('regenerate')} title="Rebuild the lines from the current charges and occupancy">
                        <RefreshCw className="h-4 w-4 mr-1" /> Rebuild
                      </Button>
                    )}
                  </>
                )}
                {canClose && (
                  <Button variant="outline" onClick={() => setDialog('waive')}>
                    <Sparkles className="h-4 w-4 mr-1" /> Waive
                  </Button>
                )}
                {canClose && inv.paidAmount === 0 && (
                  <Button variant="destructive" onClick={() => setDialog('cancel')}>
                    <Ban className="h-4 w-4 mr-1" /> Cancel
                  </Button>
                )}
              </>
            )}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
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
              ['Discount', inv.discountAmount ? `− ${money(inv.discountAmount)}` : '—'],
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
              ['Name', payer.name],
              ['Role', <FinBadge key="r" status={inv.payerType} />],
              ['Email', payer.email || '—'],
              ['Phone', payer.phone || '—'],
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

      <div className="grid gap-4 lg:grid-cols-2">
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
                    <TableCell className="text-right tabular-nums">{amt(p.allocations.find((a) => a.collectionInvoiceId === id)?.amount ?? p.amount)}</TableCell>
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
        onSaved={async () => {
          reloadPayments();
          setInv(await collectionApi.getInvoice(id).catch(() => inv));
        }}
      />
      <ActionDialog
        open={dialog === 'remind'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Send reminder"
        description={`Emails ${payer.email || 'the payer'} the invoice with the balance of ${money(inv.balanceAmount)}.`}
        reasonLabel="Message (optional)"
        confirmLabel="Send"
        onConfirm={async (message) => {
          const ok = await attempt(() => collectionApi.sendReminders([inv.id], message || undefined), 'Reminder sent');
          if (ok === false) return false;
          setInv({ ...inv, lastReminderAt: new Date().toISOString() });
          reloadLog();
        }}
      />
      <ActionDialog
        open={dialog === 'waive'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Waive balance"
        description={`Forgives ${money(inv.balanceAmount)}. The books record it as a waiver against income.${inv.invoiceType === 'COST_RECOVERY' ? ' The recharged supplier costs stay billed: cancel instead if they should be billed again.' : ''}`}
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Waive"
        onConfirm={async (reason) => {
          if (reason.length < 3) return (toast.error('Give a reason (at least 3 characters)'), false);
          const n = await attempt(() => collectionApi.waiveInvoice(inv.id, reason), 'Invoice waived');
          if (!n) return false;
          setInv({ ...n, payerName: inv.payerName });
        }}
      />
      <ActionDialog
        open={dialog === 'cancel'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Cancel invoice"
        description={
          inv.invoiceType === 'COST_RECOVERY'
            ? 'Use when the invoice was issued in error. Its journal is reversed and the supplier costs it recharged are released, so the next generate run can bill them again.'
            : 'Use when the invoice was issued in error. Its journal is reversed on the cancel date.'
        }
        destructive
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Cancel invoice"
        onConfirm={async (reason) => {
          if (reason.length < 3) return (toast.error('Give a reason (at least 3 characters)'), false);
          const n = await attempt(() => collectionApi.cancelInvoice(inv.id, reason), 'Invoice cancelled');
          if (!n) return false;
          setInv({ ...n, payerName: inv.payerName });
        }}
      />
      <ActionDialog
        open={dialog === 'discount'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Invoice discount"
        description={`Sets the discount on this invoice (total before discount ${money(inv.subtotal + inv.taxAmount + inv.lateFeeAmount)}). Totals and balance follow.`}
        reasonLabel="Note (optional)"
        confirmLabel="Save discount"
        onConfirm={async (note) => {
          const d = Number(discount || 0);
          if (!(d >= 0)) return (toast.error('Enter a valid amount'), false);
          const n = await attempt(() => collectionApi.adjustInvoice(inv.id, d, note || undefined), 'Discount saved');
          if (!n) return false;
          setInv({ ...n, payerName: inv.payerName });
        }}
      >
        <Field label="Discount (AED)">
          <Input type="number" min={0} step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </Field>
      </ActionDialog>
      <ActionDialog
        open={dialog === 'regenerate'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Rebuild invoice lines"
        description="Recalculates the lines from the building's current charges, unit overrides and occupancy. Only possible while nothing has been paid."
        confirmLabel="Rebuild"
        onConfirm={async () => {
          const n = await attempt(() => collectionApi.regenerateInvoice(inv.id), 'Invoice rebuilt');
          if (!n) return false;
          setInv({ ...n, payerName: inv.payerName });
        }}
      />
    </div>
  );
}

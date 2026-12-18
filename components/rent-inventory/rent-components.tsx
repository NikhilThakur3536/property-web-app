'use client';

import { DownloadButton } from '@/components/finance/download-button';
import { downloadFile } from '@/lib/finance/http';
import { PAYMENT_METHODS, PaymentDetailFields, PaymentInfoText, emptyPaymentDetails, resolvePaymentDetails, type PaymentDetailsState } from '@/components/finance/payment-details';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CheckCircle, FileText, Plus, RotateCcw, Trash2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi } from '@/lib/finance/api';
import {
  recordRentPayment,
  refundRentPayment,
  verifyRentPayment,
  type ChargeType,
  type InvoiceLine,
  type PaymentMethod,
  type RentAgreement,
  type RentCharge,
  type RentInvoice,
  type RentPayment,
} from '@/redux/actions/domain/rent';
import {
  ActionDialog,
  Field,
  NativeSelect,
  StatusBadge,
  TableSkeleton,
  fmtDate,
  humanize,
  invoiceBalance,
  money,
  personName,
  tr,
  unitName,
  useLang,
  useRun,
} from './shared';
import { EmptyState } from './rent-ui';

export const AGREEMENT_STATUSES = ['DRAFT', 'ACTIVE', 'ON_HOLD', 'ENDED', 'TERMINATED'] as const;
export const INVOICE_STATUSES = ['UPCOMING', 'DUE', 'OVERDUE', 'PARTIALLY_PAID', 'PAID', 'CANCELLED', 'WAIVED'] as const;
export const INVOICE_TYPES = ['RECURRING', 'ONE_OFF', 'FINAL_SETTLEMENT'] as const;
export const PAYMENT_STATUSES = ['PENDING', 'PENDING_VERIFICATION', 'COMPLETED', 'FAILED', 'REJECTED', 'REFUNDED'] as const;

const todayIso = () => new Date().toISOString().slice(0, 10);

/** Active cash and bank accounts, for "received into". Empty when accounting is off or not visible. */
export function useCashAccounts(open: boolean) {
  const [list, setList] = useState<{ value: string; label: string }[]>([]);
  useEffect(() => {
    if (!open) return;
    let live = true;
    accountingApi
      .listAccounts()
      .then((a) => live && setList(a.filter((x) => x.isCashOrBank && x.isActive && x.isPostingAllowed).map((x) => ({ value: x.id, label: `${x.name} (${x.code})` }))))
      .catch(() => live && setList([]));
    return () => {
      live = false;
    };
  }, [open]);
  return list;
}
export const CHARGE_TYPES = ['BASE_RENT', 'PARKING', 'AMENITY', 'SERVICE_CHARGE', 'UTILITY', 'TAX', 'OTHER'] as const;
export const BILLING_CYCLES = ['MONTHLY', 'QUARTERLY', 'SEMI_ANNUAL', 'ANNUAL'] as const;
export const OPEN_INVOICE = ['UPCOMING', 'DUE', 'OVERDUE', 'PARTIALLY_PAID'];

/* ---------------- Charges editor ---------------- */

export function emptyCharge(chargeType: ChargeType = 'OTHER'): RentCharge {
  return { chargeType, name: { en: chargeType === 'BASE_RENT' ? 'Base rent' : '', ar: '' }, calcType: 'FIXED', amount: 0 };
}

export function ChargesEditor({
  charges,
  onChange,
  showEffectiveFrom,
}: {
  charges: RentCharge[];
  onChange: (c: RentCharge[]) => void;
  showEffectiveFrom?: boolean;
}) {
  const up = (i: number, patch: Partial<RentCharge>) => onChange(charges.map((c, j) => (j === i ? { ...c, ...patch } : c)));
  return (
    <div className="space-y-3">
      {charges.map((c, i) => {
        const pct = c.calcType === 'PERCENT';
        const locked = !!c.id;
        return (
          <div
            key={c.id ?? `n${i}`}
            className={`grid grid-cols-2 md:grid-cols-12 gap-2 items-end rounded-lg border p-3 ${c.remove ? 'bg-red-50 opacity-60' : ''}`}
          >
            <Field label="Type" className="md:col-span-2">
              <NativeSelect value={c.chargeType} options={CHARGE_TYPES} disabled={locked} onChange={(v) => up(i, { chargeType: v as ChargeType })} />
            </Field>
            <Field label="Name (EN)" className="md:col-span-3">
              <Input value={c.name?.en ?? ''} disabled={locked} onChange={(e) => up(i, { name: { ...c.name, en: e.target.value } })} />
            </Field>
            <Field label="Name (AR)" className="md:col-span-2">
              <Input dir="rtl" value={c.name?.ar ?? ''} disabled={locked} onChange={(e) => up(i, { name: { ...c.name, ar: e.target.value } })} />
            </Field>
            <Field label="Calc" className="md:col-span-1">
              <NativeSelect
                value={c.calcType ?? 'FIXED'}
                options={['FIXED', 'PERCENT']}
                disabled={locked}
                onChange={(v) => up(i, v === 'PERCENT' ? { calcType: 'PERCENT', percentBase: c.percentBase ?? 'TAXABLE_SUBTOTAL' } : { calcType: 'FIXED' })}
              />
            </Field>
            <Field label={pct ? 'Percent %' : 'Amount'} className="md:col-span-2">
              <Input
                type="number"
                min={0}
                step="0.01"
                disabled={locked}
                value={(pct ? c.percent : c.amount) ?? ''}
                onChange={(e) => up(i, pct ? { percent: Number(e.target.value) } : { amount: Number(e.target.value) })}
              />
            </Field>
            <div className="md:col-span-2 flex items-center justify-between gap-2 h-9">
              {pct ? (
                <NativeSelect
                  value={c.percentBase ?? 'TAXABLE_SUBTOTAL'}
                  options={['TAXABLE_SUBTOTAL', 'SUBTOTAL', 'BASE_RENT']}
                  disabled={locked}
                  onChange={(v) => up(i, { percentBase: v as RentCharge['percentBase'] })}
                />
              ) : (
                <label className="flex items-center gap-1.5 text-xs">
                  <input type="checkbox" checked={!!c.isTaxable} disabled={locked} onChange={(e) => up(i, { isTaxable: e.target.checked })} />
                  Taxable
                </label>
              )}
              <Button
                type="button"
                size="icon"
                variant="ghost"
                title={locked ? (c.remove ? 'Keep' : 'Remove') : 'Delete'}
                onClick={() => (locked ? up(i, { remove: !c.remove }) : onChange(charges.filter((_, j) => j !== i)))} aria-label="Delete">
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </div>
            {showEffectiveFrom && !locked && (
              <Field label="Effective from (optional)" className="col-span-2 md:col-span-4">
                <Input type="date" value={c.effectiveFrom ?? ''} onChange={(e) => up(i, { effectiveFrom: e.target.value || null })} />
              </Field>
            )}
          </div>
        );
      })}
      <Button type="button" variant="outline" size="sm" onClick={() => onChange([...charges, emptyCharge()])}>
        <Plus className="h-4 w-4 mr-1" /> Add charge
      </Button>
    </div>
  );
}

export function chargesForApi(charges: RentCharge[], onlyChanges = false): RentCharge[] {
  return charges
    .filter((c) => (onlyChanges ? !c.id || c.remove : true))
    .map((c) => {
      if (c.id && c.remove) return { id: c.id, remove: true } as RentCharge;
      const out: RentCharge = { chargeType: c.chargeType, name: { en: c.name.en, ar: c.name.ar || c.name.en }, calcType: c.calcType ?? 'FIXED' };
      if (out.calcType === 'PERCENT') {
        out.percent = Number(c.percent ?? 0);
        out.percentBase = c.percentBase ?? 'TAXABLE_SUBTOTAL';
      } else {
        out.amount = Number(c.amount ?? 0);
        if (c.isTaxable) out.isTaxable = true;
      }
      if (c.effectiveFrom) out.effectiveFrom = c.effectiveFrom;
      return out;
    });
}

/* ---------------- Tables ---------------- */

export function AgreementsTable({ rows, loading }: { rows: RentAgreement[]; loading?: boolean }) {
  const lang = useLang();
  const COLS = 8;
  return (
    <div className="overflow-x-auto rounded-lg border bg-white">
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Agreement</TableHead>
            <TableHead>Unit</TableHead>
            <TableHead>Tenant</TableHead>
            <TableHead>Landlord</TableHead>
            <TableHead>Period</TableHead>
            <TableHead>Billing</TableHead>
            <TableHead className="text-right">Deposit</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={COLS} />
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={COLS}>
                <EmptyState title="No agreements found" text="Try another status or building, or create a new agreement." />
              </TableCell>
            </TableRow>
          ) : (
            rows.map((a) => (
              <TableRow key={a.id}>
                <TableCell>
                  <Link href={`/rent/agreements/${a.id}`} className="font-medium text-emerald-700 hover:underline whitespace-nowrap">
                    {a.agreementNumber || a.id.slice(0, 8)}
                  </Link>
                </TableCell>
                <TableCell>
                  <div className="font-medium">{unitName(a.property, lang, a.propertyId)}</div>
                  <div className="text-xs text-muted-foreground">{a.building ? tr(a.building.name, lang) : ''}</div>
                </TableCell>
                <TableCell>
                  <div>{personName(a.tenant, lang)}</div>
                  <div className="text-xs text-muted-foreground">{a.tenant?.phoneNumber ?? a.tenant?.email ?? ''}</div>
                  {a.payerType === 'LANDLORD' && <div className="text-xs text-muted-foreground">Landlord pays</div>}
                </TableCell>
                <TableCell>
                  <div>{personName(a.landlord, lang)}</div>
                  <div className="text-xs text-muted-foreground">Rent to {a.payeeType === 'LANDLORD' ? 'landlord' : 'domain'}</div>
                </TableCell>
                <TableCell className="whitespace-nowrap">
                  {fmtDate(a.startDate)} – {a.endDate ? fmtDate(a.endDate) : 'open'}
                </TableCell>
                <TableCell>
                  {humanize(a.billingCycle)} · day {a.dueDay ?? '—'}
                  {a.firstPeriodMode && <div className="text-xs text-muted-foreground">First period {humanize(a.firstPeriodMode)}</div>}
                </TableCell>
                <TableCell className="text-right tabular-nums">
                  {money(a.securityDeposit)}
                  {a.depositStatus && a.depositStatus !== 'NONE' && (
                    <div className="text-xs text-muted-foreground">
                      {humanize(a.depositStatus)}
                      {a.depositHeldAmount !== undefined && ` · ${a.depositStatus === 'HELD' ? '' : 'held '}${money(a.depositHeldAmount)}`}
                    </div>
                  )}
                </TableCell>
                <TableCell>
                  <StatusBadge status={a.status ?? a.agreementStatus} />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export function InvoicesTable({
  rows,
  loading,
  selected,
  onSelect,
}: {
  rows: RentInvoice[];
  loading?: boolean;
  selected?: string[];
  onSelect?: (ids: string[]) => void;
}) {
  const lang = useLang();
  const selectable = !!onSelect;
  const all = selectable && rows.length > 0 && rows.every((r) => selected?.includes(r.id));
  return (
    <div className="overflow-x-auto rounded-lg border bg-white">
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            {selectable && (
              <TableHead className="w-8">
                <input type="checkbox" aria-label="Select all invoices" checked={!!all} onChange={(e) => onSelect!(e.target.checked ? rows.map((r) => r.id) : [])} />
              </TableHead>
            )}
            <TableHead>Invoice</TableHead>
            <TableHead>Unit</TableHead>
            <TableHead>Tenant</TableHead>
            <TableHead>Period</TableHead>
            <TableHead>Due</TableHead>
            <TableHead className="text-right">Total</TableHead>
            <TableHead className="text-right">Paid</TableHead>
            <TableHead className="text-right">Balance</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={selectable ? 10 : 9} />
          ) : rows.length === 0 ? (
            <TableRow>
              <TableCell colSpan={10}>
                <EmptyState title="No invoices found" text="Nothing matches these filters. Widen the date range or clear the filters." />
              </TableCell>
            </TableRow>
          ) : (
            rows.map((inv) => {
              const cur = inv.currencyCode || 'AED';
              return (
                <TableRow key={inv.id}>
                  {selectable && (
                    <TableCell>
                      <input
                        type="checkbox"
                        aria-label={`Select invoice ${inv.invoiceNumber ?? ''}`.trim()}
                        checked={!!selected?.includes(inv.id)}
                        onChange={(e) =>
                          onSelect!(e.target.checked ? [...(selected ?? []), inv.id] : (selected ?? []).filter((x) => x !== inv.id))
                        }
                      />
                    </TableCell>
                  )}
                  <TableCell>
                    <Link href={`/rent/invoices/${inv.id}`} className="font-medium text-emerald-700 hover:underline">
                      {inv.invoiceNumber || inv.id.slice(0, 8)}
                    </Link>
                    {inv.invoiceType && inv.invoiceType !== 'RECURRING' && (
                      <span className="ml-2 text-xs text-muted-foreground">{humanize(inv.invoiceType)}</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{unitName(inv.property ?? inv.agreement?.property, lang, inv.propertyId ?? inv.agreement?.propertyId)}</div>
                    <div className="text-xs text-muted-foreground">{inv.building ? tr(inv.building.name, lang) : ''}</div>
                  </TableCell>
                  <TableCell>
                    <div>{personName(inv.tenant ?? inv.agreement?.tenant, lang)}</div>
                    <div className="text-xs text-muted-foreground">
                      {inv.payerType === 'LANDLORD' ? 'Landlord pays · ' : ''}Rent to {inv.payeeType === 'LANDLORD' ? 'landlord' : 'domain'}
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{inv.periodStart ? `${fmtDate(inv.periodStart)} – ${fmtDate(inv.periodEnd)}` : '—'}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {fmtDate(inv.dueDate)}
                    {inv.issueDate && <div className="text-xs text-muted-foreground">Issued {fmtDate(inv.issueDate)}</div>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {money(inv.totalAmount, cur)}
                    {Number(inv.lateFeeAmount) > 0 && <div className="text-xs text-muted-foreground">incl. late fee {money(inv.lateFeeAmount, cur)}</div>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{money(inv.amountPaid, cur)}</TableCell>
                  <TableCell className="text-right font-semibold tabular-nums">{money(invoiceBalance(inv), cur)}</TableCell>
                  <TableCell>
                    <StatusBadge status={inv.status} />
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}

export function PaymentsTable({ rows, loading, onChanged }: { rows: RentPayment[]; loading?: boolean; onChanged?: () => void }) {
  const run = useRun();
  const [dialog, setDialog] = useState<{ kind: 'reject' | 'refund'; p: RentPayment } | null>(null);
  const [refundDate, setRefundDate] = useState(todayIso());
  return (
    <>
      <div className="overflow-x-auto rounded-lg border bg-white">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Invoice</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton cols={7} />
            ) : rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>
                <EmptyState title="No payments found" text="There are no payments with this status yet." />
              </TableCell>
              </TableRow>
            ) : (
              rows.map((p) => {
                const status = p.paymentStatus ?? p.status;
                const invId = p.rentInvoiceId ?? p.rentInvoice?.id ?? p.allocations?.[0]?.rentInvoiceId;
                return (
                  <TableRow key={p.id}>
                    <TableCell>{fmtDate(p.paymentDate ?? p.createdAt)}</TableCell>
                    <TableCell>
                      {invId ? (
                        <Link href={`/rent/invoices/${invId}`} className="text-emerald-700 hover:underline">
                          {p.rentInvoice?.invoiceNumber || String(invId).slice(0, 8)}
                        </Link>
                      ) : (
                        '—'
                      )}
                    </TableCell>
                    <TableCell>{humanize(p.paymentMethod)}</TableCell>
                    <TableCell>
                      {p.transactionReference || '—'}
                      <PaymentInfoText info={{ ...p, proofUrl: undefined, proofMedia: undefined }} />
                    </TableCell>
                    <TableCell className="text-right font-semibold">{money(p.amount, p.currencyCode || 'AED')}</TableCell>
                    <TableCell>
                      <StatusBadge status={status} />
                    </TableCell>
                    <TableCell className="text-right space-x-1 whitespace-nowrap">
                      {p.proofMedia?.url && (
                        <a href={p.proofMedia.url} target="_blank" rel="noreferrer" className="text-xs text-emerald-700 underline mr-2">
                          Proof
                        </a>
                      )}
                      {status === 'PENDING_VERIFICATION' && (
                        <>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Approve"
                            className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                            onClick={async () => {
                              const r = await run(verifyRentPayment({ paymentId: p.id, approve: true }), 'Payment approved');
                              if (r.ok) onChanged?.();
                            }} aria-label="Approve">
                            <CheckCircle className="h-4 w-4 text-white" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            title="Reject"
                            className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                            onClick={() => setDialog({ kind: 'reject', p })} aria-label="Remove">
                            <XCircle className="h-4 w-4 text-white" />
                          </Button>
                        </>
                      )}
                      {status === 'COMPLETED' && (
                        <>
                          <Button size="sm" variant="ghost" onClick={() => (setRefundDate(todayIso()), setDialog({ kind: 'refund', p }))}>
                            <RotateCcw className="h-4 w-4 mr-1" /> Refund
                          </Button>
                          <DownloadButton
                            size="sm"
                            variant="ghost"
                            label="Receipt"
                            icon={<FileText className="h-4 w-4 mr-1" />}
                            run={() => downloadFile(`/rent/payment/${p.id}/receipt/download`, `receipt-${p.receiptNumber || p.id.slice(0, 8)}.pdf`)}
                          />
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
      <ActionDialog
        open={!!dialog}
        onOpenChange={(o) => !o && setDialog(null)}
        title={dialog?.kind === 'reject' ? 'Reject payment proof' : 'Mark payment refunded'}
        description={
          dialog?.kind === 'reject'
            ? 'The tenant is notified and the invoice stays unpaid.'
            : 'Flags the payment REFUNDED and restores the invoice balance. Issue the card refund itself in the Stripe dashboard.'
        }
        destructive
        reasonLabel="Reason"
        reasonRequired={dialog?.kind === 'refund'}
        confirmLabel={dialog?.kind === 'reject' ? 'Reject' : 'Mark refunded'}
        onConfirm={async (reason) => {
          if (!dialog) return;
          const r =
            dialog.kind === 'reject'
              ? await run(verifyRentPayment({ paymentId: dialog.p.id, approve: false, reason }), 'Payment rejected')
              : await run(refundRentPayment({ paymentId: dialog.p.id, reason, refundDate: refundDate || undefined }), 'Payment marked refunded');
          if (!r.ok) return false;
          onChanged?.();
        }}
      >
        {dialog?.kind === 'refund' && (
          <Field label="Refund date" hint="Dates the refund journal. Not before the payment date or in the future.">
            <Input type="date" value={refundDate} max={todayIso()} min={String(dialog.p.paymentDate ?? '').slice(0, 10) || undefined} onChange={(e) => setRefundDate(e.target.value)} />
          </Field>
        )}
      </ActionDialog>
    </>
  );
}

/* ---------------- Record payment ---------------- */

export function RecordPaymentDialog({
  open,
  onOpenChange,
  rentInvoiceId,
  defaultAmount,
  onDone,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  rentInvoiceId: string;
  defaultAmount?: number;
  onDone?: () => void;
}) {
  const run = useRun();
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('BANK_TRANSFER');
  const [reference, setReference] = useState('');
  const [date, setDate] = useState('');
  const [details, setDetails] = useState<PaymentDetailsState>(emptyPaymentDetails);
  const [collectedBy, setCollectedBy] = useState<'DOMAIN' | 'LANDLORD'>('DOMAIN');
  const [depositAccountId, setDepositAccountId] = useState('');
  const cashAccounts = useCashAccounts(open);
  useEffect(() => {
    if (open) {
      setAmount(defaultAmount ? String(defaultAmount) : '');
      setDate(new Date().toISOString().slice(0, 16));
      setReference('');
      setDetails(emptyPaymentDetails);
      setCollectedBy('DOMAIN');
      setDepositAccountId('');
    }
  }, [open, defaultAmount]);

  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Record offline payment"
      description="Cash, cheque, bank transfer, UPI or card. Any excess goes to the next unpaid invoice."
      confirmLabel="Record payment"
      reasonLabel="Notes (optional)"
      onConfirm={async (notes) => {
        if (!(Number(amount) > 0)) {
          toast.error('Enter an amount');
          return false;
        }
        let extra;
        try {
          extra = await resolvePaymentDetails(method, details);
        } catch (e: any) {
          toast.error(e.message || 'Proof upload failed');
          return false;
        }
        const r = await run(
          recordRentPayment({
            rentInvoiceId,
            amount: Number(amount),
            paymentMethod: method,
            transactionReference: reference || undefined,
            paymentDate: date ? new Date(date).toISOString() : undefined,
            ...extra,
            notes: notes || undefined,
            collectedBy,
            depositAccountId: collectedBy === 'DOMAIN' && depositAccountId ? depositAccountId : undefined,
          }),
          'Payment recorded'
        );
        if (!r.ok) return false;
        onDone?.();
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Amount">
          <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </Field>
        <Field label="Method">
          <NativeSelect value={method} options={PAYMENT_METHODS} onChange={(v) => setMethod(v as PaymentMethod)} />
        </Field>
        <Field label="Reference">
          <Input value={reference} placeholder="TRX-001" onChange={(e) => setReference(e.target.value)} />
        </Field>
        <Field label="Payment date">
          <Input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
        <Field label="Collected by" hint={collectedBy === 'LANDLORD' ? 'Only for agency invoices of one landlord. Lowers what we owe the landlord.' : undefined}>
          <NativeSelect
            value={collectedBy}
            onChange={(v) => setCollectedBy(v as 'DOMAIN' | 'LANDLORD')}
            options={[
              { value: 'DOMAIN', label: 'Our office' },
              { value: 'LANDLORD', label: 'The landlord directly' },
            ]}
          />
        </Field>
        {collectedBy === 'DOMAIN' && cashAccounts.length > 0 ? (
          <Field label="Received into">
            <NativeSelect value={depositAccountId} onChange={setDepositAccountId} options={cashAccounts} placeholder="Default for the method" />
          </Field>
        ) : (
          <div />
        )}
      </div>
      <PaymentDetailFields method={method} value={details} onChange={setDetails} />
    </ActionDialog>
  );
}

/* ---------------- Invoice lines ---------------- */

export function LineEditor({ lines, onChange }: { lines: InvoiceLine[]; onChange: (l: InvoiceLine[]) => void }) {
  const up = (i: number, p: Partial<InvoiceLine>) => onChange(lines.map((l, j) => (j === i ? { ...l, ...p } : l)));
  return (
    <div className="space-y-2">
      {lines.map((l, i) => (
        <div key={i} className="grid grid-cols-12 gap-2 items-end">
          <Field label="Type" className="col-span-3">
            <NativeSelect value={l.chargeType ?? 'OTHER'} options={CHARGE_TYPES} onChange={(v) => up(i, { chargeType: v as any })} />
          </Field>
          <Field label="Description" className="col-span-5">
            <Input value={l.name.en} onChange={(e) => up(i, { name: { ...l.name, en: e.target.value } })} />
          </Field>
          <Field label="Amount" className="col-span-3">
            <Input type="number" min={0} step="0.01" value={l.amount || ''} onChange={(e) => up(i, { amount: Number(e.target.value) })} />
          </Field>
          <Button type="button" size="icon" variant="ghost" className="col-span-1" onClick={() => onChange(lines.filter((_, j) => j !== i))} aria-label="Delete" title="Delete">
            <Trash2 className="h-4 w-4 text-red-600" />
          </Button>
        </div>
      ))}
      <Button type="button" size="sm" variant="outline" onClick={() => onChange([...lines, { name: { en: '' }, amount: 0, chargeType: 'OTHER' }])}>
        <Plus className="h-4 w-4 mr-1" /> Add line
      </Button>
    </div>
  );
}

export { tr };

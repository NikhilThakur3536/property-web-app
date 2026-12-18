'use client';

import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { collectionApi, lookups } from '@/lib/finance/api';
import type { CollectionInvoice, CollectionPayment } from '@/lib/finance/types';
import { ActionDialog, BuildingSelect, EmptyRow, Field, NativeSelect, amt, attempt, fmtDate, humanize, money } from './ui';
import { PAYMENT_METHODS, PaymentDetailFields, emptyPaymentDetails, resolvePaymentDetails, type PaymentDetailsState } from './payment-details';

export const OPEN_COLLECTION = ['UPCOMING', 'DUE', 'PARTIALLY_PAID', 'OVERDUE'];

/** Collection invoices only: rent invoices are paid on the rent pages. */
const isCollection = (i: CollectionInvoice) => i.invoiceType !== 'RENT';
const payerLabel = (i: CollectionInvoice) => i.payerName || lookups.personName(i.payerUserId);

/**
 * Staff record a cash / cheque / bank payment on the payer's behalf (collection/payment/record).
 * One payment covers one payer's invoices in one building; the server applies it oldest first,
 * and anything over the balance goes to their other open invoices, then stays as credit.
 */
export function RecordCollectionPaymentDialog({
  open,
  onOpenChange,
  invoices,
  fixedInvoice,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  invoices: CollectionInvoice[];
  fixedInvoice?: CollectionInvoice;
  onSaved: (p: CollectionPayment) => void;
}) {
  const [key, setKey] = useState('');
  const [f, setF] = useState({ amount: '', date: lookups.today, method: 'BANK_TRANSFER', reference: '', notes: '' });
  const [details, setDetails] = useState<PaymentDetailsState>(emptyPaymentDetails);
  // invoices the user unticked (all open invoices of the payer start ticked)
  const [skipped, setSkipped] = useState<string[]>([]);

  const keyOf = (i: CollectionInvoice) => `${i.payerUserId}|${i.buildingId}`;
  const payers = useMemo(() => {
    const m = new Map<string, string>();
    for (const i of invoices) if (isCollection(i) && OPEN_COLLECTION.includes(i.invoiceStatus)) m.set(keyOf(i), `${payerLabel(i)} · ${lookups.buildingName(i.buildingId)}`);
    return [...m.entries()].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));
  }, [invoices]);
  const openInv = useMemo(
    () => invoices.filter((i) => isCollection(i) && keyOf(i) === key && OPEN_COLLECTION.includes(i.invoiceStatus) && (!fixedInvoice || i.id === fixedInvoice.id)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [invoices, key, fixedInvoice]
  );

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the form each time the dialog opens
    setKey(fixedInvoice ? keyOf(fixedInvoice) : '');
    setF({ amount: fixedInvoice ? String(fixedInvoice.balanceAmount) : '', date: lookups.today, method: 'BANK_TRANSFER', reference: '', notes: '' });
    setDetails(emptyPaymentDetails);
    setSkipped([]);
  }, [open, fixedInvoice]);
  const picked = useMemo(() => openInv.map((i) => i.id).filter((id) => !skipped.includes(id)), [openInv, skipped]);

  const amount = Number(f.amount || 0);
  // what the server will do: oldest first across the picked invoices
  const preview = useMemo(() => {
    const out: Record<string, number> = {};
    let left = amount;
    for (const i of openInv) {
      if (!picked.includes(i.id)) continue;
      const use = Math.max(0, Math.min(left, i.balanceAmount));
      left -= use;
      out[i.id] = Math.round(use * 100) / 100;
    }
    return out;
  }, [amount, openInv, picked]);
  const allocated = Object.values(preview).reduce((a, v) => a + v, 0);
  const extra = Math.max(0, Math.round((amount - allocated) * 100) / 100);

  return (
    <ActionDialog
      wide
      open={open}
      onOpenChange={onOpenChange}
      title="Record collection payment"
      description="Recorded on the payer’s behalf and applied to the ticked invoices, oldest first. Anything over goes to their other open invoices in the building, then stays as credit."
      confirmLabel="Record payment"
      onConfirm={async () => {
        if (!key) {
          toast.error('Choose a payer');
          return false;
        }
        if (!Number.isFinite(amount) || amount <= 0) {
          toast.error(amount < 0 ? 'Amount cannot be negative' : 'Enter an amount greater than zero');
          return false;
        }
        if (!picked.length) {
          toast.error('Tick at least one invoice');
          return false;
        }
        if (Math.round(amount * 100) / 100 !== amount) {
          toast.error('Amount can have at most 2 decimals');
          return false;
        }
        if (f.date > lookups.today) {
          toast.error('Payment date cannot be in the future');
          return false;
        }
        const p = await attempt(async () => {
          const extra = await resolvePaymentDetails(f.method, details);
          return collectionApi.recordPayment({
            collectionInvoiceIds: openInv.filter((i) => picked.includes(i.id)).map((i) => i.id),
            amount,
            paymentMethod: f.method,
            transactionReference: f.reference || undefined,
            paymentDate: f.date,
            ...extra,
            notes: f.notes || undefined,
          });
        }, 'Payment recorded');
        if (!p) return false;
        onSaved(p);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Payer">
          <NativeSelect value={key} onChange={(v) => (setKey(v), setSkipped([]))} disabled={!!fixedInvoice} options={payers} placeholder="Select tenant or landlord" />
        </Field>
        <Field label="Amount (AED)">
          <Input type="number" min={0} step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
        </Field>
        <Field label="Payment date">
          <Input type="date" max={lookups.today} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        </Field>
        <Field label="Method">
          <NativeSelect value={f.method} onChange={(v) => setF({ ...f, method: v })} options={PAYMENT_METHODS} />
        </Field>
        <Field label="Transaction reference">
          <Input value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} />
        </Field>
      </div>
      <PaymentDetailFields method={f.method} value={details} onChange={setDetails} />
      <div className="rounded-md border">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead className="w-8" />
              <TableHead>Invoice</TableHead>
              <TableHead>Due</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead className="text-right">Applied</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!key ? (
              <EmptyRow cols={5} text="Select a payer to see open invoices." />
            ) : openInv.length === 0 ? (
              <EmptyRow cols={5} text="No open invoices for this payer." />
            ) : (
              openInv.map((i) => (
                <TableRow key={i.id}>
                  <TableCell>
                    <input type="checkbox" disabled={!!fixedInvoice} checked={picked.includes(i.id)} onChange={(e) => setSkipped((p) => (e.target.checked ? p.filter((x) => x !== i.id) : [...p, i.id]))} />
                  </TableCell>
                  <TableCell>{i.invoiceNumber}</TableCell>
                  <TableCell>{fmtDate(i.dueDate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(i.balanceAmount)}</TableCell>
                  <TableCell className="text-right tabular-nums">{preview[i.id] ? amt(preview[i.id]) : '—'}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <p className="text-sm text-muted-foreground">
        Applied {money(allocated)} of {money(amount)}
        {extra > 0 && <span className="text-amber-700"> · {money(extra)} goes to other open invoices or credit</span>}
      </p>
      <Field label="Notes">
        <Input value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
      </Field>
    </ActionDialog>
  );
}

type GenPreview = Awaited<ReturnType<typeof collectionApi.generateInvoices>>;

/** Manual run of the daily job for one building and period (collection/invoice/generate): dry run first, then create. */
export function GenerateInvoicesDialog({ open, onOpenChange, onDone }: { open: boolean; onOpenChange: (o: boolean) => void; onDone?: () => void }) {
  const [buildingId, setBuildingId] = useState('');
  const [month, setMonth] = useState(lookups.today.slice(0, 7));
  const [cycle, setCycle] = useState('MONTHLY');
  // dry run for the chosen building / period, kept with the key it was made for
  const key = open && buildingId && month ? `${buildingId}|${month}|${cycle}` : '';
  const [result, setResult] = useState<{ key: string; r: GenPreview | null } | null>(null);

  useEffect(() => {
    if (!key) return;
    let live = true;
    collectionApi
      .generateInvoices(buildingId, `${month}-01`, true, cycle)
      .then((r) => live && setResult({ key, r }))
      .catch((e) => {
        if (!live) return;
        setResult({ key, r: null });
        toast.error(e?.message || 'Could not preview');
      });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loading = !!key && result?.key !== key;
  const preview = result?.key === key ? result.r : null;
  const groups = preview?.preview ?? [];
  const existing = new Set((preview?.existing ?? []).map((e) => e.payerUserId));
  const fresh = groups.filter((g) => !existing.has(g.payerUserId));

  return (
    <ActionDialog
      wide
      open={open}
      onOpenChange={onOpenChange}
      title="Generate collection invoices"
      description="Creates one invoice per payer for the building and period, with one line per unit and charge. Payers already invoiced for the period are skipped. Cost recovery charges also recharge every approved, recoverable supplier bill line not yet billed up to the end of the period."
      confirmLabel={fresh.length ? `Generate ${fresh.length} invoice(s)` : 'Generate'}
      onConfirm={async () => {
        if (!buildingId) {
          toast.error('Choose a building');
          return false;
        }
        const r = await attempt(() => collectionApi.generateInvoices(buildingId, `${month}-01`, false, cycle));
        if (!r) return false;
        toast.success(`${r.created.length} invoice(s) generated${r.existing.length ? `, ${r.existing.length} already existed` : ''}`);
        onDone?.();
      }}
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Building">
          <BuildingSelect value={buildingId} onChange={setBuildingId} placeholder="Select building" className="sm:w-full" />
        </Field>
        <Field label="Billing cycle">
          <NativeSelect value={cycle} onChange={setCycle} options={['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY']} />
        </Field>
        <Field label="Period containing">
          <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
        </Field>
      </div>
      {buildingId && (
        <div className="rounded-md border">
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead>Payer</TableHead>
                <TableHead>Type</TableHead>
                <TableHead className="text-right">Units</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    <Loader2 className="inline h-4 w-4 animate-spin mr-1" /> Working out who pays what…
                  </TableCell>
                </TableRow>
              ) : groups.length === 0 ? (
                <EmptyRow cols={5} text="Nothing to invoice: no separate-invoice charges in force for this building and cycle." />
              ) : (
                groups.map((g) => (
                  <TableRow key={g.payerUserId}>
                    <TableCell>{lookups.personName(g.payerUserId)}</TableCell>
                    <TableCell>{humanize(g.payerType)}</TableCell>
                    <TableCell className="text-right">{new Set((g.lines ?? []).map((l) => l.propertyId)).size}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(Number(g.totalAmount) || 0)}</TableCell>
                    <TableCell className="text-xs text-muted-foreground">{existing.has(g.payerUserId) ? 'Already invoiced' : ''}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
      {!!preview?.skipped?.length && <p className="text-xs text-muted-foreground">{preview.skipped.length} unit charge(s) skipped (paid by the domain, not billed, or no tenant / landlord on the unit).</p>}
    </ActionDialog>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { collectionApi, lookups } from '@/lib/finance/api';
import type { CollectionInvoice, CollectionPayment, IncomingMethod } from '@/lib/finance/types';
import { ActionDialog, BuildingSelect, EmptyRow, Field, NativeSelect, amt, fmtDate, money, newId } from './ui';

export const OPEN_COLLECTION = ['UPCOMING', 'DUE', 'PARTIALLY_PAID', 'OVERDUE'];

/** Admin records a payment on the payer's behalf (collection/payment/record). */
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
  const [payer, setPayer] = useState('');
  const [f, setF] = useState({ amount: '', date: lookups.today, method: 'BANK_TRANSFER', reference: '', proof: '' });
  const [alloc, setAlloc] = useState<Record<string, string>>({});

  const payers = useMemo(() => {
    const ids = [...new Set(invoices.filter((i) => OPEN_COLLECTION.includes(i.invoiceStatus)).map((i) => i.payerUserId))];
    return ids.map((id) => ({ value: id, label: lookups.personName(id) })).sort((a, b) => a.label.localeCompare(b.label));
  }, [invoices]);
  const open_ = useMemo(
    () => invoices.filter((i) => i.payerUserId === payer && OPEN_COLLECTION.includes(i.invoiceStatus) && (!fixedInvoice || i.id === fixedInvoice.id)).sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [invoices, payer, fixedInvoice]
  );

  useEffect(() => {
    if (!open) return;
    setPayer(fixedInvoice?.payerUserId ?? '');
    setF({ amount: fixedInvoice ? String(fixedInvoice.balanceAmount) : '', date: lookups.today, method: 'BANK_TRANSFER', reference: '', proof: '' });
  }, [open, fixedInvoice]);

  useEffect(() => {
    let left = Number(f.amount || 0);
    const next: Record<string, string> = {};
    for (const i of open_) {
      const use = Math.min(left, i.balanceAmount);
      next[i.id] = use > 0 ? String(Math.round(use * 100) / 100) : '';
      left -= use;
    }
    setAlloc(next);
  }, [f.amount, open_]);

  const amount = Number(f.amount || 0);
  const allocated = Object.values(alloc).reduce((a, v) => a + Number(v || 0), 0);
  const advance = Math.max(0, Math.round((amount - allocated) * 100) / 100);

  return (
    <ActionDialog
      wide
      open={open}
      onOpenChange={onOpenChange}
      title="Record collection payment"
      description="Recorded on the payer’s behalf. Anything not allocated is kept as an advance for their next invoice."
      confirmLabel="Record payment"
      onConfirm={() => {
        if (!payer || amount <= 0) {
          toast.error('Choose a payer and enter an amount');
          return false;
        }
        if (allocated - amount > 0.009) {
          toast.error('Allocated more than the payment');
          return false;
        }
        const inv = open_[0] ?? invoices.find((i) => i.payerUserId === payer);
        onSaved({
          id: newId('cp'),
          receiptNumber: `RCPT-${Math.floor(Math.random() * 9000) + 6000}`,
          payerUserId: payer,
          payerType: inv?.payerType ?? 'TENANT',
          buildingId: inv?.buildingId ?? '',
          paymentDate: f.date,
          amount,
          method: f.method as IncomingMethod,
          paymentStatus: 'COMPLETED',
          recordedByType: 'DOMAIN',
          proofName: f.proof || null,
          reference: f.reference || undefined,
          allocations: Object.entries(alloc)
            .filter(([, v]) => Number(v) > 0)
            .map(([collectionInvoiceId, v]) => ({ collectionInvoiceId, amount: Number(v) })),
        });
        toast.success('Payment recorded, receipt emailed to the payer');
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Payer">
          <NativeSelect value={payer} onChange={setPayer} disabled={!!fixedInvoice} options={payers} placeholder="Select tenant or landlord" />
        </Field>
        <Field label="Amount (AED)">
          <Input type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
        </Field>
        <Field label="Payment date">
          <Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
        </Field>
        <Field label="Method">
          <NativeSelect value={f.method} onChange={(v) => setF({ ...f, method: v })} options={['BANK_TRANSFER', 'CHEQUE', 'CASH']} />
        </Field>
        <Field label="Reference / cheque no.">
          <Input value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} />
        </Field>
        <Field label="Proof (optional)" hint={f.proof || undefined}>
          <Input type="file" accept=".pdf,image/*" onChange={(e) => setF({ ...f, proof: e.target.files?.[0]?.name ?? '' })} />
        </Field>
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Invoice</TableHead>
              <TableHead>Building</TableHead>
              <TableHead>Due</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead className="text-right w-36">Allocate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!payer ? (
              <EmptyRow cols={5} text="Select a payer to see open invoices." />
            ) : open_.length === 0 ? (
              <EmptyRow cols={5} text="No open invoices. The full amount will be kept as an advance." />
            ) : (
              open_.map((i) => (
                <TableRow key={i.id}>
                  <TableCell>{i.invoiceNumber}</TableCell>
                  <TableCell>{lookups.buildingName(i.buildingId)}</TableCell>
                  <TableCell>{fmtDate(i.dueDate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(i.balanceAmount)}</TableCell>
                  <TableCell className="text-right">
                    <Input type="number" className="h-8 text-right" value={alloc[i.id] ?? ''} onChange={(e) => setAlloc((a) => ({ ...a, [i.id]: e.target.value }))} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <p className="text-sm text-muted-foreground">
        Allocated {money(allocated)} of {money(amount)}
        {advance > 0 && <span className="text-amber-700"> · {money(advance)} kept as advance</span>}
      </p>
    </ActionDialog>
  );
}

export function applyCollectionPayment(invoices: CollectionInvoice[], p: CollectionPayment): CollectionInvoice[] {
  return invoices.map((i) => {
    const a = p.allocations.find((x) => x.collectionInvoiceId === i.id);
    if (!a) return i;
    const paidAmount = Math.round((i.paidAmount + a.amount) * 100) / 100;
    const balanceAmount = Math.round((i.totalAmount - paidAmount) * 100) / 100;
    return { ...i, paidAmount, balanceAmount, invoiceStatus: balanceAmount <= 0 ? 'PAID' : 'PARTIALLY_PAID' };
  });
}

/** Manual run of the daily job for one building and period (collection/invoice/generate). */
export function GenerateInvoicesDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [buildingId, setBuildingId] = useState('');
  const [month, setMonth] = useState('2027-01');
  const { charges, preview } = usePreview(buildingId);
  return (
    <ActionDialog
      wide
      open={open}
      onOpenChange={onOpenChange}
      title="Generate collection invoices"
      description="Creates one invoice per payer for the building and month, with one line per unit and charge. Invoices already generated for the period are skipped."
      confirmLabel="Generate"
      onConfirm={() => {
        if (!buildingId) {
          toast.error('Choose a building');
          return false;
        }
        toast.success(`${preview.length} invoice(s) generated for ${month} and emailed`);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Building">
          <BuildingSelect value={buildingId} onChange={setBuildingId} placeholder="Select building" className="sm:w-full" />
        </Field>
        <Field label="Month">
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
                <TableHead className="text-right">Estimated total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {preview.length === 0 ? (
                <EmptyRow cols={4} text="No separate-invoice charges set up for this building." />
              ) : (
                preview.map((p) => (
                  <TableRow key={p.payer}>
                    <TableCell>{lookups.personName(p.payer)}</TableCell>
                    <TableCell>{p.payerType.toLowerCase()}</TableCell>
                    <TableCell className="text-right">{p.units}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(p.total)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      )}
      {buildingId && <p className="text-xs text-muted-foreground">Charges used: {charges.map((c) => c.name).join(', ') || 'none'}</p>}
    </ActionDialog>
  );
}

function usePreview(buildingId: string) {
  const [charges, setCharges] = useState<Awaited<ReturnType<typeof collectionApi.listCharges>>>([]);
  useEffect(() => {
    collectionApi.listCharges().then(setCharges);
  }, []);
  const active = charges.filter((c) => c.buildingId === buildingId && c.billingMode === 'SEPARATE_INVOICE' && c.status === 'ACTIVE' && c.calcType !== 'COST_RECOVERY');
  const map = new Map<string, { payer: string; payerType: string; units: Set<string>; total: number }>();
  for (const c of active) {
    for (const u of lookups.unitsOf(buildingId)) {
      let payer = c.payerType === 'LANDLORD' ? u.ownerId : u.tenantId;
      let payerType: string = c.payerType;
      if (!payer) {
        if (c.vacantPayerType !== 'LANDLORD') continue;
        payer = u.ownerId;
        payerType = 'LANDLORD';
      }
      const v = collectionApi.chargeAmountForUnit(c, u.id);
      if (v == null) continue;
      const row = map.get(payer) ?? { payer, payerType, units: new Set<string>(), total: 0 };
      row.units.add(u.id);
      row.total += v * (1 + (c.isTaxable ? c.taxPercent / 100 : 0));
      map.set(payer, row);
    }
  }
  return { charges: active, preview: [...map.values()].map((r) => ({ ...r, units: r.units.size })) };
}

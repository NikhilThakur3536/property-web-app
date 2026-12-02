'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { lookups } from '@/lib/finance/api';
import type { ExpenseBill, ExpensePayment, ExpenseVendor, PaymentMethod } from '@/lib/finance/types';
import { ActionDialog, EmptyRow, Field, NativeSelect, amt, fmtDate, money, newId } from './ui';

const METHODS: PaymentMethod[] = ['BANK_TRANSFER', 'CHEQUE', 'CASH', 'CARD', 'OTHER'];
const PAID_FROM = [
  { value: 'BANK_ACCOUNT', label: 'Bank Account - ENBD Operating' },
  { value: 'BANK_ADCB_DEPOSITS', label: 'Bank Account - ADCB Deposits' },
  { value: 'CASH_IN_HAND', label: 'Cash in Hand' },
];

/**
 * Record a payment to a supplier and allocate it across that supplier's open bills
 * (expense/payment/record). Oldest bills are filled first; amounts can be edited.
 */
export function RecordSupplierPaymentDialog({
  open,
  onOpenChange,
  vendors,
  bills,
  fixedVendorId,
  fixedBillId,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  vendors: ExpenseVendor[];
  bills: ExpenseBill[];
  fixedVendorId?: string;
  fixedBillId?: string;
  onSaved: (p: ExpensePayment) => void;
}) {
  const [vendorId, setVendorId] = useState(fixedVendorId ?? '');
  const [form, setForm] = useState({ amount: '', paymentDate: lookups.today, paymentMethod: 'BANK_TRANSFER', paidFrom: 'BANK_ACCOUNT', reference: '', chequeNumber: '', notes: '' });
  const [alloc, setAlloc] = useState<Record<string, string>>({});

  const openBills = useMemo(
    () =>
      bills
        .filter((b) => b.vendorId === vendorId && ['APPROVED', 'PARTIALLY_PAID'].includes(b.billStatus) && (!fixedBillId || b.id === fixedBillId))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [bills, vendorId, fixedBillId]
  );

  useEffect(() => {
    if (!open) return;
    setVendorId(fixedVendorId ?? '');
    setForm((f) => ({ ...f, amount: '', reference: '', chequeNumber: '', notes: '' }));
    setAlloc({});
  }, [open, fixedVendorId]);

  // auto-fill oldest first when amount changes
  useEffect(() => {
    let left = Number(form.amount || 0);
    const next: Record<string, string> = {};
    for (const b of openBills) {
      const use = Math.min(left, b.balanceAmount);
      next[b.id] = use > 0 ? String(Math.round(use * 100) / 100) : '';
      left -= use;
    }
    setAlloc(next);
  }, [form.amount, openBills]);

  const allocated = Object.values(alloc).reduce((a, v) => a + Number(v || 0), 0);
  const amount = Number(form.amount || 0);
  const set = (k: keyof typeof form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <ActionDialog
      wide
      open={open}
      onOpenChange={onOpenChange}
      title="Record supplier payment"
      description="Clears the amount owed to the supplier and reduces the bank or cash account you paid from."
      confirmLabel="Record payment"
      onConfirm={() => {
        if (!vendorId || amount <= 0) {
          toast.error('Choose a supplier and enter an amount');
          return false;
        }
        if (Math.abs(allocated - amount) > 0.009) {
          toast.error(`Allocated ${amt(allocated)} must equal the payment ${amt(amount)}`);
          return false;
        }
        onSaved({
          id: newId('ep'),
          paymentNumber: `EXPPAY-${String(Math.floor(Math.random() * 90000) + 10000)}`,
          vendorId,
          paymentDate: form.paymentDate,
          amount,
          paymentMethod: form.paymentMethod as PaymentMethod,
          transactionReference: form.reference || undefined,
          chequeNumber: form.chequeNumber || undefined,
          paidFromAccountCode: form.paidFrom,
          notes: form.notes || undefined,
          allocations: Object.entries(alloc)
            .filter(([, v]) => Number(v) > 0)
            .map(([expenseBillId, v]) => ({ expenseBillId, amount: Number(v) })),
        });
        toast.success('Payment recorded');
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Supplier">
          <NativeSelect value={vendorId} onChange={setVendorId} disabled={!!fixedVendorId} options={vendors.map((v) => ({ value: v.id, label: v.name }))} placeholder="Select supplier" />
        </Field>
        <Field label="Amount (AED)">
          <Input type="number" min={0} step="0.01" value={form.amount} onChange={(e) => set('amount')(e.target.value)} />
        </Field>
        <Field label="Payment date">
          <Input type="date" value={form.paymentDate} onChange={(e) => set('paymentDate')(e.target.value)} />
        </Field>
        <Field label="Method">
          <NativeSelect value={form.paymentMethod} onChange={set('paymentMethod')} options={METHODS} />
        </Field>
        <Field label="Paid from account">
          <NativeSelect value={form.paidFrom} onChange={set('paidFrom')} options={PAID_FROM} />
        </Field>
        {form.paymentMethod === 'CHEQUE' ? (
          <Field label="Cheque number">
            <Input value={form.chequeNumber} onChange={(e) => set('chequeNumber')(e.target.value)} />
          </Field>
        ) : (
          <Field label="Transaction reference">
            <Input value={form.reference} onChange={(e) => set('reference')(e.target.value)} />
          </Field>
        )}
      </div>
      <div className="rounded-md border">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Open bill</TableHead>
              <TableHead>Due</TableHead>
              <TableHead className="text-right">Balance</TableHead>
              <TableHead className="text-right w-36">Allocate</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {!vendorId ? (
              <EmptyRow cols={4} text="Select a supplier to see open bills." />
            ) : openBills.length === 0 ? (
              <EmptyRow cols={4} text="No approved bills awaiting payment." />
            ) : (
              openBills.map((b) => (
                <TableRow key={b.id}>
                  <TableCell>{b.billNumber}</TableCell>
                  <TableCell>{fmtDate(b.dueDate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(b.balanceAmount)}</TableCell>
                  <TableCell className="text-right">
                    <Input type="number" className="h-8 text-right" value={alloc[b.id] ?? ''} onChange={(e) => setAlloc((a) => ({ ...a, [b.id]: e.target.value }))} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <p className={`text-sm ${Math.abs(allocated - amount) > 0.009 ? 'text-red-600' : 'text-muted-foreground'}`}>
        Allocated {money(allocated)} of {money(amount)}
      </p>
    </ActionDialog>
  );
}

/** Applies a supplier payment to the local bill list (what the server does on payment/record). */
export function applyPaymentToBills(bills: ExpenseBill[], p: ExpensePayment): ExpenseBill[] {
  return bills.map((b) => {
    const a = p.allocations.find((x) => x.expenseBillId === b.id);
    if (!a) return b;
    const paidAmount = Math.round((b.paidAmount + a.amount) * 100) / 100;
    const balanceAmount = Math.round((b.totalAmount - paidAmount) * 100) / 100;
    return { ...b, paidAmount, balanceAmount, billStatus: balanceAmount <= 0 ? 'PAID' : 'PARTIALLY_PAID' };
  });
}

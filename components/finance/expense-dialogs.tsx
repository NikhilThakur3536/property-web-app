'use client';

import { useCashAccounts } from '@/components/rent-inventory/rent-components';
import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { expenseApi, lookups } from '@/lib/finance/api';
import type { ExpenseBill, ExpensePayment, ExpenseVendor } from '@/lib/finance/types';
import { ActionDialog, EmptyRow, Field, NativeSelect, amt, attempt, fmtDate, money } from './ui';
import { PAYMENT_METHODS, PaymentDetailFields, emptyPaymentDetails, resolvePaymentDetails, type PaymentDetailsState } from './payment-details';

/**
 * Record a payment to a supplier and allocate it across that supplier's open bills
 * (expense/payment/record). Oldest bills are filled first; amounts can be edited. The bank or cash
 * account it is paid from comes from the accounting posting mappings.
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
  const [form, setForm] = useState({ amount: '', paymentDate: lookups.today, paymentMethod: 'BANK_TRANSFER', reference: '', notes: '' });
  const [details, setDetails] = useState<PaymentDetailsState>(emptyPaymentDetails);
  const [accountId, setAccountId] = useState('');
  const cashAccounts = useCashAccounts(open);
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
    setForm((f) => ({ ...f, amount: '', reference: '', notes: '' }));
    setDetails(emptyPaymentDetails);
    setAccountId('');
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
      onConfirm={async () => {
        if (!vendorId || amount <= 0) {
          toast.error('Choose a supplier and enter an amount');
          return false;
        }
        if (Math.round(amount * 100) / 100 !== amount) {
          toast.error('Amount can have at most 2 decimals');
          return false;
        }
        if (form.paymentDate > lookups.today) {
          toast.error('Payment date cannot be in the future');
          return false;
        }
        if (Object.values(alloc).some((v) => Number(v) < 0)) {
          toast.error('Allocations cannot be negative');
          return false;
        }
        const over = openBills.find((b) => Number(alloc[b.id] || 0) > b.balanceAmount + 0.009);
        if (over) {
          toast.error(`Allocation to ${over.billNumber} cannot exceed its balance of ${amt(over.balanceAmount)}`);
          return false;
        }
        if (Math.abs(allocated - amount) > 0.009) {
          toast.error(`Allocated ${amt(allocated)} must equal the payment ${amt(amount)}`);
          return false;
        }
        const allocations = Object.entries(alloc)
          .filter(([, v]) => Number(v) > 0)
          .map(([expenseBillId, v]) => ({ expenseBillId, amount: Number(v) }));
        if (!allocations.length) {
          toast.error('Allocate the payment to at least one approved bill');
          return false;
        }
        const saved = await attempt(
          async () =>
            expenseApi.recordPayment({
              vendorId,
              paymentDate: form.paymentDate,
              amount,
              paymentMethod: form.paymentMethod,
              transactionReference: form.reference || undefined,
              ...(await resolvePaymentDetails(form.paymentMethod, details)),
              notes: form.notes || undefined,
              paidFromAccountId: accountId || undefined,
              allocations,
            }),
          'Payment recorded'
        );
        if (!saved) return false;
        onSaved(saved.allocations.length ? saved : { ...saved, allocations });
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
          <Input type="date" max={lookups.today} value={form.paymentDate} onChange={(e) => set('paymentDate')(e.target.value)} />
        </Field>
        <Field label="Method">
          <NativeSelect value={form.paymentMethod} onChange={set('paymentMethod')} options={PAYMENT_METHODS} />
        </Field>
        <Field label="Transaction reference">
          <Input value={form.reference} onChange={(e) => set('reference')(e.target.value)} />
        </Field>
        {cashAccounts.length > 0 && (
          <Field label="Paid from account">
            <NativeSelect value={accountId} onChange={setAccountId} options={cashAccounts} placeholder="Default for the method" />
          </Field>
        )}
      </div>
      <PaymentDetailFields method={form.paymentMethod} value={details} onChange={setDetails} />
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
                    <Input type="number" min={0} max={b.balanceAmount} step="0.01" className="h-8 text-right" value={alloc[b.id] ?? ''} onChange={(e) => setAlloc((a) => ({ ...a, [b.id]: e.target.value }))} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Field label="Notes">
        <Input value={form.notes} onChange={(e) => set('notes')(e.target.value)} />
      </Field>
      <p className={`text-sm ${Math.abs(allocated - amount) > 0.009 ? 'text-red-600' : 'text-muted-foreground'}`}>
        Allocated {money(allocated)} of {money(Math.max(0, amount))}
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

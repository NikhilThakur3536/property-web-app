'use client';

import { useMemo, useState } from 'react';
import { Banknote, HandCoins, Landmark, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { ExpensePayment } from '@/lib/finance/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { expenseApi, lookups } from '@/lib/finance/api';
import { usePermissions } from '@/components/finance/permissions';
import { ActionDialog, EmptyRow, Field, FinBadge, KV, NativeSelect, PageHeader, Pager, Panel, RowLink, StatCard, TableSkeleton, amt, attempt, fmtDate, humanize, money, useQuery } from '@/components/finance/ui';
import { ALL_DATES, DateRangeFilter, FilterHead, inDateRange, type DateRange } from '@/components/finance/filters';
import { RecordSupplierPaymentDialog, applyPaymentToBills } from '@/components/finance/expense-dialogs';

const PER_PAGE = 10;

export default function SupplierPaymentsPage() {
  const { data, setData, loading, reload } = useQuery(() => expenseApi.listPayments());
  const { data: bills, setData: setBills, reload: reloadBills } = useQuery(() => expenseApi.listBills());
  const { data: vendors } = useQuery(() => expenseApi.listVendors());
  const { can } = usePermissions();
  const [f, setF] = useState({ vendorId: '' });
  const [methods, setMethods] = useState<string[]>([]);
  const [dates, setDates] = useState<DateRange>(ALL_DATES);
  const [page, setPage] = useState(1);
  const [recording, setRecording] = useState(false);
  const [viewing, setViewing] = useState<string | null>(null);
  const [voiding, setVoiding] = useState<ExpensePayment | null>(null);
  const [voidDate, setVoidDate] = useState(lookups.today);

  const rows = useMemo(
    () =>
      (data ?? []).filter(
        (p) => (!f.vendorId || p.vendorId === f.vendorId) && (!methods.length || methods.includes(p.paymentMethod)) && inDateRange(p.paymentDate, dates)
      ),
    [data, f, methods, dates]
  );
  const billNo = (id: string) => bills?.find((b) => b.id === id)?.billNumber ?? id;
  const month = lookups.today.slice(0, 7);
  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const monthPaid = (data ?? []).filter((p) => !p.voided && p.paymentDate.startsWith(month)).reduce((a, p) => a + p.amount, 0);
  const open = (bills ?? []).filter((b) => ['APPROVED', 'PARTIALLY_PAID'].includes(b.billStatus));
  const owed = open.reduce((a, b) => a + b.balanceAmount, 0);
  const overdue = open.filter((b) => b.dueDate < lookups.today).reduce((a, b) => a + b.balanceAmount, 0);

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Supplier payments"
        subtitle="Money paid out to suppliers, allocated to their bills"
        actions={
          can('EXPENSE_PAYMENT', 'CREATE') && (
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setRecording(true)}>
              <Plus className="h-4 w-4 mr-1" /> Record payment
            </Button>
          )
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label={`Paid in ${monthLabel}`} value={money(monthPaid)} icon={Banknote} tone="bg-emerald-100 text-emerald-700" loading={loading} />
        <StatCard label="Still owed" value={money(owed)} icon={Landmark} loading={!bills} />
        <StatCard label="Overdue" value={money(overdue)} icon={HandCoins} tone="bg-red-100 text-red-700" loading={!bills} />
      </div>
      <Panel>
        <div className="space-y-4 pt-2">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <NativeSelect value={f.vendorId} onChange={(v) => setF({ ...f, vendorId: v })} options={(vendors ?? []).map((v) => ({ value: v.id, label: v.name }))} placeholder="All suppliers" />
            <DateRangeFilter label="Payment date" value={dates} onChange={(r) => { setDates(r); setPage(1); }} className="w-full lg:col-span-2" />
          </div>
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead>Payment</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Supplier</TableHead>
                <FilterHead label="Method" options={['BANK_TRANSFER', 'CHEQUE', 'CASH', 'UPI', 'CARD', 'OTHER']} value={methods} onChange={(v) => { setMethods(v); setPage(1); }} />
                <TableHead>Bills</TableHead>
                <TableHead className="text-right">Amount (AED)</TableHead>
                <TableHead className="text-right">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeleton cols={7} />
              ) : rows.length === 0 ? (
                <EmptyRow cols={7} />
              ) : (
                rows.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell>
                      <button type="button" className="font-medium text-emerald-700 hover:underline" onClick={() => setViewing(p.id)}>
                        {p.paymentNumber}
                      </button>
                      <div className="text-xs text-muted-foreground">{p.chequeNumber ? `Cheque ${p.chequeNumber}` : p.transactionReference}</div>
                    </TableCell>
                    <TableCell>{fmtDate(p.paymentDate)}</TableCell>
                    <TableCell>{lookups.vendorName(p.vendorId)}</TableCell>
                    <TableCell>{humanize(p.paymentMethod)}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        {p.allocations.map((a) => (
                          <RowLink key={a.expenseBillId} href={`/expense/bills/${a.expenseBillId}`}>
                            {billNo(a.expenseBillId)}
                          </RowLink>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className={`text-right tabular-nums ${p.voided ? 'text-muted-foreground line-through' : ''}`}>{amt(p.amount)}</TableCell>
                    <TableCell className="text-right">
                      {p.voided ? (
                        <span title={p.voidReason}>
                          <FinBadge status="VOIDED" />
                        </span>
                      ) : (
                        can('EXPENSE_PAYMENT', 'REVERSE') && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-red-600"
                            onClick={() => {
                              setVoidDate(lookups.today);
                              setVoiding(p);
                            }}
                          >
                            Void
                          </Button>
                        )
                      )}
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
        open={!!voiding}
        onOpenChange={(o) => !o && setVoiding(null)}
        title={`Void ${voiding?.paymentNumber ?? ''}`}
        description="The bills it settled go back to owed and the journal is reversed."
        reasonLabel="Reason"
        reasonRequired
        destructive
        confirmLabel="Void payment"
        onConfirm={async (reason) => {
          if (!voiding) return false;
          const saved = await attempt(() => expenseApi.voidPayment(voiding.id, reason, voidDate || undefined), 'Payment voided');
          if (!saved) return false;
          reload();
          reloadBills();
        }}
      >
        <Field label="Void date" hint="Not before the payment date or in the future.">
          <Input type="date" value={voidDate} min={voiding?.paymentDate || undefined} max={lookups.today} onChange={(e) => setVoidDate(e.target.value)} />
        </Field>
      </ActionDialog>
      <PaymentDetail id={viewing} onClose={() => setViewing(null)} billNo={billNo} />
      <RecordSupplierPaymentDialog
        open={recording}
        onOpenChange={setRecording}
        vendors={vendors ?? []}
        bills={bills ?? []}
        onSaved={(p) => {
          setData((d) => [p, ...(d ?? [])]);
          setBills((b) => applyPaymentToBills(b ?? [], p));
        }}
      />
    </div>
  );
}

/** Full payment from the backend, with every bill it settled. */
function PaymentDetail({ id, onClose, billNo }: { id: string | null; onClose: () => void; billNo: (id: string) => string }) {
  const { data: p, loading } = useQuery(() => (id ? expenseApi.getPayment(id) : Promise.resolve(null)), [id]);
  return (
    <Dialog open={!!id} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{p?.paymentNumber ?? 'Payment'}</DialogTitle>
        </DialogHeader>
        {loading || !p ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <div className="space-y-4">
            <KV
              rows={[
                ['Supplier', lookups.vendorName(p.vendorId)],
                ['Date', fmtDate(p.paymentDate)],
                ['Amount', money(p.amount)],
                ['Method', humanize(p.paymentMethod)],
                ...(p.transactionReference ? [['Reference', p.transactionReference] as [string, string]] : []),
                ...(p.chequeNumber ? [['Cheque', `${p.chequeNumber}${p.chequeDate ? ` · ${fmtDate(p.chequeDate)}` : ''}`] as [string, string]] : []),
                ...(p.bankName ? [['Bank', p.bankName] as [string, string]] : []),
                ...(p.bankAccountRef ? [['Account / IBAN', p.bankAccountRef] as [string, string]] : []),
                ...(p.notes ? [['Notes', p.notes] as [string, string]] : []),
              ]}
            />
            {p.proofUrl && (
              <a href={p.proofUrl} target="_blank" rel="noreferrer" className="text-sm text-emerald-700 underline">
                View proof
              </a>
            )}
            <div>
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Bills settled</p>
              <Table>
                <TableBody>
                  {!p.allocations.length ? (
                    <EmptyRow cols={2} text="Not applied to any bill." />
                  ) : (
                    p.allocations.map((a) => (
                      <TableRow key={a.expenseBillId}>
                        <TableCell>
                          <RowLink href={`/expense/bills/${a.expenseBillId}`}>{billNo(a.expenseBillId)}</RowLink>
                        </TableCell>
                        <TableCell className="text-right tabular-nums">{amt(a.amount)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

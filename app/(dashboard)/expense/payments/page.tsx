'use client';

import { useMemo, useState } from 'react';
import { Banknote, HandCoins, Landmark, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { expenseApi, financeApi, lookups } from '@/lib/finance/api';
import { DemoNotice, EmptyRow, NativeSelect, PageHeader, Pager, Panel, RowLink, StatCard, TableSkeleton, amt, fmtDate, humanize, money, useQuery } from '@/components/finance/ui';
import { ALL_DATES, DateRangeFilter, FilterHead, inDateRange, type DateRange } from '@/components/finance/filters';
import { RecordSupplierPaymentDialog, applyPaymentToBills } from '@/components/finance/expense-dialogs';

const PER_PAGE = 10;

export default function SupplierPaymentsPage() {
  const { data, setData, loading } = useQuery(() => expenseApi.listPayments());
  const { data: bills, setData: setBills } = useQuery(() => expenseApi.listBills());
  const { data: vendors } = useQuery(() => expenseApi.listVendors());
  const { data: outstanding } = useQuery(() => financeApi.vendorOutstanding());
  const [f, setF] = useState({ vendorId: '' });
  const [methods, setMethods] = useState<string[]>([]);
  const [dates, setDates] = useState<DateRange>(ALL_DATES);
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);

  const rows = useMemo(
    () =>
      (data ?? []).filter(
        (p) => (!f.vendorId || p.vendorId === f.vendorId) && (!methods.length || methods.includes(p.paymentMethod)) && inDateRange(p.paymentDate, dates)
      ),
    [data, f, methods, dates]
  );
  const billNo = (id: string) => bills?.find((b) => b.id === id)?.billNumber ?? id;
  const monthPaid = (data ?? []).filter((p) => p.paymentDate.startsWith('2026-11')).reduce((a, p) => a + p.amount, 0);
  const owed = (outstanding ?? []).reduce((a, r) => a + r.outstanding, 0);
  const overdue = (outstanding ?? []).reduce((a, r) => a + r.overdue, 0);

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Supplier payments"
        subtitle="Money paid out to suppliers, allocated to their bills"
        actions={
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Record payment
          </Button>
        }
      />
      <DemoNotice />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Paid in Nov 2026" value={money(monthPaid)} icon={Banknote} tone="bg-emerald-100 text-emerald-700" loading={loading} />
        <StatCard label="Still owed" value={money(owed)} icon={Landmark} loading={!outstanding} />
        <StatCard label="Overdue" value={money(overdue)} icon={HandCoins} tone="bg-red-100 text-red-700" loading={!outstanding} />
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
                <FilterHead label="Method" options={['BANK_TRANSFER', 'CHEQUE', 'CASH', 'CARD', 'OTHER']} value={methods} onChange={(v) => { setMethods(v); setPage(1); }} />
                <TableHead>Paid from</TableHead>
                <TableHead>Bills</TableHead>
                <TableHead className="text-right">Amount (AED)</TableHead>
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
                      <span className="font-medium">{p.paymentNumber}</span>
                      <div className="text-xs text-muted-foreground">{p.chequeNumber ? `Cheque ${p.chequeNumber}` : p.transactionReference}</div>
                    </TableCell>
                    <TableCell>{fmtDate(p.paymentDate)}</TableCell>
                    <TableCell>{lookups.vendorName(p.vendorId)}</TableCell>
                    <TableCell>{humanize(p.paymentMethod)}</TableCell>
                    <TableCell>{lookups.accountName(p.paidFromAccountCode)}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        {p.allocations.map((a) => (
                          <RowLink key={a.expenseBillId} href={`/expense/bills/${a.expenseBillId}`}>
                            {billNo(a.expenseBillId)}
                          </RowLink>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{amt(p.amount)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pager page={page} total={rows.length} perPage={PER_PAGE} onChange={setPage} />
        </div>
      </Panel>
      <RecordSupplierPaymentDialog
        open={open}
        onOpenChange={setOpen}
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

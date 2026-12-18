'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCheck, FileClock, Plus, Search, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermissions } from '@/components/finance/permissions';
import { expenseApi, lookups } from '@/lib/finance/api';
import type { ExpenseBill } from '@/lib/finance/types';
import {
  ActionDialog,
  BuildingSelect,
  EmptyRow,
  FinBadge,
  NativeSelect,
  PageHeader,
  Pager,
  Panel,
  RowLink,
  StatCard,
  TableSkeleton,
  amt,
  fmtDate,
  money,
  useQuery,
} from '@/components/finance/ui';
import { ALL_DATES, DateRangeFilter, FilterHead, inDateRange, type DateRange } from '@/components/finance/filters';

const PER_PAGE = 10;
const STATUSES = ['DRAFT', 'APPROVED', 'PARTIALLY_PAID', 'PAID', 'CANCELLED'];

export default function ExpenseBillsPage() {
  const { data, setData, loading } = useQuery(() => expenseApi.listBills());
  const { data: vendors } = useQuery(() => expenseApi.listVendors());
  const [statuses, setStatuses] = useState<string[]>([]);
  const [dates, setDates] = useState<DateRange>(ALL_DATES);
  const [f, setF] = useState({ vendorId: '', buildingId: '', search: '' });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [approveOpen, setApproveOpen] = useState(false);
  const { can } = usePermissions();
  const bills = data ?? [];

  const rows = useMemo(
    () =>
      bills.filter(
        (b) =>
          (!statuses.length || statuses.includes(b.billStatus)) &&
          inDateRange(b.billDate, dates) &&
          (!f.vendorId || b.vendorId === f.vendorId) &&
          (!f.buildingId || b.lines.some((l) => l.buildingId === f.buildingId)) &&
          (!f.search || `${b.billNumber} ${b.vendorInvoiceNumber ?? ''}`.toLowerCase().includes(f.search.toLowerCase()))
      ),
    [bills, f, statuses, dates]
  );
  const pageRows = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const set = (k: keyof typeof f) => (v: string) => {
    setF((p) => ({ ...p, [k]: v }));
    setPage(1);
  };

  const month = lookups.today.slice(0, 7);
  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
  const year = month.slice(0, 4);
  const monthCost = bills.filter((b) => b.billStatus !== 'CANCELLED' && b.billStatus !== 'DRAFT' && (b.periodStart ?? b.billDate).startsWith(month)).reduce((a, b) => a + b.totalAmount, 0);
  const outstanding = bills.filter((b) => ['APPROVED', 'PARTIALLY_PAID'].includes(b.billStatus)).reduce((a, b) => a + b.balanceAmount, 0);
  const drafts = bills.filter((b) => b.billStatus === 'DRAFT');
  const overdue = bills.filter((b) => ['APPROVED', 'PARTIALLY_PAID'].includes(b.billStatus) && b.dueDate < lookups.today);
  const selectedDrafts = bills.filter((b) => selected.includes(b.id) && b.billStatus === 'DRAFT');

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Expenses"
        subtitle="Supplier bills, split per building and unit"
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/expense/payments">Supplier payments</Link>
            </Button>
            {can('EXPENSE_BILL', 'CREATE') && (
              <Button asChild className="bg-emerald-600 hover:bg-emerald-700">
                <Link href="/expense/bills/new">
                  <Plus className="h-4 w-4 mr-1" /> New bill
                </Link>
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label={`Cost (${monthLabel})`} value={money(monthCost)} hint="Approved bills, incl. VAT" icon={Wallet} loading={loading} />
        <StatCard label="Owed to suppliers" value={money(outstanding)} hint={`${overdue.length} bill(s) overdue`} icon={AlertTriangle} tone="bg-red-100 text-red-700" loading={loading} />
        <StatCard label="Draft bills" value={drafts.length} hint="Waiting for approval" icon={FileClock} tone="bg-amber-100 text-amber-700" loading={loading} />
        <StatCard label="Paid this year" value={money(bills.filter((b) => b.billDate.startsWith(year)).reduce((a, b) => a + b.paidAmount, 0))} icon={CheckCheck} tone="bg-emerald-100 text-emerald-700" loading={loading} />
      </div>

      <Panel title="Supplier bills">
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative w-full sm:w-auto">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Bill or supplier invoice no." value={f.search} onChange={(e) => set('search')(e.target.value)} />
            </div>
            <DateRangeFilter
              label="Bill date"
              value={dates}
              onChange={(r) => {
                setDates(r);
                setPage(1);
              }}
              className="w-full"
            />
            <NativeSelect value={f.vendorId} onChange={set('vendorId')} options={(vendors ?? []).map((v) => ({ value: v.id, label: v.name }))} placeholder="All suppliers" />
            <BuildingSelect value={f.buildingId} onChange={set('buildingId')} className="sm:w-full" />
          </div>
          {selected.length > 0 && (
            <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-4 py-2 text-sm">
              <span>
                {selected.length} selected, {selectedDrafts.length} draft
              </span>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" disabled={!selectedDrafts.length || !can('EXPENSE_BILL', 'APPROVE')} onClick={() => setApproveOpen(true)}>
                Approve drafts
              </Button>
            </div>
          )}
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead className="w-8">
                  <input
                    type="checkbox"
                    checked={pageRows.length > 0 && pageRows.every((r) => selected.includes(r.id))}
                    onChange={(e) => setSelected(e.target.checked ? pageRows.map((r) => r.id) : [])}
                  />
                </TableHead>
                <TableHead>Bill</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Buildings</TableHead>
                <TableHead>Period</TableHead>
                <TableHead>Due</TableHead>
                <TableHead className="text-right">Total (AED)</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <FilterHead
                  label="Status"
                  options={STATUSES}
                  value={statuses}
                  onChange={(v) => {
                    setStatuses(v);
                    setPage(1);
                  }}
                />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeleton cols={9} />
              ) : pageRows.length === 0 ? (
                <EmptyRow cols={9} text="No bills match these filters." />
              ) : (
                pageRows.map((b) => <BillRow key={b.id} b={b} checked={selected.includes(b.id)} onCheck={(c) => setSelected((s) => (c ? [...s, b.id] : s.filter((x) => x !== b.id)))} />)
              )}
            </TableBody>
          </Table>
          <Pager page={page} total={rows.length} perPage={PER_PAGE} onChange={setPage} />
        </div>
      </Panel>

      <ActionDialog
        open={approveOpen}
        onOpenChange={setApproveOpen}
        title={`Approve ${selectedDrafts.length} draft bill(s)`}
        description="Approval writes the unit cost split and posts the bill to the books (expense against each building, amount owed to the supplier)."
        confirmLabel="Approve"
        onConfirm={async () => {
          const ids = selectedDrafts.map((b) => b.id);
          const done = await Promise.allSettled(ids.map((id) => expenseApi.approveBill(id)));
          const approved = done.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
          const failed = done.flatMap((r) => (r.status === 'rejected' ? [String((r.reason as Error)?.message ?? r.reason)] : []));
          setData((d) => (d ?? []).map((b) => approved.find((a) => a.id === b.id) ?? b));
          setSelected([]);
          if (approved.length) toast.success(`${approved.length} bill(s) approved`);
          if (failed.length) toast.error(`${failed.length} bill(s) not approved: ${failed[0]}`);
          if (!approved.length) return false;
        }}
      />
    </div>
  );
}

function BillRow({ b, checked, onCheck }: { b: ExpenseBill; checked: boolean; onCheck: (c: boolean) => void }) {
  const buildings = [...new Set(b.lines.map((l) => lookups.buildingName(l.buildingId)))];
  const late = ['APPROVED', 'PARTIALLY_PAID'].includes(b.billStatus) && b.dueDate < lookups.today;
  return (
    <TableRow>
      <TableCell>
        <input type="checkbox" checked={checked} onChange={(e) => onCheck(e.target.checked)} />
      </TableCell>
      <TableCell>
        <RowLink href={`/expense/bills/${b.id}`}>{b.billNumber}</RowLink>
        <div className="text-xs text-muted-foreground">{b.vendorInvoiceNumber ?? 'No supplier invoice no.'}</div>
      </TableCell>
      <TableCell>
        {lookups.vendorName(b.vendorId)}
        <div className="text-xs text-muted-foreground">{b.expenseContractId ? 'Contract' : 'One-off'}</div>
      </TableCell>
      <TableCell className="max-w-48">
        <span className="line-clamp-2">{buildings.join(', ')}</span>
      </TableCell>
      <TableCell className="whitespace-nowrap">{b.periodStart ? `${fmtDate(b.periodStart)} – ${fmtDate(b.periodEnd)}` : '—'}</TableCell>
      <TableCell className={late ? 'text-red-600 font-medium whitespace-nowrap' : 'whitespace-nowrap'}>{fmtDate(b.dueDate)}</TableCell>
      <TableCell className="text-right tabular-nums">{amt(b.totalAmount)}</TableCell>
      <TableCell className="text-right tabular-nums">{amt(b.billStatus === 'CANCELLED' ? 0 : b.balanceAmount)}</TableCell>
      <TableCell>
        <FinBadge status={b.billStatus} />
      </TableCell>
    </TableRow>
  );
}

'use client';

import { useMemo, useState } from 'react';
import { FileSignature, Plus, Repeat, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { usePermissions } from '@/components/finance/permissions';
import { expenseApi, lookups } from '@/lib/finance/api';
import { BuildingSelect, EmptyRow, FinBadge, NativeSelect, PageHeader, Panel, RowLink, StatCard, TableSkeleton, amt, fmtDate, humanize, money, useQuery, usePaged } from '@/components/finance/ui';
import { ALL_DATES, DateRangeFilter, FilterHead, type DateRange } from '@/components/finance/filters';
import { ContractDialog } from '@/components/finance/contract-form';

export default function ExpenseContractsPage() {
  const { data, setData, loading } = useQuery(() => expenseApi.listContracts());
  const { data: vendors } = useQuery(() => expenseApi.listVendors());
  const { data: categories } = useQuery(() => expenseApi.listCategories());
  const [f, setF] = useState({ vendorId: '', buildingId: '' });
  const [statuses, setStatuses] = useState<string[]>([]);
  const [dates, setDates] = useState<DateRange>(ALL_DATES);
  const [open, setOpen] = useState(false);
  const { can } = usePermissions();
  const contracts = data ?? [];

  const rows = useMemo(
    () => contracts.filter((c) => (!statuses.length || statuses.includes(c.contractStatus)) && (dates.preset === 'ALL' || ((!dates.to || c.startDate <= dates.to) && (!dates.from || !c.endDate || c.endDate >= dates.from))) && (!f.vendorId || c.vendorId === f.vendorId) && (!f.buildingId || c.buildings.some((b) => b.buildingId === f.buildingId))),
    [contracts, f, statuses, dates]
  );
  const { pageRows, pager } = usePaged(rows);
  const active = contracts.filter((c) => c.contractStatus === 'ACTIVE');
  const monthly = active.reduce((a, c) => a + c.amountPerCycle / ({ MONTHLY: 1, QUARTERLY: 3, HALF_YEARLY: 6, YEARLY: 12 }[c.billingCycle] ?? 1), 0);

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Supplier contracts"
        subtitle="Recurring supplier costs and how they split across buildings"
        actions={
          can('EXPENSE_CONTRACT', 'CREATE') && (
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setOpen(true)}>
              <Plus className="h-4 w-4 mr-1" /> New contract
            </Button>
          )
        }
      />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Active contracts" value={active.length} icon={FileSignature} loading={loading} />
        <StatCard label="Committed cost / month" value={money(monthly)} hint="Before VAT" icon={Wallet} tone="bg-emerald-100 text-emerald-700" loading={loading} />
        <StatCard label="Auto-drafting bills" value={active.filter((c) => c.autoDraftBills).length} icon={Repeat} tone="bg-purple-100 text-purple-700" loading={loading} />
      </div>
      <Panel>
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row gap-3">
            <DateRangeFilter label="Running" value={dates} onChange={setDates} className="sm:w-72" />
            <NativeSelect value={f.vendorId} onChange={(v) => setF({ ...f, vendorId: v })} options={(vendors ?? []).map((v) => ({ value: v.id, label: v.name }))} placeholder="All suppliers" className="sm:w-56" />
            <BuildingSelect value={f.buildingId} onChange={(v) => setF({ ...f, buildingId: v })} />
          </div>
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead>Contract</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Buildings</TableHead>
                <TableHead>Term</TableHead>
                <TableHead>Cycle</TableHead>
                <TableHead className="text-right">Per cycle (AED)</TableHead>
                <FilterHead label="Status" options={['DRAFT', 'ACTIVE', 'ENDED', 'TERMINATED']} value={statuses} onChange={setStatuses} />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeleton cols={8} />
              ) : rows.length === 0 ? (
                <EmptyRow cols={8} />
              ) : (
                pageRows.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <RowLink href={`/expense/contracts/${c.id}`}>{c.contractNumber}</RowLink>
                      <div className="text-xs text-muted-foreground">{c.title}</div>
                    </TableCell>
                    <TableCell>{lookups.vendorName(c.vendorId)}</TableCell>
                    <TableCell>{lookups.categoryName(c.expenseCategoryId)}</TableCell>
                    <TableCell>{c.buildings.map((b) => lookups.buildingName(b.buildingId)).join(', ')}</TableCell>
                    <TableCell className="whitespace-nowrap">
                      {fmtDate(c.startDate)} – {c.endDate ? fmtDate(c.endDate) : 'open'}
                    </TableCell>
                    <TableCell>{humanize(c.billingCycle)}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(c.amountPerCycle)}</TableCell>
                    <TableCell>
                      <FinBadge status={c.contractStatus} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {pager}
        </div>
      </Panel>
      <ContractDialog open={open} onOpenChange={setOpen} vendors={vendors ?? []} categories={categories ?? []} onSaved={(c) => setData((d) => [c, ...(d ?? [])])} />
    </div>
  );
}

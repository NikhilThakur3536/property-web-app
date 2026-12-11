'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Ban, Pencil, PlayCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { expenseApi, lookups } from '@/lib/finance/api';
import { usePermissions } from '@/components/finance/permissions';
import { ALLOCATION_METHOD_LABEL, ActionDialog, EmptyRow, FinBadge, KV, PageHeader, Panel, RowLink, amt, attempt, fmtDate, humanize, money, useQuery } from '@/components/finance/ui';
import { ContractDialog } from '@/components/finance/contract-form';

export default function ContractDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { data: c, setData: setC, loading } = useQuery(() => expenseApi.getContract(id), [id]);
  const { data: bills } = useQuery(() => expenseApi.listBills({ expenseContractId: id }), [id]);
  const { can } = usePermissions();
  const { data: vendors } = useQuery(() => expenseApi.listVendors());
  const { data: categories } = useQuery(() => expenseApi.listCategories());
  const [dialog, setDialog] = useState<'edit' | 'activate' | 'terminate' | null>(null);

  if (!c) return <div className="p-6">{loading ? <Skeleton className="h-64 w-full" /> : <p className="text-muted-foreground">Contract not found.</p>}</div>;

  const amounts = expenseApi.contractBuildingAmounts(c);
  const rows = c.buildings.map((b) => {
    const allocs = expenseApi.allocateLine({ id: b.buildingId, buildingId: b.buildingId, totalAmount: amounts[b.buildingId], unitAllocationMethod: b.unitAllocationMethod });
    return { ...b, cost: amounts[b.buildingId], units: allocs.length, avg: allocs.length ? amounts[b.buildingId] / allocs.length : null, min: Math.min(...allocs.map((a) => a.amount)), max: Math.max(...allocs.map((a) => a.amount)) };
  });
  const contractBills = (bills ?? []).filter((b) => b.expenseContractId === c.id);

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        inTopbar
        title={`${c.contractNumber} · ${c.title}`}
        subtitle={`${lookups.vendorName(c.vendorId)} · ${lookups.categoryName(c.expenseCategoryId)}`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/expense/contracts">
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Link>
            </Button>
            {(c.contractStatus === 'DRAFT' || c.contractStatus === 'ACTIVE') && can('EXPENSE_CONTRACT', 'UPDATE') && (
              <Button variant="outline" onClick={() => setDialog('edit')}>
                <Pencil className="h-4 w-4 mr-1" /> Edit
              </Button>
            )}
            {c.contractStatus === 'DRAFT' && can('EXPENSE_CONTRACT', 'UPDATE') && (
              <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('activate')}>
                <PlayCircle className="h-4 w-4 mr-1" /> Activate
              </Button>
            )}
            {c.contractStatus === 'ACTIVE' && can('EXPENSE_CONTRACT', 'UPDATE') && (
              <Button variant="destructive" onClick={() => setDialog('terminate')}>
                <Ban className="h-4 w-4 mr-1" /> Terminate
              </Button>
            )}
          </>
        }
      />
      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title={
            <span className="flex items-center justify-between w-full">
              Contract <FinBadge status={c.contractStatus} />
            </span>
          }
        >
          <KV
            rows={[
              ['Term', `${fmtDate(c.startDate)} – ${c.endDate ? fmtDate(c.endDate) : 'open ended'}`],
              ['Billing cycle', humanize(c.billingCycle)],
              ['Total per cycle', money(c.amountPerCycle)],
              ['VAT', `${c.taxPercent}% ${c.isTaxInclusive ? '(inclusive)' : ''}`],
              ['Auto-draft bills', c.autoDraftBills ? 'Yes, each cycle' : 'No'],
            ]}
          />
        </Panel>
        <Panel title="Bills from this contract" className="lg:col-span-2">
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead>Bill</TableHead>
                <TableHead>Period</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Balance</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {contractBills.length === 0 ? (
                <EmptyRow cols={5} text="No bills yet. They are drafted automatically once the contract is active." />
              ) : (
                contractBills.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell>
                      <RowLink href={`/expense/bills/${b.id}`}>{b.billNumber}</RowLink>
                    </TableCell>
                    <TableCell>{b.periodStart ? fmtDate(b.periodStart).slice(3) : '—'}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(b.totalAmount)}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(b.balanceAmount)}</TableCell>
                    <TableCell>
                      <FinBadge status={b.billStatus} />
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Panel>
      </div>

      <Panel title="Cost per building and unit (per cycle, before VAT)">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Building</TableHead>
              <TableHead>Split</TableHead>
              <TableHead>Unit split</TableHead>
              <TableHead>Recharge</TableHead>
              <TableHead className="text-right">Building cost</TableHead>
              <TableHead className="text-right">Units</TableHead>
              <TableHead className="text-right">Avg unit cost</TableHead>
              <TableHead className="text-right">Range</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((r) => (
              <TableRow key={r.buildingId}>
                <TableCell className="font-medium">{lookups.buildingName(r.buildingId)}</TableCell>
                <TableCell>{r.allocationType === 'PERCENT' ? `${r.percent}%` : humanize(r.allocationType)}</TableCell>
                <TableCell>{ALLOCATION_METHOD_LABEL[r.unitAllocationMethod]}</TableCell>
                <TableCell>{r.isRecoverable ? 'Yes' : 'No'}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(r.cost)}</TableCell>
                <TableCell className="text-right">{r.units || '—'}</TableCell>
                <TableCell className="text-right tabular-nums">{r.avg != null ? amt(r.avg) : '—'}</TableCell>
                <TableCell className="text-right tabular-nums text-muted-foreground">{r.units ? (r.min === r.max ? 'same' : `${amt(r.min)} – ${amt(r.max)}`) : '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={4} className="text-right">
                Total
              </TableCell>
              <TableCell className="text-right tabular-nums">{amt(rows.reduce((a, r) => a + r.cost, 0))}</TableCell>
              <TableCell colSpan={3} />
            </TableRow>
          </TableFooter>
        </Table>
      </Panel>

      <ContractDialog open={dialog === 'edit'} onOpenChange={(o) => !o && setDialog(null)} vendors={vendors ?? []} categories={categories ?? []} initial={c} onSaved={(n) => setC(n)} />
      <ActionDialog
        open={dialog === 'activate'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Activate contract"
        description="Draft bills will be prepared automatically from the start date."
        confirmLabel="Activate"
        onConfirm={async () => {
          const n = await attempt(() => expenseApi.activateContract(c.id), 'Contract activated');
          if (!n) return false;
          setC(n);
        }}
      />
      <ActionDialog
        open={dialog === 'terminate'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Terminate contract"
        description="No further bills will be drafted. Existing bills are not changed."
        destructive
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Terminate"
        onConfirm={async (reason) => {
          const n = await attempt(() => expenseApi.terminateContract(c.id, reason, lookups.today), 'Contract terminated');
          if (!n) return false;
          setC(n);
        }}
      />
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { expenseApi, lookups } from '@/lib/finance/api';
import type { AllocationType, BillingCycle, ContractBuilding, ExpenseCategory, ExpenseContract, ExpenseVendor, UnitAllocationMethod } from '@/lib/finance/types';
import { ALLOCATION_METHOD_LABEL, ActionDialog, Field, NativeSelect, amt, attempt, money } from './ui';

const CYCLES: BillingCycle[] = ['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY'];

type Split = { on: boolean; allocationType: AllocationType; value: string; method: UnitAllocationMethod; isRecoverable: boolean };

const emptySplits = (): Record<string, Split> =>
  Object.fromEntries(lookups.buildings.map((b) => [b.id, { on: false, allocationType: 'EQUAL' as AllocationType, value: '', method: 'EQUAL' as UnitAllocationMethod, isRecoverable: false }]));

export function ContractDialog({
  open,
  onOpenChange,
  vendors,
  categories,
  initial,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  vendors: ExpenseVendor[];
  categories: ExpenseCategory[];
  initial?: ExpenseContract | null;
  onSaved: (c: ExpenseContract) => void;
}) {
  const [f, setF] = useState({ vendorId: '', expenseCategoryId: '', title: '', startDate: lookups.today, endDate: '', billingCycle: 'MONTHLY', amountPerCycle: '', taxPercent: '5', isTaxInclusive: false, autoDraftBills: true, notes: '' });
  const [splits, setSplits] = useState<Record<string, Split>>(emptySplits);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setF({
        vendorId: initial.vendorId,
        expenseCategoryId: initial.expenseCategoryId,
        title: initial.title,
        startDate: initial.startDate,
        endDate: initial.endDate ?? '',
        billingCycle: initial.billingCycle,
        amountPerCycle: String(initial.amountPerCycle),
        taxPercent: String(initial.taxPercent),
        isTaxInclusive: initial.isTaxInclusive,
        autoDraftBills: initial.autoDraftBills,
        notes: initial.notes ?? '',
      });
      const s = emptySplits();
      initial.buildings.forEach((b) => (s[b.buildingId] = { on: true, allocationType: b.allocationType, value: String(b.amount ?? b.percent ?? ''), method: b.unitAllocationMethod, isRecoverable: b.isRecoverable }));
      setSplits(s);
    } else {
      setF((x) => ({ ...x, vendorId: '', expenseCategoryId: '', title: '', amountPerCycle: '', notes: '' }));
      setSplits(emptySplits());
    }
  }, [open, initial]);

  const [tried, setTried] = useState(false);
  useEffect(() => {
    if (open) setTried(false);
  }, [open]);
  const buildings: ContractBuilding[] = Object.entries(splits)
    .filter(([, s]) => s.on)
    .map(([buildingId, s]) => ({
      buildingId,
      allocationType: s.allocationType,
      amount: s.allocationType === 'FIXED' ? Number(s.value || 0) : null,
      percent: s.allocationType === 'PERCENT' ? Number(s.value || 0) : null,
      unitAllocationMethod: s.method,
      isRecoverable: s.isRecoverable,
    }));
  const total = Number(f.amountPerCycle || 0);
  const resolved = expenseApi.contractBuildingAmounts({ amountPerCycle: total, buildings });
  const splitSum = Object.values(resolved).reduce((a, v) => a + v, 0);
  const balanced = buildings.length > 0 && Math.abs(splitSum - total) < 0.01;
  const setS = (id: string, p: Partial<Split>) => setSplits((s) => ({ ...s, [id]: { ...s[id], ...p } }));

  return (
    <ActionDialog
      wide
      open={open}
      onOpenChange={onOpenChange}
      title={initial ? `Edit ${initial.contractNumber}` : 'New supplier contract'}
      description="A recurring agreement with a supplier. A draft bill is prepared each cycle, split across the buildings below."
      confirmLabel={initial ? 'Save changes' : 'Create contract'}
      onConfirm={async () => {
        setTried(true);
        if (!f.vendorId || !f.expenseCategoryId || !f.title.trim() || !f.startDate || total <= 0) {
          toast.error('Supplier, category, title, start date and amount are required');
          return false;
        }
        if (!balanced) {
          toast.error(`Building split adds up to ${money(splitSum)}, not ${money(total)}`);
          return false;
        }
        // once active only the title, notes, end date and auto-drafting can change
        const locked = initial && initial.contractStatus !== 'DRAFT';
        const saved = await attempt(
          () =>
            expenseApi.saveContract(
              locked
                ? ({ id: initial.id, title: f.title, endDate: f.endDate || null, autoDraftBills: f.autoDraftBills, notes: f.notes || null })
                : {
                    id: initial?.id,
                    vendorId: f.vendorId,
                    expenseCategoryId: f.expenseCategoryId,
                    title: f.title,
                    startDate: f.startDate,
                    endDate: f.endDate || null,
                    billingCycle: f.billingCycle,
                    amountPerCycle: total,
                    taxPercent: Number(f.taxPercent || 0),
                    isTaxInclusive: f.isTaxInclusive,
                    autoDraftBills: f.autoDraftBills,
                    notes: f.notes || null,
                    buildings,
                  }
            ),
          initial ? 'Contract updated' : 'Contract created as draft'
        );
        if (!saved) return false;
        onSaved(saved);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Supplier" required error={tried && !f.vendorId ? 'Supplier is required' : undefined}>
          <NativeSelect value={f.vendorId} onChange={(v) => setF({ ...f, vendorId: v })} options={vendors.map((v) => ({ value: v.id, label: v.name }))} placeholder="Select supplier" />
        </Field>
        <Field label="Category" required error={tried && !f.expenseCategoryId ? 'Category is required' : undefined}>
          <NativeSelect value={f.expenseCategoryId} onChange={(v) => setF({ ...f, expenseCategoryId: v })} options={categories.map((c) => ({ value: c.id, label: c.name }))} placeholder="Select category" />
        </Field>
        <Field label="Title" required error={tried && !f.title.trim() ? 'Title is required' : undefined} className="sm:col-span-2">
          <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Security guards - 3 buildings" />
        </Field>
        <Field label="Start date" required error={tried && !f.startDate ? 'Start date is required' : undefined}>
          <Input type="date" value={f.startDate} onChange={(e) => setF({ ...f, startDate: e.target.value })} />
        </Field>
        <Field label="End date (optional)">
          <Input type="date" value={f.endDate} onChange={(e) => setF({ ...f, endDate: e.target.value })} />
        </Field>
        <Field label="Billing cycle">
          <NativeSelect value={f.billingCycle} onChange={(v) => setF({ ...f, billingCycle: v })} options={CYCLES} />
        </Field>
        <Field label="Total cost per cycle (AED)" required error={tried && total <= 0 ? 'Enter an amount greater than 0' : undefined}>
          <Input type="number" value={f.amountPerCycle} onChange={(e) => setF({ ...f, amountPerCycle: e.target.value })} />
        </Field>
        <Field label="VAT %">
          <Input type="number" value={f.taxPercent} onChange={(e) => setF({ ...f, taxPercent: e.target.value })} />
        </Field>
        <div className="flex items-end gap-6 pb-1">
          <Label className="flex items-center gap-2">
            <Switch checked={f.isTaxInclusive} onCheckedChange={(c) => setF({ ...f, isTaxInclusive: c })} /> VAT inclusive
          </Label>
          <Label className="flex items-center gap-2">
            <Switch checked={f.autoDraftBills} onCheckedChange={(c) => setF({ ...f, autoDraftBills: c })} /> Auto-draft bills
          </Label>
        </div>
      </div>

      <div className="space-y-2">
        <Label>Split per building</Label>
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead>Building</TableHead>
                <TableHead>Split</TableHead>
                <TableHead className="w-28">Value</TableHead>
                <TableHead>Unit split</TableHead>
                <TableHead>Recharge</TableHead>
                <TableHead className="text-right">Building cost</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lookups.buildings.map((b) => {
                const s = splits[b.id];
                return (
                  <TableRow key={b.id} className={s.on ? '' : 'opacity-60'}>
                    <TableCell>
                      <Label className="flex items-center gap-2 font-normal">
                        <input type="checkbox" checked={s.on} onChange={(e) => setS(b.id, { on: e.target.checked })} /> {b.name}
                      </Label>
                    </TableCell>
                    <TableCell>
                      <NativeSelect value={s.allocationType} disabled={!s.on} onChange={(v) => setS(b.id, { allocationType: v as AllocationType })} options={['EQUAL', 'FIXED', 'PERCENT']} className="w-28" />
                    </TableCell>
                    <TableCell>
                      <Input type="number" className="h-8" disabled={!s.on || s.allocationType === 'EQUAL'} value={s.allocationType === 'EQUAL' ? '' : s.value} placeholder={s.allocationType === 'PERCENT' ? '%' : s.allocationType === 'FIXED' ? 'AED' : 'auto'} onChange={(e) => setS(b.id, { value: e.target.value })} />
                    </TableCell>
                    <TableCell>
                      <NativeSelect value={s.method} disabled={!s.on} onChange={(v) => setS(b.id, { method: v as UnitAllocationMethod })} options={Object.entries(ALLOCATION_METHOD_LABEL).map(([value, label]) => ({ value, label }))} className="w-48" />
                    </TableCell>
                    <TableCell>
                      <Switch disabled={!s.on} checked={s.isRecoverable} onCheckedChange={(c) => setS(b.id, { isRecoverable: c })} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{s.on ? amt(resolved[b.id]) : '—'}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        <p className={`text-sm ${balanced || !total ? 'text-muted-foreground' : 'text-red-600'}`}>
          Split total {money(splitSum)} of {money(total)} {balanced ? '✓' : ''}
        </p>
      </div>
    </ActionDialog>
  );
}

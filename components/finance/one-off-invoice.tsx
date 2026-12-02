'use client';

import { useEffect, useMemo, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { collectionApi, lookups } from '@/lib/finance/api';
import type { CollectionCategory, CollectionInvoice, PayerType } from '@/lib/finance/types';
import { ActionDialog, BuildingSelect, Field, NativeSelect, amt, money, newId } from './ui';

type Line = { key: string; propertyId: string; categoryId: string; name: string; amount: string; taxPercent: string };
const blank = (): Line => ({ key: newId('l'), propertyId: '', categoryId: '', name: '', amount: '', taxPercent: '5' });

/** One-off collection invoice (collection/invoice/create), e.g. a repair recharged to a landlord. */
export function OneOffInvoiceDialog({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; onSaved: (inv: CollectionInvoice) => void }) {
  const [h, setH] = useState({ buildingId: '', payerType: 'LANDLORD' as PayerType, payerUserId: '', dueDate: '' });
  const [lines, setLines] = useState<Line[]>([blank()]);
  const [cats, setCats] = useState<CollectionCategory[]>([]);
  useEffect(() => {
    collectionApi.listCategories().then((c) => setCats(c.filter((x) => !x.billedElsewhere && x.status === 'ACTIVE')));
  }, []);
  useEffect(() => {
    if (open) {
      setH({ buildingId: '', payerType: 'LANDLORD', payerUserId: '', dueDate: '' });
      setLines([blank()]);
    }
  }, [open]);

  const units = h.buildingId ? lookups.unitsOf(h.buildingId) : [];
  const payers = useMemo(() => {
    const ids = [...new Set(units.map((u) => (h.payerType === 'LANDLORD' ? u.ownerId : u.tenantId)).filter(Boolean) as string[])];
    return ids.map((id) => ({ value: id, label: lookups.personName(id) }));
  }, [units, h.payerType]);
  const payerUnits = units.filter((u) => (h.payerType === 'LANDLORD' ? u.ownerId : u.tenantId) === h.payerUserId);
  const sub = lines.reduce((a, l) => a + Number(l.amount || 0), 0);
  const tax = lines.reduce((a, l) => a + (Number(l.amount || 0) * Number(l.taxPercent || 0)) / 100, 0);
  const setL = (k: string, p: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === k ? { ...l, ...p } : l)));

  return (
    <ActionDialog
      wide
      open={open}
      onOpenChange={onOpenChange}
      title="One-off collection invoice"
      confirmLabel="Create & email"
      onConfirm={() => {
        if (!h.buildingId || !h.payerUserId || !h.dueDate || lines.some((l) => !l.propertyId || !l.name || !(Number(l.amount) > 0))) {
          toast.error('Fill in building, payer, due date and every line');
          return false;
        }
        const items = lines.map((l) => {
          const amount = Number(l.amount);
          const taxAmount = Math.round(amount * Number(l.taxPercent || 0)) / 100;
          return { id: newId('it'), buildingChargeId: null, collectionCategoryId: l.categoryId || null, expenseCategoryId: cats.find((c) => c.id === l.categoryId)?.linkedExpenseCategoryId ?? null, propertyId: l.propertyId, name: l.name, calcType: 'FIXED_PER_UNIT' as const, quantity: 1, unitAmount: amount, amount, taxPercent: Number(l.taxPercent || 0), taxAmount };
        });
        const total = Math.round((sub + tax) * 100) / 100;
        onSaved({
          id: newId('ci'),
          invoiceNumber: `COL-${lookups.today.slice(0, 7).replace('-', '')}-${Math.floor(Math.random() * 900) + 100}`,
          buildingId: h.buildingId,
          payerType: h.payerType,
          payerUserId: h.payerUserId,
          invoiceType: 'ONE_OFF',
          periodStart: lookups.today,
          periodEnd: lookups.today,
          issueDate: lookups.today,
          dueDate: h.dueDate,
          subtotal: sub,
          taxAmount: tax,
          discountAmount: 0,
          lateFeeAmount: 0,
          totalAmount: total,
          paidAmount: 0,
          balanceAmount: total,
          invoiceStatus: 'DUE',
          lastReminderAt: null,
          items,
        });
        toast.success('Invoice created and emailed');
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Building">
          <BuildingSelect value={h.buildingId} onChange={(v) => setH({ ...h, buildingId: v, payerUserId: '' })} placeholder="Select building" className="sm:w-full" />
        </Field>
        <Field label="Bill to">
          <NativeSelect value={h.payerType} onChange={(v) => setH({ ...h, payerType: v as PayerType, payerUserId: '' })} options={['LANDLORD', 'TENANT']} />
        </Field>
        <Field label="Payer">
          <NativeSelect value={h.payerUserId} onChange={(v) => setH({ ...h, payerUserId: v })} options={payers} placeholder={h.buildingId ? 'Select payer' : 'Pick a building first'} />
        </Field>
        <Field label="Due date">
          <Input type="date" value={h.dueDate} onChange={(e) => setH({ ...h, dueDate: e.target.value })} />
        </Field>
      </div>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead className="min-w-32">Unit</TableHead>
              <TableHead className="min-w-32">Category</TableHead>
              <TableHead className="min-w-48">Description</TableHead>
              <TableHead className="w-28">Amount</TableHead>
              <TableHead className="w-20">VAT %</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((l) => (
              <TableRow key={l.key}>
                <TableCell>
                  <NativeSelect value={l.propertyId} onChange={(v) => setL(l.key, { propertyId: v })} options={payerUnits.map((u) => ({ value: u.id, label: u.name }))} placeholder="Unit" />
                </TableCell>
                <TableCell>
                  <NativeSelect value={l.categoryId} onChange={(v) => setL(l.key, { categoryId: v, name: l.name || cats.find((c) => c.id === v)?.name || '' })} options={cats.map((c) => ({ value: c.id, label: c.name }))} placeholder="—" />
                </TableCell>
                <TableCell>
                  <Input value={l.name} onChange={(e) => setL(l.key, { name: e.target.value })} />
                </TableCell>
                <TableCell>
                  <Input type="number" value={l.amount} onChange={(e) => setL(l.key, { amount: e.target.value })} />
                </TableCell>
                <TableCell>
                  <Input type="number" value={l.taxPercent} onChange={(e) => setL(l.key, { taxPercent: e.target.value })} />
                </TableCell>
                <TableCell>
                  <Button size="icon" variant="ghost" disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between">
        <Button size="sm" variant="outline" onClick={() => setLines((l) => [...l, blank()])}>
          <Plus className="h-4 w-4 mr-1" /> Add line
        </Button>
        <span className="text-sm">
          Subtotal {money(sub)} · VAT {money(tax)} · <strong>Total {amt(sub + tax)}</strong>
        </span>
      </div>
    </ActionDialog>
  );
}

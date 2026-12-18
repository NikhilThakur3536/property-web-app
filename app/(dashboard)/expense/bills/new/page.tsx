'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { expenseApi, lookups, uploadMedia } from '@/lib/finance/api';
import { usePermissions } from '@/components/finance/permissions';
import type { UnitAllocationMethod } from '@/lib/finance/types';
import { ALLOCATION_METHOD_LABEL, Field, NativeSelect, PageHeader, Panel, amt, attempt, money, newId, useQuery } from '@/components/finance/ui';

type LineForm = { key: string; buildingId: string; expenseCategoryId: string; description: string; amount: string; taxPercent: string; method: UnitAllocationMethod; isRecoverable: boolean };

const blankLine = (cat = ''): LineForm => ({ key: newId('l'), buildingId: '', expenseCategoryId: cat, description: '', amount: '', taxPercent: '5', method: 'EQUAL', isRecoverable: false });
const addDays = (d: string, n: number) => {
  const x = new Date(`${d}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + n);
  return x.toISOString().slice(0, 10);
};

export default function NewExpenseBillPage() {
  const router = useRouter();
  const { data: vendors } = useQuery(() => expenseApi.listVendors());
  const { data: contracts } = useQuery(() => expenseApi.listContracts());
  const { data: categories } = useQuery(() => expenseApi.listCategories());
  const [h, setH] = useState({ vendorId: '', contractId: '', vendorInvoiceNumber: '', billDate: lookups.today, dueDate: addDays(lookups.today, 30), periodStart: '', periodEnd: '', notes: '' });
  const [lines, setLines] = useState<LineForm[]>([blankLine()]);
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const { can } = usePermissions();

  const vendor = vendors?.find((v) => v.id === h.vendorId);
  const vendorContracts = (contracts ?? []).filter((c) => c.vendorId === h.vendorId && c.contractStatus === 'ACTIVE');
  const setLine = (key: string, p: Partial<LineForm>) => setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...p } : l)));

  const pickVendor = (vendorId: string) => {
    const v = vendors?.find((x) => x.id === vendorId);
    setH((x) => ({ ...x, vendorId, contractId: '', dueDate: addDays(x.billDate, v?.paymentTermsDays ?? 30) }));
    setLines([blankLine(v?.categoryIds?.[0] ?? '')]);
  };

  const pickContract = (contractId: string) => {
    setH((x) => ({ ...x, contractId }));
    const c = contracts?.find((x) => x.id === contractId);
    if (!c) return;
    const amounts = expenseApi.contractBuildingAmounts(c);
    setLines(
      c.buildings.map((b) => ({
        key: newId('l'),
        buildingId: b.buildingId,
        expenseCategoryId: c.expenseCategoryId,
        description: c.title,
        amount: String(amounts[b.buildingId] ?? 0),
        taxPercent: String(c.taxPercent),
        method: b.unitAllocationMethod,
        isRecoverable: b.isRecoverable,
      }))
    );
  };

  const calc = lines.map((l) => {
    const amount = Number(l.amount || 0);
    const tax = Math.round(amount * Number(l.taxPercent || 0)) / 100;
    return { amount, tax, total: amount + tax };
  });
  const subtotal = calc.reduce((a, c) => a + c.amount, 0);
  const tax = calc.reduce((a, c) => a + c.tax, 0);

  const save = async (approve: boolean) => {
    if (!h.vendorId) return toast.error('Choose a supplier');
    if (lines.some((l) => !l.buildingId || !l.expenseCategoryId)) return toast.error('Each line needs a building and a category');
    if (lines.some((l) => !(Number(l.amount) > 0))) return toast.error('Amount must be greater than 0');
    if (lines.some((l) => !(Number(l.taxPercent || 0) >= 0 && Number(l.taxPercent || 0) <= 100))) return toast.error('VAT % must be between 0 and 100');
    if (h.dueDate && h.dueDate < h.billDate) return toast.error('Due date cannot be before the bill date');
    if (h.periodStart && h.periodEnd && h.periodEnd < h.periodStart) return toast.error('Service period end cannot be before its start');
    setSaving(true);
    const invoiceNo = h.vendorInvoiceNumber.trim();
    if (invoiceNo) {
      try {
        const existing = await expenseApi.listBills({ vendorId: h.vendorId });
        const dup = existing.find((b: any) => b.vendorId === h.vendorId && (b.vendorInvoiceNumber ?? '').trim().toLowerCase() === invoiceNo.toLowerCase() && b.billStatus !== 'CANCELLED');
        if (dup) {
          setSaving(false);
          return toast.error(`This supplier invoice number already exists on bill ${dup.billNumber ?? dup.id}`);
        }
      } catch {
        /* the API still rejects duplicates if this lookup fails */
      }
    }
    const bill = await attempt(async () => {
      const media = file ? await uploadMedia(file) : null;
      return expenseApi.createBill({
        vendorId: h.vendorId,
        expenseContractId: h.contractId || null,
        vendorInvoiceNumber: h.vendorInvoiceNumber || null,
        billDate: h.billDate,
        dueDate: h.dueDate || undefined,
        periodStart: h.periodStart || null,
        periodEnd: h.periodEnd || null,
        attachmentMediaId: media?.id ?? null,
        notes: h.notes || null,
        lines: lines.map((l) => ({
          expenseCategoryId: l.expenseCategoryId,
          buildingId: l.buildingId,
          description: l.description || undefined,
          amount: Number(l.amount),
          taxPercent: Number(l.taxPercent || 0),
          unitAllocationMethod: l.method,
          isRecoverable: l.isRecoverable,
        })),
      });
    });
    if (!bill) return setSaving(false);
    if (approve) {
      const ok = await attempt(() => expenseApi.approveBill(bill.id), 'Bill saved and approved');
      if (!ok) toast.message('The bill was saved as a draft; approve it from the bill page.');
    } else toast.success('Draft bill saved');
    router.push(`/expense/bills/${bill.id}`);
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="New supplier bill"
        subtitle="One supplier invoice, split across buildings"
        actions={
          <Button variant="outline" asChild>
            <Link href="/expense">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Link>
          </Button>
        }
      />

      <Panel title="Supplier invoice">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Supplier">
            <NativeSelect value={h.vendorId} onChange={pickVendor} options={(vendors ?? []).filter((v) => v.status === 'ACTIVE').map((v) => ({ value: v.id, label: v.name }))} placeholder="Select supplier" />
          </Field>
          <Field label="Contract (optional)" hint={h.vendorId && !vendorContracts.length ? 'No active contracts, enter lines by hand' : 'Fills lines from the contract split'}>
            <NativeSelect value={h.contractId} onChange={pickContract} disabled={!vendorContracts.length} options={vendorContracts.map((c) => ({ value: c.id, label: `${c.contractNumber} · ${c.title}` }))} placeholder="One-off expense" />
          </Field>
          <Field label="Supplier invoice no.">
            <Input value={h.vendorInvoiceNumber} onChange={(e) => setH({ ...h, vendorInvoiceNumber: e.target.value })} />
          </Field>
          <Field label="Attachment" hint={file?.name}>
            <Input type="file" accept=".pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </Field>
          <Field label="Bill date">
            <Input type="date" value={h.billDate} onChange={(e) => setH({ ...h, billDate: e.target.value, dueDate: addDays(e.target.value, vendor?.paymentTermsDays ?? 30) })} />
          </Field>
          <Field label="Due date" hint={vendor ? `Terms: ${vendor.paymentTermsDays} days` : undefined}>
            <Input type="date" min={h.billDate} value={h.dueDate} onChange={(e) => setH({ ...h, dueDate: e.target.value })} />
          </Field>
          <Field label="Service period from">
            <Input type="date" value={h.periodStart} onChange={(e) => setH({ ...h, periodStart: e.target.value })} />
          </Field>
          <Field label="Service period to">
            <Input type="date" min={h.periodStart || undefined} value={h.periodEnd} onChange={(e) => setH({ ...h, periodEnd: e.target.value })} />
          </Field>
        </div>
      </Panel>

      <Panel
        title="Lines per building"
        actions={
          <Button size="sm" variant="outline" onClick={() => setLines((l) => [...l, blankLine(lines[0]?.expenseCategoryId)])}>
            <Plus className="h-4 w-4 mr-1" /> Add line
          </Button>
        }
      >
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead className="min-w-40">Building</TableHead>
              <TableHead className="min-w-36">Category</TableHead>
              <TableHead className="min-w-48">Description</TableHead>
              <TableHead className="min-w-44">Unit split</TableHead>
              <TableHead className="w-28">Amount</TableHead>
              <TableHead className="w-20">VAT %</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead>Recharge</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((l, i) => (
              <TableRow key={l.key}>
                <TableCell>
                  <NativeSelect value={l.buildingId} onChange={(v) => setLine(l.key, { buildingId: v })} options={lookups.buildings.map((b) => ({ value: b.id, label: b.name }))} placeholder="Building" />
                </TableCell>
                <TableCell>
                  <NativeSelect value={l.expenseCategoryId} onChange={(v) => setLine(l.key, { expenseCategoryId: v })} options={(categories ?? []).map((c) => ({ value: c.id, label: c.name }))} placeholder="Category" />
                </TableCell>
                <TableCell>
                  <Input value={l.description} onChange={(e) => setLine(l.key, { description: e.target.value })} />
                </TableCell>
                <TableCell>
                  <NativeSelect value={l.method} onChange={(v) => setLine(l.key, { method: v as UnitAllocationMethod })} options={Object.entries(ALLOCATION_METHOD_LABEL).map(([value, label]) => ({ value, label }))} />
                </TableCell>
                <TableCell>
                  <Input type="number" min={0} step="0.01" className="text-right" value={l.amount} onChange={(e) => setLine(l.key, { amount: e.target.value })} />
                </TableCell>
                <TableCell>
                  <Input type="number" min={0} max={100} className="text-right" value={l.taxPercent} onChange={(e) => setLine(l.key, { taxPercent: e.target.value })} />
                </TableCell>
                <TableCell className="text-right tabular-nums">{amt(calc[i].total)}</TableCell>
                <TableCell>
                  <Switch checked={l.isRecoverable} onCheckedChange={(c) => setLine(l.key, { isRecoverable: c })} />
                </TableCell>
                <TableCell>
                  <Button size="icon" variant="ghost" disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} aria-label="Delete" title="Delete">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={6} className="text-right">
                Subtotal {money(subtotal)} · VAT {money(tax)}
              </TableCell>
              <TableCell className="text-right font-semibold tabular-nums">{amt(subtotal + tax)}</TableCell>
              <TableCell colSpan={2} />
            </TableRow>
          </TableFooter>
        </Table>
        <p className="mt-3 text-xs text-muted-foreground">Recharge marks the cost as recoverable, so it can be billed back to tenants or landlords through a cost recovery charge.</p>
      </Panel>

      <Panel title="Notes">
        <Textarea rows={3} value={h.notes} onChange={(e) => setH({ ...h, notes: e.target.value })} />
      </Panel>

      <div className="flex justify-end gap-2">
        <Button variant="outline" disabled={saving} onClick={() => save(false)}>
          Save draft
        </Button>
        {can('EXPENSE_BILL', 'APPROVE') && (
          <Button className="bg-emerald-600 hover:bg-emerald-700" disabled={saving} onClick={() => save(true)}>
            Save & approve
          </Button>
        )}
      </div>
    </div>
  );
}

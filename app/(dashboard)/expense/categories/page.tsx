'use client';

import { useEffect, useState } from 'react';
import { Lock, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { expenseApi, lookups } from '@/lib/finance/api';
import type { ExpenseCategory } from '@/lib/finance/types';
import { ActionDialog, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Panel, TableSkeleton, newId, useQuery, usePaged } from '@/components/finance/ui';

export default function ExpenseCategoriesPage() {
  const { data, setData, loading } = useQuery(() => expenseApi.listCategories());
  const [editing, setEditing] = useState<ExpenseCategory | null | undefined>(undefined);
  const { pageRows, pager } = usePaged(data ?? []);

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Expense categories"
        subtitle="One list for both sides: what you spend on and what you collect for (e.g. Security spent vs Security collected)"
        actions={
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setEditing(null)}>
            <Plus className="h-4 w-4 mr-1" /> New category
          </Button>
        }
      />
      <Panel>
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Usually paid by</TableHead>
              <TableHead>Expense account</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton cols={7} />
            ) : !data?.length ? (
              <EmptyRow cols={7} />
            ) : (
              pageRows.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-mono text-xs">
                    <span className="inline-flex items-center gap-1">
                      {c.isSystem && <Lock className="h-3 w-3 text-muted-foreground" />}
                      {c.code}
                    </span>
                  </TableCell>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell className="text-muted-foreground">{c.description}</TableCell>
                  <TableCell>
                    <FinBadge status={c.defaultPayerType} />
                  </TableCell>
                  <TableCell>{c.accountCode ? lookups.accountName(c.accountCode) : '—'}</TableCell>
                  <TableCell>
                    <FinBadge status={c.status} />
                  </TableCell>
                  <TableCell>
                    <Button size="icon" variant="ghost" onClick={() => setEditing(c)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {pager}
      </Panel>
      <CategoryDialog
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        initial={editing ?? null}
        onSaved={(c) => setData((d) => (d?.some((x) => x.id === c.id) ? d.map((x) => (x.id === c.id ? c : x)) : [...(d ?? []), c]))}
      />
    </div>
  );
}

function CategoryDialog({ open, onOpenChange, initial, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; initial: ExpenseCategory | null; onSaved: (c: ExpenseCategory) => void }) {
  const [f, setF] = useState({ code: '', name: '', description: '', defaultPayerType: 'DOMAIN', active: true });
  useEffect(() => {
    if (open) setF(initial ? { code: initial.code, name: initial.name, description: initial.description ?? '', defaultPayerType: initial.defaultPayerType, active: initial.status === 'ACTIVE' } : { code: '', name: '', description: '', defaultPayerType: 'DOMAIN', active: true });
  }, [open, initial]);
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initial ? `Edit ${initial.name}` : 'New category'}
      description={initial ? undefined : `An expense account EXP_<CODE> is created automatically in the chart of accounts.`}
      confirmLabel="Save"
      onConfirm={() => {
        if (!f.code || !f.name) {
          toast.error('Code and name are required');
          return false;
        }
        const code = f.code.toUpperCase().replace(/[^A-Z0-9_]/g, '_');
        onSaved({
          id: initial?.id ?? newId('cat'),
          code,
          name: f.name,
          description: f.description,
          defaultPayerType: f.defaultPayerType as ExpenseCategory['defaultPayerType'],
          isSystem: initial?.isSystem ?? false,
          status: f.active ? 'ACTIVE' : 'INACTIVE',
          accountCode: initial?.accountCode ?? `EXP_${code}`,
        });
        toast.success('Category saved');
      }}
    >
      <Field label="Code" hint={initial?.isSystem ? 'System category codes cannot change' : 'e.g. PEST_CONTROL'}>
        <Input value={f.code} disabled={initial?.isSystem} onChange={(e) => setF({ ...f, code: e.target.value })} />
      </Field>
      <Field label="Name">
        <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </Field>
      <Field label="Description">
        <Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </Field>
      <Field label="Usually paid by" hint="Default when the category is used as a building charge">
        <NativeSelect value={f.defaultPayerType} onChange={(v) => setF({ ...f, defaultPayerType: v })} options={['TENANT', 'LANDLORD', 'DOMAIN']} />
      </Field>
      <Label className="flex items-center gap-2">
        <Switch checked={f.active} onCheckedChange={(c) => setF({ ...f, active: c })} /> Active
      </Label>
    </ActionDialog>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Lock, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { expenseApi } from '@/lib/finance/api';
import { usePermissions } from '@/components/finance/permissions';
import type { ExpenseCategory } from '@/lib/finance/types';
import { ActionDialog, attempt, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Panel, TableSkeleton, useQuery, usePaged } from '@/components/finance/ui';

export default function ExpenseCategoriesPage() {
  const { data, setData, loading } = useQuery(() => expenseApi.listCategories());
  const [editing, setEditing] = useState<ExpenseCategory | null | undefined>(undefined);
  const { pageRows, pager } = usePaged(data ?? []);
  const hasDescriptions = (data ?? []).some((c) => !!c.description);
  const { can, domainWide } = usePermissions();
  const canCreate = can('EXPENSE_CATEGORY', 'CREATE') && domainWide;
  const canEdit = can('EXPENSE_CATEGORY', 'UPDATE') && domainWide;

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Expense categories"
        subtitle="One list for both sides: what you spend on and what you collect for (e.g. Security spent vs Security collected)"
        actions={
          canCreate && (
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setEditing(null)}>
              <Plus className="h-4 w-4 mr-1" /> New category
            </Button>
          )
        }
      />
      <Panel>
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Name</TableHead>
              {hasDescriptions && <TableHead>Description</TableHead>}
              <TableHead>Usually paid by</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton cols={6} />
            ) : !data?.length ? (
              <EmptyRow cols={6} />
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
                  {hasDescriptions && <TableCell className="text-muted-foreground">{c.description?.replace(/<[^>]*>/g, '').trim() || '—'}</TableCell>}
                  <TableCell>
                    <FinBadge status={c.defaultPayerType} />
                  </TableCell>
                  <TableCell>
                    <FinBadge status={c.status} />
                  </TableCell>
                  <TableCell>
                    {canEdit && (
                      <Button size="icon" variant="ghost" onClick={() => setEditing(c)} aria-label="Edit" title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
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
  const [tried, setTried] = useState(false);
  useEffect(() => {
    if (open) setTried(false);
  }, [open]);
  useEffect(() => {
    if (open) setF(initial ? { code: initial.code, name: initial.name, description: initial.description ?? '', defaultPayerType: initial.defaultPayerType, active: initial.status === 'ACTIVE' } : { code: '', name: '', description: '', defaultPayerType: 'DOMAIN', active: true });
  }, [open, initial]);
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initial ? `Edit ${initial.name}` : 'New category'}
      confirmLabel="Save"
      onConfirm={async () => {
        setTried(true);
        if (!f.code.trim() || !f.name.trim()) {
          toast.error('Code and name are required');
          return false;
        }
        const code = f.code.toUpperCase().replace(/[^A-Z0-9_]/g, '_');
        const saved = await attempt(
          () =>
            expenseApi.saveCategory({
              id: initial?.id,
              ...(initial?.isSystem ? {} : { code }),
              name: { en: f.name },
              description: f.description.replace(/<[^>]*>/g, '').trim() || null,
              defaultPayerType: f.defaultPayerType,
              ...(initial ? { status: f.active ? 'ACTIVE' : 'INACTIVE' } : {}),
            }),
          'Category saved'
        );
        if (!saved) return false;
        onSaved(saved);
      }}
    >
      <Field label="Code" required error={tried && !f.code.trim() ? 'Code is required' : undefined} hint={initial?.isSystem ? 'System category codes cannot change' : 'e.g. PEST_CONTROL'}>
        <Input value={f.code} disabled={initial?.isSystem} onChange={(e) => setF({ ...f, code: e.target.value })} />
      </Field>
      <Field label="Name" required error={tried && !f.name.trim() ? 'Name is required' : undefined}>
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

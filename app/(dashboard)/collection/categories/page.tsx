'use client';

import { useEffect, useMemo, useState } from 'react';
import { Lock, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, collectionApi, expenseApi, lookups } from '@/lib/finance/api';
import type { CollectionCategory, CollectionCategoryGroup } from '@/lib/finance/types';
import { ActionDialog, GROUP_LABEL, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Panel, TableSkeleton, amt, newId, useQuery, usePaged } from '@/components/finance/ui';

export default function CollectionCategoriesPage() {
  const { data, setData, loading } = useQuery(() => collectionApi.listCategories());
  const { data: usage } = useQuery(() => collectionApi.categoryUsage());
  const { data: charges } = useQuery(() => collectionApi.listCharges());
  const [group, setGroup] = useState('');
  const [editing, setEditing] = useState<CollectionCategory | null | undefined>(undefined);

  const rows = useMemo(() => (data ?? []).filter((c) => !group || c.group === group), [data, group]);
  const { pageRows, pager } = usePaged(rows);
  const chargeCount = (id: string) => (charges ?? []).filter((c) => c.collectionCategoryId === id && c.status === 'ACTIVE').length;
  const use = (id: string) => usage?.find((u) => u.categoryId === id);

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Collection categories"
        subtitle="What you collect for: rent, maintenance, utilities, parking, fees. Each category posts to its own income account."
        actions={
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setEditing(null)}>
            <Plus className="h-4 w-4 mr-1" /> New category
          </Button>
        }
      />
      <Panel
        actions={
          <NativeSelect value={group} onChange={setGroup} options={Object.entries(GROUP_LABEL).map(([value, label]) => ({ value, label }))} placeholder="All groups" className="w-44" />
        }
      >
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Category</TableHead>
              <TableHead>Group</TableHead>
              <TableHead>Paid by</TableHead>
              <TableHead>Income account</TableHead>
              <TableHead>Recovers</TableHead>
              <TableHead className="text-right">Charges</TableHead>
              <TableHead className="text-right">Billed (Oct–Dec)</TableHead>
              <TableHead className="text-right">Collected</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton cols={10} />
            ) : !rows.length ? (
              <EmptyRow cols={10} />
            ) : (
              pageRows.map((c) => {
                const u = use(c.id);
                return (
                  <TableRow key={c.id}>
                    <TableCell className="max-w-64">
                      <div className="flex items-center gap-1.5 font-medium">
                        {c.name}
                        <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-muted-foreground">
                          {c.isSystem && <Lock className="h-2.5 w-2.5" />}
                          {c.code}
                        </span>
                      </div>
                      <div className="truncate text-xs text-muted-foreground" title={c.description}>{c.description}</div>
                    </TableCell>
                    <TableCell>{GROUP_LABEL[c.group]}</TableCell>
                    <TableCell>
                      <FinBadge status={c.defaultPayerType} />
                    </TableCell>
                    <TableCell>{lookups.accountName(c.incomeAccountCode)}</TableCell>
                    <TableCell>{c.linkedExpenseCategoryId ? lookups.categoryName(c.linkedExpenseCategoryId) : '—'}</TableCell>
                    <TableCell className="text-right">{c.billedElsewhere ? <span className="text-xs text-muted-foreground">Rent module</span> : chargeCount(c.id)}</TableCell>
                    <TableCell className="text-right tabular-nums">{c.billedElsewhere ? '—' : u ? amt(u.billed) : ''}</TableCell>
                    <TableCell className="text-right tabular-nums">{c.billedElsewhere ? '—' : u ? amt(u.collected) : ''}</TableCell>
                    <TableCell>
                      <FinBadge status={c.status} />
                    </TableCell>
                    <TableCell>
                      <Button size="icon" variant="ghost" onClick={() => setEditing(c)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
        {pager}
        <p className="mt-2 text-xs text-muted-foreground">Rent is billed from rent agreements, so it has no building charges here. It is listed so reports can group all income by category.</p>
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

function CategoryDialog({ open, onOpenChange, initial, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; initial: CollectionCategory | null; onSaved: (c: CollectionCategory) => void }) {
  const { data: accounts } = useQuery(() => accountingApi.listAccounts());
  const { data: expCats } = useQuery(() => expenseApi.listCategories());
  const blank = { code: '', name: '', description: '', group: 'SERVICE_CHARGE', defaultPayerType: 'TENANT', incomeAccountCode: 'SERVICE_CHARGE_INCOME', linkedExpenseCategoryId: '', active: true };
  const [f, setF] = useState(blank);
  useEffect(() => {
    if (open)
      setF(
        initial
          ? { code: initial.code, name: initial.name, description: initial.description ?? '', group: initial.group, defaultPayerType: initial.defaultPayerType, incomeAccountCode: initial.incomeAccountCode, linkedExpenseCategoryId: initial.linkedExpenseCategoryId ?? '', active: initial.status === 'ACTIVE' }
          : blank
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial]);
  const incomeAccounts = (accounts ?? []).filter((a) => a.type === 'REVENUE' && a.isPostingAllowed);

  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initial ? `Edit ${initial.name}` : 'New collection category'}
      description="Used on building charges and collection invoice lines."
      confirmLabel="Save"
      onConfirm={() => {
        if (!f.code || !f.name) {
          toast.error('Code and name are required');
          return false;
        }
        const code = f.code.toUpperCase().replace(/[^A-Z0-9_]/g, '_');
        onSaved({
          id: initial?.id ?? newId('ccat'),
          code,
          name: f.name,
          description: f.description,
          group: f.group as CollectionCategoryGroup,
          defaultPayerType: f.defaultPayerType as CollectionCategory['defaultPayerType'],
          incomeAccountCode: f.incomeAccountCode,
          linkedExpenseCategoryId: f.linkedExpenseCategoryId || null,
          billedElsewhere: initial?.billedElsewhere,
          isSystem: initial?.isSystem ?? false,
          status: f.active ? 'ACTIVE' : 'INACTIVE',
        });
        toast.success('Category saved');
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Code" hint={initial?.isSystem ? 'System category codes cannot change' : 'e.g. CHILLER'}>
          <Input value={f.code} disabled={initial?.isSystem} onChange={(e) => setF({ ...f, code: e.target.value })} />
        </Field>
        <Field label="Name">
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
      </div>
      <Field label="Description">
        <Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Group">
          <NativeSelect value={f.group} onChange={(v) => setF({ ...f, group: v })} options={Object.entries(GROUP_LABEL).map(([value, label]) => ({ value, label }))} />
        </Field>
        <Field label="Usually paid by" hint="Default for new building charges">
          <NativeSelect value={f.defaultPayerType} onChange={(v) => setF({ ...f, defaultPayerType: v })} options={['TENANT', 'LANDLORD']} />
        </Field>
      </div>
      <Field label="Income account" hint="Invoice lines in this category post here">
        <NativeSelect value={f.incomeAccountCode} onChange={(v) => setF({ ...f, incomeAccountCode: v })} options={incomeAccounts.map((a) => ({ value: a.code, label: a.name }))} />
      </Field>
      <Field label="Recovers expense category" hint="Optional. Matches this income against that cost in the building P&L.">
        <NativeSelect value={f.linkedExpenseCategoryId} onChange={(v) => setF({ ...f, linkedExpenseCategoryId: v })} options={(expCats ?? []).map((c) => ({ value: c.id, label: c.name }))} placeholder="None" />
      </Field>
      <Label className="flex items-center gap-2">
        <Switch checked={f.active} onCheckedChange={(c) => setF({ ...f, active: c })} /> Active
      </Label>
    </ActionDialog>
  );
}

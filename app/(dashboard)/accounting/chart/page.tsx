'use client';

import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, FolderTree, Library, Lock, MoveRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups } from '@/lib/finance/api';
import type { Account, AccountType, CostCenter, PostingMapping } from '@/lib/finance/types';
import { ActionDialog, BuildingSelect, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Panel, TableSkeleton, attempt, humanize, useQuery, usePaged } from '@/components/finance/ui';
import { usePermissions } from '@/components/finance/permissions';
import { TopbarActions } from '@/components/DashBoardLayout/PageTitle';
import { FilterBar, StatusPills, UnderlineTab, UnderlineTabsList } from '@/components/rent-inventory/rent-ui';
import { StatStrip } from '@/components/finance/ui';

const TYPES: AccountType[] = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'];
type Category = Awaited<ReturnType<typeof accountingApi.listAccountCategories>>[number];

export default function ChartOfAccountsPage() {
  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader title="Chart of accounts" subtitle="Accounts grouped by category, posting roles and building cost centers" />
      <Tabs defaultValue="accounts">
        <UnderlineTabsList>
          <UnderlineTab value="accounts">Accounts</UnderlineTab>
          <UnderlineTab value="categories">Categories</UnderlineTab>
          <UnderlineTab value="mappings">Posting mappings</UnderlineTab>
          <UnderlineTab value="cost-centers">Cost centers</UnderlineTab>
        </UnderlineTabsList>
        <TabsContent value="accounts" className="pt-3">
          <Accounts />
        </TabsContent>
        <TabsContent value="categories" className="pt-3">
          <Categories />
        </TabsContent>
        <TabsContent value="mappings" className="pt-3">
          <Mappings />
        </TabsContent>
        <TabsContent value="cost-centers" className="pt-3">
          <CostCenters />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Accounts() {
  const { data, setData, loading, reload } = useQuery(() => accountingApi.listAccounts());
  const { data: cats } = useQuery(() => accountingApi.listAccountCategories());
  const { can, domainWide } = usePermissions();
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Account | null>(null);
  const [standardOpen, setStandardOpen] = useState(false);
  const [moving, setMoving] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState<Account | null>(null);
  const [q, setQ] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const accounts = useMemo(() => {
    const all = data ?? [];
    const term = q.trim().toLowerCase();
    return term ? all.filter((a) => a.name.toLowerCase().includes(term) || a.code.toLowerCase().includes(term)) : all;
  }, [data, q]);
  const canDelete = can('CHART_OF_ACCOUNTS', 'DELETE') && domainWide;
  const canCreate = can('CHART_OF_ACCOUNTS', 'CREATE') && domainWide;
  const canEdit = can('CHART_OF_ACCOUNTS', 'UPDATE') && domainWide;

  // type -> categories (in code order) -> accounts
  const groups = useMemo(
    () =>
      TYPES.filter((t) => !typeFilter || t === typeFilter).map((t) => {
        const typeCats = (cats ?? []).filter((c) => c.type === t).sort((a, b) => a.code.localeCompare(b.code));
        const byCat = typeCats.map((c) => ({ cat: c, accounts: accounts.filter((a) => a.categoryId === c.id).sort((a, b) => a.code.localeCompare(b.code)) })).filter((g) => g.accounts.length);
        const orphans = accounts.filter((a) => a.type === t && !typeCats.some((c) => c.id === a.categoryId));
        return { type: t, byCat, orphans, count: byCat.reduce((s, g) => s + g.accounts.length, 0) + orphans.length };
      }),
    [accounts, cats, typeFilter]
  );

  const row = (a: Account) => (
    <TableRow key={a.id} className={a.isActive ? '' : 'opacity-60'}>
      <TableCell style={{ paddingLeft: `${2.5 + Math.max(0, (a.level ?? 1) - 1) * 1}rem` }}>
        {a.name}
        {a.description && <div className="text-xs text-muted-foreground">{a.description}</div>}
      </TableCell>
      <TableCell className="font-mono text-xs">
        <span className="inline-flex items-center gap-1">
          {a.isSystem && <Lock className="h-3 w-3 text-muted-foreground" />}
          {a.code}
        </span>
      </TableCell>
      <TableCell className="text-xs">{[!a.isPostingAllowed && 'Group', a.isCashOrBank && 'Cash / bank', !a.isActive && 'Inactive'].filter(Boolean).join(' · ') || '—'}</TableCell>
      <TableCell className="w-28">
        <div className="flex justify-end">
          {canEdit && (
            <Button size="icon" variant="ghost" title="Edit" onClick={() => setEditing(a)} aria-label="Edit">
              <Pencil className="h-4 w-4" />
            </Button>
          )}
          {canEdit && !a.isSystem && (
            <Button size="icon" variant="ghost" title="Move" onClick={() => setMoving(a)}>
              <MoveRight className="h-4 w-4" />
            </Button>
          )}
          {canDelete && !a.isSystem && (
            <Button size="icon" variant="ghost" className="text-red-600" title="Delete" onClick={() => setDeleting(a)} aria-label="Delete">
              <Trash2 className="h-4 w-4" />
            </Button>
          )}
        </div>
      </TableCell>
    </TableRow>
  );

  const countOf = (t: AccountType) => (data ?? []).filter((x) => x.type === t).length;

  return (
    <div className="space-y-3">
      {canCreate && (
        <TopbarActions>
          <Button variant="outline" onClick={() => setStandardOpen(true)} title="Adds any standard accounts missing from your chart">
            <Library className="h-4 w-4 mr-1" /> Add standard accounts
          </Button>
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setAdding(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add account
          </Button>
        </TopbarActions>
      )}
      <StatStrip
        loading={loading}
        items={[
          { label: 'Accounts', value: (data ?? []).length, hint: `${(data ?? []).filter((x) => !x.isActive).length} inactive` },
          { label: 'Assets', value: countOf('ASSET') },
          { label: 'Liabilities & equity', value: countOf('LIABILITY') + countOf('EQUITY') },
          { label: 'Revenue & expenses', value: countOf('REVENUE') + countOf('EXPENSE') },
        ]}
      />
      <FilterBar active={!!(q || typeFilter)} onClear={() => { setQ(''); setTypeFilter(''); }}>
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or code" aria-label="Search accounts" className="h-9 w-full sm:w-64" />
        <StatusPills value={typeFilter} onChange={setTypeFilter} options={TYPES} allLabel="All types" />
      </FilterBar>
      <div className="overflow-x-auto rounded-lg border bg-white">
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Account</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Flags</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={4} />
          ) : !accounts.length ? (
            <EmptyRow cols={4} text={q.trim() ? 'No accounts match your search.' : 'No accounts yet. Turn on accounting in Settings to seed the standard chart.'} />
          ) : (
            groups.flatMap((g) => {
              if (!g.count) return [];
              const isOpen = !closed[g.type];
              return [
                <TableRow key={g.type} className="bg-gray-50 cursor-pointer" onClick={() => setClosed((c) => ({ ...c, [g.type]: isOpen }))}>
                  <TableCell className="font-semibold" colSpan={4}>
                    <span className="inline-flex items-center gap-1">
                      {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      {humanize(g.type)} <span className="font-normal text-muted-foreground">· {g.count} account(s)</span>
                    </span>
                  </TableCell>
                </TableRow>,
                ...(isOpen
                  ? [
                      ...g.byCat.flatMap(({ cat, accounts: list }) => [
                        <TableRow key={`c-${cat.id}`}>
                          <TableCell colSpan={4} className="pl-6 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                            {cat.name} <span className="font-mono normal-case">({cat.code})</span>
                          </TableCell>
                        </TableRow>,
                        ...list.map(row),
                      ]),
                      ...g.orphans.map(row),
                    ]
                  : []),
              ];
            })
          )}
        </TableBody>
      </Table>
      </div>
      <AddAccountDialog open={adding} onOpenChange={setAdding} categories={cats ?? []} onSaved={(a) => setData((d) => [...(d ?? []), a])} />
      <EditAccountDialog account={editing} onOpenChange={(o) => !o && setEditing(null)} onSaved={(a) => setData((d) => (d ?? []).map((x) => (x.id === a.id ? a : x)))} />
      <MoveAccountDialog account={moving} accounts={accounts} categories={cats ?? []} onOpenChange={(o) => !o && setMoving(null)} onSaved={reload} />
      <ActionDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.code ?? ''}`}
        description="Only accounts with no sub-accounts and no history can be deleted. To keep the history, edit the account and untick Active instead."
        destructive
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting) return;
          const ok = await attempt(() => accountingApi.deleteAccount(deleting.id), 'Account deleted');
          if (ok === false) return false;
          setData((d) => (d ?? []).filter((x) => x.id !== deleting.id));
        }}
      />
      <ActionDialog
        open={standardOpen}
        onOpenChange={setStandardOpen}
        title="Add standard accounts"
        description="Adds the standard real estate accounts and categories that are missing from your chart. Existing accounts are not changed."
        confirmLabel="Add"
        onConfirm={async () => {
          const r = await attempt(() => accountingApi.addStandardAccounts(), 'Standard accounts added');
          if (r === false) return false;
          reload();
        }}
      />
    </div>
  );
}

function AddAccountDialog({ open, onOpenChange, categories, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; categories: Category[]; onSaved: (a: Account) => void }) {
  const [f, setF] = useState({ categoryId: '', code: '', name: '', description: '', cash: false });
  const cat = categories.find((c) => c.id === f.categoryId);
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add account"
      description="Codes cannot change once created. System accounts cannot be deleted."
      confirmLabel="Add"
      onConfirm={async () => {
        if (!f.categoryId || !f.code || !f.name) {
          toast.error('Category, code and name are required');
          return false;
        }
        if (!/^[A-Za-z0-9_]{2,32}$/.test(f.code)) {
          toast.error('Code: 2–32 letters, digits or _');
          return false;
        }
        const a = await attempt(
          () => accountingApi.createAccount({ code: f.code.toUpperCase(), name: { en: f.name }, accountCategoryId: f.categoryId, isCashOrBank: cat?.type === 'ASSET' && f.cash, description: f.description || undefined }),
          'Account added'
        );
        if (!a) return false;
        onSaved(a);
        setF({ categoryId: '', code: '', name: '', description: '', cash: false });
      }}
    >
      <Field label="Category">
        <NativeSelect
          value={f.categoryId}
          onChange={(v) => setF({ ...f, categoryId: v })}
          options={[...categories].sort((a, b) => TYPES.indexOf(a.type as AccountType) - TYPES.indexOf(b.type as AccountType) || a.code.localeCompare(b.code)).map((c) => ({ value: c.id, label: `${humanize(c.type)} · ${c.name}` }))}
          placeholder="Select"
        />
      </Field>
      <Field label="Code" hint="2–32 letters, digits or _">
        <Input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} placeholder="e.g. BANK_MASHREQ" />
      </Field>
      <Field label="Name">
        <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </Field>
      <Field label="Description (optional)">
        <Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </Field>
      {cat?.type === 'ASSET' && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.cash} onChange={(e) => setF({ ...f, cash: e.target.checked })} /> Cash or bank account (can receive and make payments)
        </label>
      )}
    </ActionDialog>
  );
}

function EditAccountDialog({ account, onOpenChange, onSaved }: { account: Account | null; onOpenChange: (o: boolean) => void; onSaved: (a: Account) => void }) {
  const [edits, setEdits] = useState<{ id?: string; name?: string; description?: string; active?: boolean }>({});
  const cur = edits.id === account?.id ? edits : {};
  const name = cur.name ?? account?.name ?? '';
  const description = cur.description ?? account?.description ?? '';
  const active = cur.active ?? account?.isActive ?? true;
  const set = (p: typeof edits) => setEdits({ ...cur, ...p, id: account?.id });
  return (
    <ActionDialog
      open={!!account}
      onOpenChange={onOpenChange}
      title={`Edit ${account?.code ?? ''}`}
      description="The code and category stay as they are."
      confirmLabel="Save"
      onConfirm={async () => {
        if (!account) return;
        if (!name.trim()) return (toast.error('Name is required'), false);
        const a = await attempt(() => accountingApi.updateAccount(account.id, { name: { en: name.trim() }, description: description || null, isActive: active }), 'Account updated');
        if (!a) return false;
        onSaved(a);
        setEdits({});
      }}
    >
      <Field label="Name">
        <Input value={name} onChange={(e) => set({ name: e.target.value })} />
      </Field>
      <Field label="Description">
        <Input value={description} onChange={(e) => set({ description: e.target.value })} />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={active} onChange={(e) => set({ active: e.target.checked })} /> Active (inactive accounts cannot be posted to)
      </label>
    </ActionDialog>
  );
}

function Mappings() {
  const { data, loading, reload } = useQuery(() => accountingApi.listMappings());
  const { data: accounts } = useQuery(() => accountingApi.listAccounts());
  const { can, domainWide } = usePermissions();
  const [editing, setEditing] = useState<PostingMapping | null>(null);
  const [acc, setAcc] = useState('');
  const [buildingId, setBuildingId] = useState('');
  const { pageRows, pager } = usePaged(data ?? []);
  const canEdit = can('POSTING_MAPPING', 'UPDATE') && domainWide;
  const options = (accounts ?? []).filter((a) => a.isPostingAllowed && a.isActive && (!editing?.categoryType || a.type === editing.categoryType) && (!editing?.requiresCashOrBank || a.isCashOrBank));
  return (
    <Panel>
      <p className="mb-3 text-sm text-muted-foreground">
        Each posting role points at an account. Bills, invoices and payments post through these roles, so remapping a role changes where new entries land. A building can have its own account for a role.
      </p>
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Role</TableHead>
            <TableHead>Account</TableHead>
            <TableHead>Building overrides</TableHead>
            <TableHead>Origin</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={5} />
          ) : !data?.length ? (
            <EmptyRow cols={5} text="No posting roles. Turn on accounting first." />
          ) : (
            pageRows.map((m) => (
              <TableRow key={m.roleKey}>
                <TableCell>
                  <span className="font-medium">{m.name || humanize(m.roleKey)}</span>
                  <div className="font-mono text-xs text-muted-foreground">{m.roleKey}</div>
                </TableCell>
                <TableCell>
                  {m.subjectType ? (
                    <span className="text-muted-foreground">One account per {humanize(m.subjectType).toLowerCase()}, created automatically</span>
                  ) : m.accountCode ? (
                    `${lookups.accountName(m.accountCode)} (${m.accountCode})`
                  ) : (
                    <span className="text-amber-700">Not mapped</span>
                  )}
                </TableCell>
                <TableCell>{m.overrideCount ? `${m.overrideCount} building(s)` : '—'}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{!m.accountCode ? '—' : m.autoCreated ? 'Created automatically' : 'Set'}</TableCell>
                <TableCell>
                  {canEdit && !m.subjectType && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setEditing(m);
                        setAcc(m.accountCode);
                        setBuildingId('');
                      }} aria-label="Edit" title="Edit">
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
      <ActionDialog
        open={!!editing}
        onOpenChange={(o) => !o && setEditing(null)}
        title={`Map ${editing?.name || editing?.roleKey || ''}`}
        description="New entries for this role post to the selected account. Existing entries are not moved."
        confirmLabel="Save"
        onConfirm={async () => {
          if (!editing) return;
          if (!acc) return (toast.error('Choose an account'), false);
          const ok = await attempt(() => accountingApi.setMapping(editing.roleKey, acc, buildingId || null), 'Mapping saved');
          if (ok === false) return false;
          reload();
        }}
      >
        {editing?.buildingOverride && (
          <Field label="Applies to">
            <BuildingSelect value={buildingId} onChange={setBuildingId} placeholder="All buildings" className="sm:w-full" />
          </Field>
        )}
        <Field label="Account" hint={editing?.requiresCashOrBank ? 'Only cash or bank accounts can take this role' : undefined}>
          <NativeSelect value={acc} onChange={setAcc} options={options.map((a) => ({ value: a.code, label: a.name }))} placeholder="Select account" />
        </Field>
      </ActionDialog>
    </Panel>
  );
}

function CostCenters() {
  const { data, loading, reload } = useQuery(() => accountingApi.listCostCenters());
  const { can, domainWide } = usePermissions();
  const [editing, setEditing] = useState<CostCenter | null | undefined>(undefined);
  const [f, setF] = useState({ code: '', name: '' });
  const [deleting, setDeleting] = useState<CostCenter | null>(null);
  const { pageRows, pager } = usePaged(data ?? []);
  const open = (c: CostCenter | null) => {
    setEditing(c);
    setF({ code: c?.code ?? '', name: c?.name ?? '' });
  };
  return (
    <Panel>
      {can('COST_CENTER', 'CREATE') && domainWide && (
        <TopbarActions>
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => open(null)}>
            <Plus className="h-4 w-4 mr-1" /> Add cost center
          </Button>
        </TopbarActions>
      )}
      <p className="mb-3 text-sm text-muted-foreground">Every building is a cost center, created automatically when the building is added. You can add others, e.g. for head-office costs.</p>
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Building</TableHead>
            <TableHead>Origin</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={5} />
          ) : !data?.length ? (
            <EmptyRow cols={5} />
          ) : (
            pageRows.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-mono text-xs">{c.code}</TableCell>
                <TableCell className="font-medium">{c.name}</TableCell>
                <TableCell>{c.buildingId ? lookups.buildingName(c.buildingId) : '—'}</TableCell>
                <TableCell>
                  <FinBadge status={c.isSystem ? 'SYSTEM' : 'MANUAL'} />
                </TableCell>
                <TableCell>
                  <div className="flex justify-end">
                    {can('COST_CENTER', 'UPDATE') && domainWide && (
                      <Button size="icon" variant="ghost" onClick={() => open(c)} aria-label="Edit" title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {can('COST_CENTER', 'DELETE') && domainWide && !c.isSystem && (
                      <Button size="icon" variant="ghost" className="text-red-600" onClick={() => setDeleting(c)} aria-label="Delete" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {pager}
      <ActionDialog
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        title={editing ? `Edit ${editing.code}` : 'New cost center'}
        confirmLabel="Save"
        onConfirm={async () => {
          if (!f.name.trim() || (!editing && !/^[A-Za-z0-9_]{2,32}$/.test(f.code))) return (toast.error('Enter a name and a code of 2–32 letters, digits or _'), false);
          const ok = await attempt(() => accountingApi.saveCostCenter(editing ? { id: editing.id, name: { en: f.name.trim() } } : { code: f.code.toUpperCase(), name: { en: f.name.trim() } }), 'Cost center saved');
          if (ok === false) return false;
          reload();
        }}
      >
        <Field label="Code" hint={editing ? 'Codes cannot change' : undefined}>
          <Input value={f.code} disabled={!!editing} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} />
        </Field>
        <Field label="Name">
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
      </ActionDialog>
      <ActionDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.code ?? ''}`}
        description="Building cost centers and ones with sub-centers cannot be deleted."
        destructive
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting) return;
          const ok = await attempt(() => accountingApi.deleteCostCenter(deleting.id), 'Cost center deleted');
          if (ok === false) return false;
          reload();
        }}
      />
    </Panel>
  );
}

function MoveAccountDialog({ account, accounts, categories, onOpenChange, onSaved }: { account: Account | null; accounts: Account[]; categories: Category[]; onOpenChange: (o: boolean) => void; onSaved: () => void }) {
  const [sel, setSel] = useState<{ id?: string; parentId: string; categoryId: string }>({ parentId: '', categoryId: '' });
  const cur = sel.id === account?.id ? sel : { id: account?.id, parentId: account?.parentId ?? '', categoryId: account?.categoryId ?? '' };
  // the type cannot change; a parent cannot be the account itself or one of its descendants
  const descendants = useMemo(() => {
    const out = new Set<string>();
    if (!account) return out;
    const walk = (id: string) => accounts.filter((a) => a.parentId === id).forEach((c) => (out.add(c.id), walk(c.id)));
    walk(account.id);
    return out;
  }, [account, accounts]);
  const parents = accounts.filter((a) => account && a.id !== account.id && !descendants.has(a.id) && a.type === account.type);
  const leafCats = categories.filter((c) => account && c.type === account.type && !categories.some((x) => x.parentId === c.id));
  return (
    <ActionDialog
      open={!!account}
      onOpenChange={onOpenChange}
      title={`Move ${account?.code ?? ''}`}
      description="Choose a new parent account or a new category of the same type. Sub-accounts move with it. A parent stops taking postings."
      confirmLabel="Move"
      onConfirm={async () => {
        if (!account) return;
        const to: { parentId?: string | null; accountCategoryId?: string } = {};
        if (cur.parentId !== (account.parentId ?? '')) to.parentId = cur.parentId || null;
        if (cur.categoryId !== account.categoryId) to.accountCategoryId = cur.categoryId;
        if (!Object.keys(to).length) return (toast.error('Nothing changed'), false);
        const ok = await attempt(() => accountingApi.moveAccount(account.id, to), 'Account moved');
        if (ok === false) return false;
        setSel({ parentId: '', categoryId: '' });
        onSaved();
      }}
    >
      <Field label="Parent account">
        <NativeSelect value={cur.parentId} onChange={(v) => setSel({ ...cur, parentId: v })} options={parents.map((a) => ({ value: a.id, label: a.name }))} placeholder="None (top level of the category)" />
      </Field>
      <Field label="Category">
        <NativeSelect value={cur.categoryId} onChange={(v) => setSel({ ...cur, categoryId: v })} options={leafCats.map((c) => ({ value: c.id, label: c.name }))} />
      </Field>
    </ActionDialog>
  );
}

function Categories() {
  const { data, loading, reload } = useQuery(() => accountingApi.listAccountCategories());
  const { can, domainWide } = usePermissions();
  const [editing, setEditing] = useState<Category | null | undefined>(undefined);
  const [f, setF] = useState({ parentId: '', code: '', name: '', sortOrder: '' });
  const [deleting, setDeleting] = useState<Category | null>(null);
  const canCreate = can('CHART_OF_ACCOUNTS', 'CREATE') && domainWide;
  const canEdit = can('CHART_OF_ACCOUNTS', 'UPDATE') && domainWide;
  const canDelete = can('CHART_OF_ACCOUNTS', 'DELETE') && domainWide;
  const cats = useMemo(() => data ?? [], [data]);

  // depth-first order under each root
  const ordered = useMemo(() => {
    const out: (Category & { depth: number })[] = [];
    const walk = (parentId: string | null, depth: number) =>
      cats
        .filter((c) => (c.parentId ?? null) === parentId)
        .sort((a, b) => TYPES.indexOf(a.type as AccountType) - TYPES.indexOf(b.type as AccountType) || a.code.localeCompare(b.code))
        .forEach((c) => {
          out.push({ ...c, depth });
          walk(c.id, depth + 1);
        });
    walk(null, 0);
    // anything whose parent was not returned
    cats.filter((c) => !out.some((o) => o.id === c.id)).forEach((c) => out.push({ ...c, depth: 0 }));
    return out;
  }, [cats]);

  const open = (c: Category | null, parentId = '') => {
    setEditing(c);
    setF({ parentId: c?.parentId ?? parentId, code: c?.code ?? '', name: c?.name ?? '', sortOrder: '' });
  };
  const parent = cats.find((c) => c.id === f.parentId);

  return (
    <Panel>
      {canCreate && (
        <TopbarActions>
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => open(null)}>
            <Plus className="h-4 w-4 mr-1" /> Add category
          </Button>
        </TopbarActions>
      )}
      <p className="mb-3 text-sm text-muted-foreground">Categories group accounts. The five top-level types are fixed; a sub-category takes its parent&apos;s type. Accounts sit only in categories without sub-categories.</p>
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Category</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">Accounts</TableHead>
            <TableHead />
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={5} />
          ) : !ordered.length ? (
            <EmptyRow cols={5} text="No categories. Turn on accounting first." />
          ) : (
            ordered.map((c) => (
              <TableRow key={c.id} className={c.depth === 0 ? 'bg-gray-50 font-semibold' : ''}>
                <TableCell style={{ paddingLeft: `${0.75 + c.depth * 1.25}rem` }}>
                  <span className="inline-flex items-center gap-1">
                    {c.depth === 0 && <FolderTree className="h-4 w-4 text-muted-foreground" />}
                    {c.name}
                  </span>
                </TableCell>
                <TableCell className="font-mono text-xs">
                  <span className="inline-flex items-center gap-1">
                    {c.isSystem && <Lock className="h-3 w-3 text-muted-foreground" />}
                    {c.code}
                  </span>
                </TableCell>
                <TableCell>{humanize(c.type)}</TableCell>
                <TableCell className="text-right tabular-nums">{c.accountsCount || ''}</TableCell>
                <TableCell className="w-32">
                  <div className="flex justify-end">
                    {canCreate && c.depth < 5 && (
                      <Button size="icon" variant="ghost" title="Add sub-category" onClick={() => open(null, c.id)} aria-label="Add sub-category">
                        <Plus className="h-4 w-4" />
                      </Button>
                    )}
                    {canEdit && !c.isSystem && (
                      <Button size="icon" variant="ghost" title="Edit" onClick={() => open(c)} aria-label="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {canDelete && !c.isSystem && !c.accountsCount && !cats.some((x) => x.parentId === c.id) && (
                      <Button size="icon" variant="ghost" className="text-red-600" title="Delete" onClick={() => setDeleting(c)} aria-label="Delete">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      <ActionDialog
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        title={editing ? `Edit ${editing.code}` : 'New category'}
        description={editing ? 'Only the name and order can change.' : 'The code cannot change once created.'}
        confirmLabel="Save"
        onConfirm={async () => {
          if (!f.name.trim()) return (toast.error('Enter a name'), false);
          const sortOrder = f.sortOrder === '' ? undefined : Number(f.sortOrder);
          if (editing) {
            const ok = await attempt(() => accountingApi.updateAccountCategory(editing.id, { name: { en: f.name.trim() }, sortOrder }), 'Category saved');
            if (ok === false) return false;
          } else {
            if (!f.parentId) return (toast.error('Choose the parent'), false);
            if (!/^[A-Za-z0-9_]{2,32}$/.test(f.code)) return (toast.error('Code: 2–32 letters, digits or _'), false);
            const ok = await attempt(() => accountingApi.createAccountCategory({ code: f.code.toUpperCase(), name: { en: f.name.trim() }, parentId: f.parentId, sortOrder }), 'Category added');
            if (ok === false) return false;
          }
          reload();
        }}
      >
        {!editing && (
          <Field label="Parent" hint={parent ? `Type: ${humanize(parent.type)}` : undefined}>
            <NativeSelect value={f.parentId} onChange={(v) => setF({ ...f, parentId: v })} options={ordered.filter((c) => c.depth < 5).map((c) => ({ value: c.id, label: `${'— '.repeat(c.depth)}${c.name}` }))} placeholder="Select" />
          </Field>
        )}
        <Field label="Code" hint={editing ? 'Codes cannot change' : '2–32 letters, digits or _'}>
          <Input value={f.code} disabled={!!editing} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} placeholder="e.g. CASH_BANK" />
        </Field>
        <Field label="Name">
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Order (optional)" hint="Lower numbers come first">
          <Input type="number" value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: e.target.value })} />
        </Field>
      </ActionDialog>
      <ActionDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.code ?? ''}`}
        description="Only empty categories (no sub-categories, no accounts) can be deleted."
        destructive
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting) return;
          const ok = await attempt(() => accountingApi.deleteAccountCategory(deleting.id), 'Category deleted');
          if (ok === false) return false;
          reload();
        }}
      />
    </Panel>
  );
}

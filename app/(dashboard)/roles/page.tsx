'use client';

import { useEffect, useMemo, useState } from 'react';
import { KeyRound, Lock, Pencil, Plus, Save, Search, Trash2, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { rbacApi, type DataScope, type RbacAction, type RbacCatalog, type RoleDetail, type RoleSummary } from '@/lib/finance/api';
import { loc } from '@/lib/finance/http';
import { ActionDialog, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Panel, attempt, humanize, useQuery } from '@/components/finance/ui';
import { usePermissions } from '@/components/finance/permissions';

const SCOPE_LABEL: Record<string, string> = {
  DOMAIN: 'All buildings',
  ASSIGNED_BUILDINGS: 'Assigned buildings only',
  SELF: 'Own records only',
};

/** Modules grouped for the matrix, by code prefix; anything unmatched lands in "Property & operations". */
const GROUPS: { label: string; test: (code: string) => boolean }[] = [
  { label: 'Expense', test: (c) => c.startsWith('EXPENSE_') },
  { label: 'Collection', test: (c) => c.startsWith('COLLECTION_') },
  { label: 'Rent', test: (c) => c.startsWith('RENT_') },
  { label: 'Accounting', test: (c) => ['ACCOUNTING_SETTINGS', 'CHART_OF_ACCOUNTS', 'POSTING_MAPPING', 'COST_CENTER', 'FISCAL_YEAR', 'JOURNAL'].includes(c) },
  { label: 'Access', test: (c) => c === 'ROLE' },
  { label: 'Property & operations', test: () => true },
];

type Matrix = Record<string, RbacAction[]>;

export default function RolesPage() {
  const { can, isOwner } = usePermissions();
  const { data: roles, loading, reload: reloadRoles } = useQuery(() => rbacApi.listRoles());
  const { data: catalog } = useQuery(() => rbacApi.catalog());
  const [selectedId, setSelectedId] = useState('');
  const [editing, setEditing] = useState<RoleSummary | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<RoleSummary | null>(null);

  const staffRoles = useMemo(() => (roles ?? []).filter((r) => r.persona === 'STAFF' || (!r.isSystem && r.persona !== 'TENANT' && r.persona !== 'LANDLORD')).sort((a, b) => (a.level ?? 99) - (b.level ?? 99) || a.name.localeCompare(b.name)), [roles]);
  const current = staffRoles.find((r) => r.id === selectedId) ?? staffRoles[0];

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Roles & permissions"
        subtitle="Staff roles decide what each staff login can see and do. The domain owner always has full access."
        actions={
          can('ROLE', 'CREATE') && (
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setEditing(null)}>
              <Plus className="h-4 w-4 mr-1" /> New role
            </Button>
          )
        }
      />
      <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
        <Panel title="Staff roles" className="self-start">
          {loading && !roles ? (
            <Skeleton className="h-40 w-full" />
          ) : !staffRoles.length ? (
            <p className="text-sm text-muted-foreground">No staff roles yet.</p>
          ) : (
            <div className="-mx-2 flex flex-col">
              {staffRoles.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setSelectedId(r.id)}
                  className={`flex items-start justify-between gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-gray-50 ${current?.id === r.id ? 'bg-emerald-50 hover:bg-emerald-50' : ''}`}
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 font-medium">
                      {r.isSystem && <Lock className="h-3 w-3 text-muted-foreground" />}
                      <span className="truncate">{r.name}</span>
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {SCOPE_LABEL[r.dataScope ?? ''] ?? '—'} · level {r.level ?? '—'}
                    </span>
                  </span>
                  {r.status !== 'ACTIVE' && <FinBadge status={r.status} className="text-[10px] px-1.5 py-0" />}
                </button>
              ))}
            </div>
          )}
        </Panel>

        {current && catalog ? (
          <RoleEditor key={current.id} summary={current} catalog={catalog} isOwner={isOwner} onEdit={() => setEditing(current)} onDelete={() => setDeleting(current)} onChanged={reloadRoles} />
        ) : (
          <Panel>{loading || !catalog ? <Skeleton className="h-64 w-full" /> : <p className="text-sm text-muted-foreground">Create a role to set its permissions.</p>}</Panel>
        )}
      </div>

      <RoleDialog
        open={editing !== undefined}
        initial={editing ?? null}
        onOpenChange={(o) => !o && setEditing(undefined)}
        onSaved={(r) => {
          reloadRoles();
          setSelectedId(r.id);
        }}
      />
      <ActionDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'role'}`}
        description="Only a role nobody holds can be deleted. Move its staff to another role first."
        destructive
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting) return;
          const ok = await attempt(() => rbacApi.deleteRole(deleting.id), 'Role deleted');
          if (ok === false) return false;
          setSelectedId('');
          reloadRoles();
        }}
      />
    </div>
  );
}

function RoleEditor({ summary, catalog, isOwner, onEdit, onDelete, onChanged }: { summary: RoleSummary; catalog: RbacCatalog; isOwner: boolean; onEdit: () => void; onDelete: () => void; onChanged: () => void }) {
  const { can } = usePermissions();
  const { data: role, setData: setRole, loading } = useQuery(() => rbacApi.getRole(summary.id), [summary.id]);
  const [draft, setDraft] = useState<Matrix | null>(null);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const readOnly = summary.isSystem || !can('ROLE', 'UPDATE');

  const saved: Matrix = useMemo(() => Object.fromEntries((role?.explicit ?? []).map((e) => [e.module, e.actions])), [role]);
  const matrix = draft ?? saved;
  const effective = useMemo(() => new Map((role?.effective ?? []).map((m) => [m.code, m])), [role]);
  const changed = useMemo(() => {
    if (!draft) return [];
    const codes = new Set([...Object.keys(draft), ...Object.keys(saved)]);
    return [...codes].filter((c) => [...(draft[c] ?? [])].sort().join() !== [...(saved[c] ?? [])].sort().join());
  }, [draft, saved]);

  const modules = catalog.modules.filter((m) => !search || `${m.code} ${loc(m.name)}`.toLowerCase().includes(search.toLowerCase()));
  const grouped = GROUPS.map((g, i) => ({ label: g.label, mods: modules.filter((m) => GROUPS.findIndex((x) => x.test(m.code)) === i) })).filter((g) => g.mods.length);

  const toggle = (module: string, action: RbacAction, on: boolean) => {
    const cur = new Set(matrix[module] ?? []);
    if (on) cur.add(action);
    else cur.delete(action);
    setDraft({ ...matrix, [module]: [...cur] });
  };
  const toggleRow = (module: string, actions: RbacAction[], on: boolean) => setDraft({ ...matrix, [module]: on ? actions : [] });

  const save = async () => {
    if (!changed.length) return;
    setSaving(true);
    const r = await attempt(() => rbacApi.setPermissions(summary.id, changed.map((module) => ({ module, actions: matrix[module] ?? [] }))), 'Permissions saved');
    setSaving(false);
    if (r) {
      setRole(r as RoleDetail);
      setDraft(null);
    }
  };

  return (
    <Panel
      title={
        <span className="flex flex-wrap items-center gap-2">
          <KeyRound className="h-4 w-4" /> {summary.name}
          <span className="font-mono text-xs font-normal text-muted-foreground">{summary.code}</span>
          {summary.isSystem && <FinBadge status="SYSTEM" />}
        </span>
      }
      actions={
        !summary.isSystem && (
          <div className="flex gap-2">
            {can('ROLE', 'UPDATE') && (
              <Button size="sm" variant="outline" onClick={onEdit}>
                <Pencil className="h-4 w-4 mr-1" /> Edit
              </Button>
            )}
            {can('ROLE', 'DELETE') && (
              <Button size="sm" variant="outline" className="text-red-600" onClick={onDelete}>
                <Trash2 className="h-4 w-4 mr-1" /> Delete
              </Button>
            )}
          </div>
        )
      }
    >
      <div className="mb-4 grid gap-2 text-sm sm:grid-cols-4">
        <Info label="Sees" value={SCOPE_LABEL[summary.dataScope ?? ''] ?? '—'} />
        <Info label="Level" value={`${summary.level ?? '—'} (lower = more authority)`} />
        <Info label="Staff with this role" value={role ? String(role.usersCount) : '…'} />
        <Info label="Status" value={humanize(summary.status)} />
      </div>
      {role?.description && <p className="mb-4 text-sm text-muted-foreground">{role.description}</p>}
      {summary.isSystem && (
        <p className="mb-4 flex items-center gap-2 rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
          <Lock className="h-4 w-4" /> System roles cannot be changed. To give someone narrower access, create a custom role and tick only what they need.
        </p>
      )}

      <Tabs defaultValue="permissions">
        <TabsList>
          <TabsTrigger value="permissions">Permissions</TabsTrigger>
          {isOwner && <TabsTrigger value="staff">Assign staff</TabsTrigger>}
        </TabsList>
        <TabsContent value="permissions" className="space-y-3 pt-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="h-9 pl-9" placeholder="Find a module" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            {!readOnly && (
              <div className="flex items-center gap-2">
                {changed.length > 0 && <span className="text-xs text-amber-700">{changed.length} module(s) changed</span>}
                <Button size="sm" variant="ghost" disabled={!draft} onClick={() => setDraft(null)}>
                  Discard
                </Button>
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" disabled={!changed.length || saving} onClick={save}>
                  <Save className="h-4 w-4 mr-1" /> Save permissions
                </Button>
              </div>
            )}
          </div>
          {loading && !role ? (
            <Skeleton className="h-64 w-full" />
          ) : (
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader className="bg-gray-100">
                  <TableRow>
                    <TableHead className="min-w-56">Module</TableHead>
                    {catalog.actions.map((a) => (
                      <TableHead key={a} className="text-center text-xs">
                        {humanize(a)}
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {grouped.flatMap((g) => [
                    <TableRow key={`g-${g.label}`} className="bg-gray-50">
                      <TableCell colSpan={1 + catalog.actions.length} className="py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        {g.label}
                      </TableCell>
                    </TableRow>,
                    ...g.mods.map((m) => {
                      const mine = new Set(matrix[m.code] ?? []);
                      const eff = effective.get(m.code);
                      const all = m.actions.length > 0 && m.actions.every((a) => mine.has(a));
                      return (
                        <TableRow key={m.code}>
                          <TableCell>
                            <label className="flex items-center gap-2">
                              {!readOnly && <input type="checkbox" checked={all} onChange={(e) => toggleRow(m.code, m.actions, e.target.checked)} title="All actions" />}
                              <span>
                                <span className="font-medium">{loc(m.name) || humanize(m.code)}</span>
                                <span className="block font-mono text-[10px] text-muted-foreground">{m.code}</span>
                              </span>
                            </label>
                          </TableCell>
                          {catalog.actions.map((a) => {
                            if (!m.actions.includes(a)) return <TableCell key={a} className="text-center text-muted-foreground/40">·</TableCell>;
                            const explicit = mine.has(a);
                            // inherited from a dependency (only meaningful for what is saved)
                            const inherited = !explicit && !draft && !!eff?.permissions.includes(a);
                            const why = eff?.permissionReasons?.[a]?.find((x) => x.type !== 'explicit');
                            return (
                              <TableCell key={a} className="text-center">
                                <input
                                  type="checkbox"
                                  className={inherited ? 'opacity-50' : ''}
                                  checked={explicit || inherited}
                                  disabled={readOnly || inherited}
                                  title={inherited ? `Granted through ${why?.fromModule ?? why?.via?.join(' → ') ?? 'a dependency'}` : undefined}
                                  onChange={(e) => toggle(m.code, a, e.target.checked)}
                                />
                              </TableCell>
                            );
                          })}
                        </TableRow>
                      );
                    }),
                  ])}
                </TableBody>
              </Table>
            </div>
          )}
          <p className="text-xs text-muted-foreground">Faded ticks are granted automatically because another ticked module needs them. Writes in Expense, Collection and Accounting also need a role that sees all buildings.</p>
        </TabsContent>
        {isOwner && (
          <TabsContent value="staff" className="pt-3">
            <AssignStaff role={summary} onAssigned={() => (onChanged(), rbacApi.getRole(summary.id).then(setRole).catch(() => {}))} />
          </TabsContent>
        )}
      </Tabs>
    </Panel>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-gray-50 px-3 py-2">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="font-medium">{value}</div>
    </div>
  );
}

function AssignStaff({ role, onAssigned }: { role: RoleSummary; onAssigned: () => void }) {
  const { data: staff, loading, reload } = useQuery(() => rbacApi.listStaff());
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const list = (staff ?? []).filter((s) => s.roleId !== role.id);

  const assign = async () => {
    setBusy(true);
    const ok = await attempt(() => rbacApi.assign(role.id, picked), `${picked.length} staff moved to ${role.name}`);
    setBusy(false);
    if (ok === false) return;
    setPicked([]);
    reload();
    onAssigned();
  };

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        Tick building managers to give them the <b>{role.name}</b> role. Each staff login holds exactly one role, so this replaces their current one. Staff already moved to a custom role are not listed here, because the staff list only returns
        building-manager accounts.
      </p>
      <div className="rounded-md border">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead className="w-8" />
              <TableHead>Name</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Current role</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading && !staff ? (
              <EmptyRow cols={4} text="Loading staff…" />
            ) : !list.length ? (
              <EmptyRow cols={4} text="No building-manager accounts to assign." />
            ) : (
              list.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <input type="checkbox" checked={picked.includes(s.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, s.id] : p.filter((x) => x !== s.id)))} />
                  </TableCell>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell>{s.email || '—'}</TableCell>
                  <TableCell>{s.roleName ? humanize(s.roleName) : 'Building manager'}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex justify-end">
        <Button className="bg-emerald-600 hover:bg-emerald-700" disabled={!picked.length || busy || role.status !== 'ACTIVE'} onClick={assign}>
          <UserPlus className="h-4 w-4 mr-1" /> Give {picked.length || ''} staff this role
        </Button>
      </div>
      {role.status !== 'ACTIVE' && <p className="text-right text-xs text-amber-700">Activate the role before assigning it.</p>}
    </div>
  );
}

function RoleDialog({ open, initial, onOpenChange, onSaved }: { open: boolean; initial: RoleSummary | null; onOpenChange: (o: boolean) => void; onSaved: (r: RoleSummary) => void }) {
  const blank = { name: '', code: '', description: '', dataScope: 'DOMAIN' as Exclude<DataScope, 'SELF'>, level: '60', active: true };
  const [f, setF] = useState(blank);
  useEffect(() => {
    if (!open) return;
    setF(
      initial
        ? { name: initial.name, code: initial.code, description: '', dataScope: (initial.dataScope === 'ASSIGNED_BUILDINGS' ? 'ASSIGNED_BUILDINGS' : 'DOMAIN') as Exclude<DataScope, 'SELF'>, level: String(initial.level ?? 60), active: initial.status === 'ACTIVE' }
        : blank
    );
    if (initial) rbacApi.getRole(initial.id).then((r) => setF((x) => ({ ...x, description: r.description ?? '' }))).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial]);

  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title={initial ? `Edit ${initial.name}` : 'New staff role'}
      description="Set what the role sees here; choose what it can do in the permission matrix after saving."
      confirmLabel="Save"
      onConfirm={async () => {
        const level = Number(f.level);
        if (!f.name.trim()) return (toast.error('Name is required'), false);
        if (f.name.trim().length < 2) return (toast.error('Name needs at least 2 characters'), false);
        if (f.code && !/^[A-Za-z0-9_ -]{2,64}$/.test(f.code)) return (toast.error('Code: 2–64 letters, digits, space, _ or -'), false);
        if (!Number.isInteger(level) || level < 1 || level > 100) return (toast.error('Level must be a whole number from 1 to 100'), false);
        const body = { name: f.name.trim(), code: f.code.trim() || undefined, description: f.description.trim() || null, dataScope: f.dataScope, level, status: f.active ? 'ACTIVE' : 'INACTIVE' };
        const r = await attempt(() => (initial ? rbacApi.updateRole(initial.id, body) : rbacApi.createRole(body)), initial ? 'Role updated' : 'Role created');
        if (!r) return false;
        onSaved(r);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" required>
          <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Accountant" />
        </Field>
        <Field label="Code (optional)" hint="Made from the name if left empty">
          <Input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} placeholder="ACCOUNTANT" />
        </Field>
        <Field label="Sees">
          <NativeSelect
            value={f.dataScope}
            onChange={(v) => setF({ ...f, dataScope: v as Exclude<DataScope, 'SELF'> })}
            options={[
              { value: 'DOMAIN', label: SCOPE_LABEL.DOMAIN },
              { value: 'ASSIGNED_BUILDINGS', label: SCOPE_LABEL.ASSIGNED_BUILDINGS },
            ]}
          />
        </Field>
        <Field label="Level" hint="1–100, lower = more authority. Building manager is 50.">
          <Input type="number" min={1} max={100} value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })} />
        </Field>
      </div>
      <Field label="Description">
        <Input value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />
      </Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Active
      </label>
    </ActionDialog>
  );
}

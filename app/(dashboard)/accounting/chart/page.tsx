'use client';

import { useState } from 'react';
import { ChevronDown, ChevronRight, Lock, Pencil, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups } from '@/lib/finance/api';
import type { Account, AccountType, PostingMapping } from '@/lib/finance/types';
import { ActionDialog, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Panel, TableSkeleton, amt, humanize, useQuery, usePaged } from '@/components/finance/ui';

const TYPES: AccountType[] = ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'];

export default function ChartOfAccountsPage() {
  return (
    <div className="space-y-6 p-6">
      <PageHeader title="Chart of accounts" subtitle="Standard real estate chart, posting roles and building cost centers" />
      <Tabs defaultValue="accounts">
        <TabsList>
          <TabsTrigger value="accounts">Accounts</TabsTrigger>
          <TabsTrigger value="mappings">Posting mappings</TabsTrigger>
          <TabsTrigger value="cost-centers">Cost centers</TabsTrigger>
        </TabsList>
        <TabsContent value="accounts" className="pt-4">
          <Accounts />
        </TabsContent>
        <TabsContent value="mappings" className="pt-4">
          <Mappings />
        </TabsContent>
        <TabsContent value="cost-centers" className="pt-4">
          <CostCenters />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Accounts() {
  const { data, setData, loading } = useQuery(() => accountingApi.listAccounts());
  const { data: tb } = useQuery(() => accountingApi.trialBalance('1900-01-01', lookups.today));
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const [adding, setAdding] = useState(false);
  const accounts = data ?? [];
  const bal = (code: string) => {
    const r = tb?.find((x) => x.code === code);
    return r ? r.debit - r.credit : 0;
  };
  const display = (a: Account, v: number) => (a.type === 'ASSET' || a.type === 'EXPENSE' ? v : -v);

  return (
    <Panel
      actions={
        <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setAdding(true)}>
          <Plus className="h-4 w-4 mr-1" /> Add account
        </Button>
      }
    >
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Account</TableHead>
            <TableHead>Code</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Flags</TableHead>
            <TableHead className="text-right">Balance (AED)</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={5} />
          ) : (
            TYPES.flatMap((t) => {
              const head = accounts.find((a) => a.type === t && !a.parentCode);
              if (!head) return [];
              const kids = accounts.filter((a) => a.parentCode === head.code);
              const total = kids.reduce((s, k) => s + display(k, bal(k.code)), 0);
              const isOpen = !closed[head.code];
              return [
                <TableRow key={head.code} className="bg-gray-50 cursor-pointer" onClick={() => setClosed((c) => ({ ...c, [head.code]: isOpen }))}>
                  <TableCell className="font-semibold">
                    <span className="inline-flex items-center gap-1">
                      {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
                      {head.name}
                    </span>
                  </TableCell>
                  <TableCell className="font-mono text-xs">{head.code}</TableCell>
                  <TableCell>{humanize(t)}</TableCell>
                  <TableCell className="text-xs text-muted-foreground">Group · not postable</TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">{amt(total)}</TableCell>
                </TableRow>,
                ...(isOpen
                  ? kids.map((a) => (
                      <TableRow key={a.code}>
                        <TableCell className="pl-10">
                          {a.name}
                          {a.isContra && <span className="ml-2 text-xs text-muted-foreground">(contra)</span>}
                        </TableCell>
                        <TableCell className="font-mono text-xs">
                          <span className="inline-flex items-center gap-1">
                            {a.isSystem && <Lock className="h-3 w-3 text-muted-foreground" />}
                            {a.code}
                          </span>
                        </TableCell>
                        <TableCell>{humanize(a.type)}</TableCell>
                        <TableCell className="text-xs">{[a.isCashOrBank && 'Cash / bank', !a.isActive && 'Inactive'].filter(Boolean).join(' · ') || '—'}</TableCell>
                        <TableCell className="text-right tabular-nums">{amt(display(a, bal(a.code)))}</TableCell>
                      </TableRow>
                    ))
                  : []),
              ];
            })
          )}
        </TableBody>
      </Table>
      <AddAccountDialog open={adding} onOpenChange={setAdding} onSaved={(a) => setData((d) => [...(d ?? []), a])} />
    </Panel>
  );
}

function AddAccountDialog({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; onSaved: (a: Account) => void }) {
  const [f, setF] = useState({ code: '', name: '', type: 'ASSET', cash: false });
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add account"
      description="Codes are frozen once created. System accounts cannot be deleted."
      confirmLabel="Add"
      onConfirm={() => {
        if (!f.code || !f.name) {
          toast.error('Code and name are required');
          return false;
        }
        const type = f.type as AccountType;
        const parent = { ASSET: 'ASSETS', LIABILITY: 'LIABILITIES', EQUITY: 'EQUITY', REVENUE: 'REVENUE', EXPENSE: 'EXPENSES' }[type];
        onSaved({ id: f.code, code: f.code.toUpperCase(), name: f.name, type, parentCode: parent, isPostingAllowed: true, isSystem: false, isCashOrBank: f.cash, isActive: true });
        setF({ code: '', name: '', type: 'ASSET', cash: false });
        toast.success('Account added');
      }}
    >
      <Field label="Type">
        <NativeSelect value={f.type} onChange={(v) => setF({ ...f, type: v })} options={TYPES} />
      </Field>
      <Field label="Code">
        <Input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="e.g. BANK_MASHREQ" />
      </Field>
      <Field label="Name">
        <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </Field>
      {f.type === 'ASSET' && (
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.cash} onChange={(e) => setF({ ...f, cash: e.target.checked })} /> Cash or bank account (can receive payments)
        </label>
      )}
    </ActionDialog>
  );
}

function Mappings() {
  const { data, setData, loading } = useQuery(() => accountingApi.listMappings());
  const { data: accounts } = useQuery(() => accountingApi.listAccounts());
  const [editing, setEditing] = useState<PostingMapping | null>(null);
  const [acc, setAcc] = useState('');
  const auto = (data ?? []).filter((m) => m.autoCreated).length;
  const { pageRows, pager } = usePaged(data ?? []);
  return (
    <Panel>
      <p className="mb-3 text-sm text-muted-foreground">
        Each posting role points at an account. If a role has no account when an entry posts, the standard account is created and mapped automatically ({auto} so far), so accounting never blocks day-to-day work. A building can override a role.
      </p>
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Role</TableHead>
            <TableHead>Account</TableHead>
            <TableHead>Scope</TableHead>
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
            pageRows.map((m) => (
              <TableRow key={`${m.roleKey}-${m.buildingId}`}>
                <TableCell className="font-mono text-xs">{m.roleKey}</TableCell>
                <TableCell>{lookups.accountName(m.accountCode)}</TableCell>
                <TableCell>{m.buildingId ? lookups.buildingName(m.buildingId) : 'All buildings'}</TableCell>
                <TableCell className="text-xs text-muted-foreground">{m.autoCreated ? 'Created automatically' : 'Seeded'}</TableCell>
                <TableCell>
                  <Button
                    size="icon"
                    variant="ghost"
                    onClick={() => {
                      setEditing(m);
                      setAcc(m.accountCode);
                    }}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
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
        title={`Remap ${editing?.roleKey ?? ''}`}
        description="New entries for this role post to the selected account. Existing entries are not moved."
        confirmLabel="Save"
        onConfirm={() => {
          if (!editing) return;
          setData((d) => (d ?? []).map((m) => (m === editing ? { ...m, accountCode: acc } : m)));
          toast.success('Mapping updated');
        }}
      >
        <Field label="Account">
          <NativeSelect
            value={acc}
            onChange={setAcc}
            options={(accounts ?? []).filter((a) => a.isPostingAllowed && a.type === accounts?.find((x) => x.code === editing?.accountCode)?.type).map((a) => ({ value: a.code, label: `${a.name} (${a.code})` }))}
          />
        </Field>
      </ActionDialog>
    </Panel>
  );
}

function CostCenters() {
  const { data, loading } = useQuery(() => accountingApi.listCostCenters());
  const { pageRows, pager } = usePaged(data ?? []);
  return (
    <Panel>
      <p className="mb-3 text-sm text-muted-foreground">Every building is a cost center, created automatically when the building is added. All income and costs are tracked against it.</p>
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Name</TableHead>
            <TableHead>Building</TableHead>
            <TableHead>Origin</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={4} />
          ) : (
            pageRows.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="font-mono text-xs">{c.code}</TableCell>
                <TableCell className="font-medium">{c.name}</TableCell>
                <TableCell>{lookups.buildingName(c.buildingId)}</TableCell>
                <TableCell>
                  <FinBadge status={c.isSystem ? 'SYSTEM' : 'MANUAL'} />
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      {pager}
    </Panel>
  );
}

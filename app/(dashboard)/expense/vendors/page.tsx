'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { expenseApi, lookups } from '@/lib/finance/api';
import type { ExpenseVendor } from '@/lib/finance/types';
import { ActionDialog, EmptyRow, Field, FinBadge, PageHeader, Panel, TableSkeleton, amt, attempt, useQuery, usePaged } from '@/components/finance/ui';
import { usePermissions } from '@/components/finance/permissions';
import { FilterHead } from '@/components/finance/filters';

export default function VendorsPage() {
  const { data, setData, loading } = useQuery(() => expenseApi.listVendors());
  const { data: bills } = useQuery(() => expenseApi.listBills());
  const { can } = usePermissions();
  // what is still owed per supplier, from approved bills with a balance
  const outstanding = useMemo(() => {
    const m = new Map<string, { outstanding: number; overdue: boolean }>();
    for (const b of bills ?? []) {
      if (!['APPROVED', 'PARTIALLY_PAID'].includes(b.billStatus) || b.balanceAmount <= 0) continue;
      const o = m.get(b.vendorId) ?? { outstanding: 0, overdue: false };
      o.outstanding += b.balanceAmount;
      o.overdue ||= b.dueDate < lookups.today;
      m.set(b.vendorId, o);
    }
    return m;
  }, [bills]);
  const [search, setSearch] = useState('');
  const [statuses, setStatuses] = useState<string[]>([]);
  const [editing, setEditing] = useState<ExpenseVendor | null | undefined>(undefined);

  const rows = useMemo(() => (data ?? []).filter((v) => (!statuses.length || statuses.includes(v.status)) && `${v.name} ${v.contactPerson} ${v.email}`.toLowerCase().includes(search.toLowerCase())), [data, search, statuses]);
  const { pageRows, pager } = usePaged(rows);

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Suppliers"
        subtitle="Agencies and companies you pay: security, cleaning, maintenance, internet"
        actions={
          can('EXPENSE_VENDOR', 'CREATE') && (
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setEditing(null)}>
              <Plus className="h-4 w-4 mr-1" /> New supplier
            </Button>
          )
        }
      />
      <Panel>
        <div className="space-y-4 pt-2">
          <div className="relative sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input className="pl-9" placeholder="Search suppliers" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead>Supplier</TableHead>
                <TableHead>Contact</TableHead>
                <TableHead>Terms</TableHead>
                <TableHead>TRN</TableHead>
                <TableHead className="text-right">Owed (AED)</TableHead>
                <FilterHead label="Status" options={['ACTIVE', 'INACTIVE']} value={statuses} onChange={setStatuses} />
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeleton cols={7} />
              ) : rows.length === 0 ? (
                <EmptyRow cols={7} />
              ) : (
                pageRows.map((v) => {
                  const o = outstanding.get(v.id);
                  return (
                    <TableRow key={v.id}>
                      <TableCell className="font-medium">{v.name}</TableCell>
                      <TableCell>
                        {v.contactPerson}
                        <div className="text-xs text-muted-foreground">
                          {[v.email, v.phone].filter(Boolean).join(' · ') || '—'}
                        </div>
                      </TableCell>
                      <TableCell>{v.paymentTermsDays} days</TableCell>
                      <TableCell className="font-mono text-xs">{v.taxRegistrationNumber ?? '—'}</TableCell>
                      <TableCell className={`text-right tabular-nums ${o?.overdue ? 'text-red-600' : ''}`}>{amt(o?.outstanding ?? 0)}</TableCell>
                      <TableCell>
                        <FinBadge status={v.status} />
                      </TableCell>
                      <TableCell>
                        {can('EXPENSE_VENDOR', 'UPDATE') && (
                          <Button size="icon" variant="ghost" onClick={() => setEditing(v)} aria-label="Edit" title="Edit">
                            <Pencil className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
          {pager}
        </div>
      </Panel>
      <VendorDialog
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        initial={editing ?? null}
        onSaved={(v) => setData((d) => (d?.some((x) => x.id === v.id) ? d.map((x) => (x.id === v.id ? v : x)) : [v, ...(d ?? [])]))}
      />
    </div>
  );
}

function VendorDialog({ open, onOpenChange, initial, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; initial: ExpenseVendor | null; onSaved: (v: ExpenseVendor) => void }) {
  const blank = { name: '', contactPerson: '', email: '', phone: '', address: '', taxRegistrationNumber: '', paymentTermsDays: '30', bankName: '', iban: '', accountName: '', swift: '', notes: '', active: true };
  const [f, setF] = useState(blank);
  useEffect(() => {
    if (!open) return;
    setF(
      initial
        ? {
            name: initial.name,
            contactPerson: initial.contactPerson,
            email: initial.email,
            phone: initial.phone,
            address: initial.address ?? '',
            taxRegistrationNumber: initial.taxRegistrationNumber ?? '',
            paymentTermsDays: String(initial.paymentTermsDays),
            bankName: initial.bankDetails?.bankName ?? '',
            iban: initial.bankDetails?.iban ?? '',
            accountName: initial.bankDetails?.accountName ?? '',
            swift: initial.bankDetails?.swift ?? '',
            notes: initial.notes ?? '',
            active: initial.status === 'ACTIVE',
          }
        : blank
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial]);
  const [tried, setTried] = useState(false);
  useEffect(() => {
    if (open) setTried(false);
  }, [open]);
  const emailBad = !!f.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim());
  const t = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <ActionDialog
      wide
      open={open}
      onOpenChange={onOpenChange}
      title={initial ? `Edit ${initial.name}` : 'New supplier'}
      confirmLabel="Save"
      onConfirm={async () => {
        setTried(true);
        if (!f.name.trim()) {
          toast.error('Name is required');
          return false;
        }
        if (emailBad) {
          toast.error('Enter a valid email address');
          return false;
        }
        let saved: ExpenseVendor | undefined;
        const ok = await attempt(async () => {
          saved = await expenseApi.saveVendor({
            id: initial?.id,
            name: f.name.trim(),
            contactPerson: f.contactPerson || null,
            email: f.email || null,
            phone: f.phone || null,
            address: f.address || null,
            taxRegistrationNumber: f.taxRegistrationNumber || null,
            paymentTermsDays: Number(f.paymentTermsDays || 30),
            bankDetails: f.iban || f.bankName ? { bankName: f.bankName || null, iban: f.iban || null, accountName: f.accountName || null, swift: f.swift || null } : null,
            notes: f.notes || null,
            ...(initial ? { status: f.active ? 'ACTIVE' : 'INACTIVE' } : {}),
          });
          return true;
        }, 'Supplier saved');
        if (!ok || !saved) return false;
        onSaved(saved);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" required error={tried && !f.name.trim() ? 'Name is required' : undefined}>
          <Input value={f.name} onChange={t('name')} />
        </Field>
        <Field label="Contact person">
          <Input value={f.contactPerson} onChange={t('contactPerson')} />
        </Field>
        <Field label="Email" error={tried && emailBad ? 'Enter a valid email address' : undefined}>
          <Input type="email" value={f.email} onChange={t('email')} />
        </Field>
        <Field label="Phone">
          <Input value={f.phone} onChange={t('phone')} />
        </Field>
        <Field label="Tax registration no. (TRN)">
          <Input value={f.taxRegistrationNumber} onChange={t('taxRegistrationNumber')} />
        </Field>
        <Field label="Payment terms (days)">
          <Input type="number" value={f.paymentTermsDays} onChange={t('paymentTermsDays')} />
        </Field>
        <Field label="Address" className="sm:col-span-2">
          <Input value={f.address} onChange={t('address')} />
        </Field>
        <Field label="Bank name">
          <Input value={f.bankName} onChange={t('bankName')} />
        </Field>
        <Field label="IBAN">
          <Input value={f.iban} onChange={t('iban')} />
        </Field>
        <Field label="Account name">
          <Input value={f.accountName} onChange={t('accountName')} />
        </Field>
        <Field label="SWIFT">
          <Input value={f.swift} onChange={t('swift')} />
        </Field>
      </div>
      <Field label="Notes">
        <Textarea rows={2} value={f.notes} onChange={t('notes')} />
      </Field>
      {initial && (
        <Label className="flex items-center gap-2">
          <Switch checked={f.active} onCheckedChange={(c) => setF({ ...f, active: c })} /> Active
        </Label>
      )}
    </ActionDialog>
  );
}

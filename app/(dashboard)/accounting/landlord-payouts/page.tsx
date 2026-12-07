'use client';

import { useState } from 'react';
import { Banknote, HandCoins, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { sampleApi, sampleLookups } from '@/lib/finance/api';
import type { PaymentMethod } from '@/lib/finance/types';
import { ActionDialog, EmptyRow, Field, NativeSelect, PageHeader, Panel, StatCard, TableSkeleton, amt, fmtDate, humanize, money, newId, useQuery, usePaged, SampleNotice } from '@/components/finance/ui';

export default function LandlordPayoutsPage() {
  const { data: balances, setData: setBalances, loading } = useQuery(() => sampleApi.landlordBalances());
  const { data: payouts, setData: setPayouts, loading: pl } = useQuery(() => sampleApi.listLandlordPayouts());
  const [open, setOpen] = useState<string | null>(null);
  const [f, setF] = useState({ amount: '', date: sampleLookups.today, method: 'BANK_TRANSFER', reference: '' });

  const { pageRows: balanceRows, pager: balancePager } = usePaged(balances ?? []);
  const { pageRows: payoutRows, pager: payoutPager } = usePaged(payouts ?? []);
  const owed = (balances ?? []).reduce((a, b) => a + b.payable, 0);
  const paid = (payouts ?? []).reduce((a, p) => a + p.amount, 0);
  const openFor = (id: string) => {
    const b = balances?.find((x) => x.landlordId === id);
    setF({ amount: String(b?.payable ?? ''), date: sampleLookups.today, method: 'BANK_TRANSFER', reference: '' });
    setOpen(id);
  };

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Landlord payouts"
        subtitle="Rent collected on landlord-payee leases is owed to the landlord, not income. A payout clears it."
        actions={
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => openFor(balances?.find((b) => b.payable > 0)?.landlordId ?? sampleLookups.landlords[0].id)}>
            <Plus className="h-4 w-4 mr-1" /> Record payout
          </Button>
        }
      />
      <SampleNotice what="Landlord payouts" />
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Owed to landlords" value={money(owed)} hint="Landlord Payable balance" icon={HandCoins} tone="bg-orange-100 text-orange-700" loading={loading} />
        <StatCard label="Paid out this year" value={money(paid)} icon={Banknote} tone="bg-emerald-100 text-emerald-700" loading={pl} />
      </div>
      <Panel title="Balance per landlord">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Landlord</TableHead>
              <TableHead className="text-right">Rent collected for them</TableHead>
              <TableHead className="text-right">Paid out / settled</TableHead>
              <TableHead className="text-right">Owed now</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton cols={5} />
            ) : (
              balanceRows.map((b) => (
                <TableRow key={b.landlordId}>
                  <TableCell className="font-medium">{sampleLookups.personName(b.landlordId)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(b.collected)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(b.paidOut)}</TableCell>
                  <TableCell className={`text-right tabular-nums font-semibold ${b.payable > 0 ? 'text-orange-700' : ''}`}>{amt(b.payable)}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" disabled={b.payable <= 0} onClick={() => openFor(b.landlordId)}>
                      Pay out
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {balancePager}
        <p className="mt-2 text-xs text-muted-foreground">Only landlords with landlord-payee leases (or deposits they hold) have a balance here.</p>
      </Panel>
      <Panel title="Payouts">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Payout</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Landlord</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pl ? (
              <TableSkeleton cols={7} />
            ) : !payouts?.length ? (
              <EmptyRow cols={7} />
            ) : (
              payoutRows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.payoutNumber}</TableCell>
                  <TableCell>{fmtDate(p.payoutDate)}</TableCell>
                  <TableCell>{sampleLookups.personName(p.landlordId)}</TableCell>
                  <TableCell>{humanize(p.method)}</TableCell>
                  <TableCell>{p.reference ?? '—'}</TableCell>
                  <TableCell className="text-muted-foreground">{p.notes ?? ''}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(p.amount)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {payoutPager}
      </Panel>

      <ActionDialog
        open={!!open}
        onOpenChange={(o) => !o && setOpen(null)}
        title="Record payout to landlord"
        description="Clears what is owed to the landlord and reduces the bank account."
        reasonLabel="Notes"
        confirmLabel="Record payout"
        onConfirm={(notes) => {
          const amount = Number(f.amount);
          if (!open || !(amount > 0)) {
            toast.error('Enter an amount');
            return false;
          }
          setPayouts((p) => [{ id: newId('lp'), payoutNumber: `LPO-${String((p?.length ?? 0) + 1).padStart(4, '0')}`, landlordId: open, payoutDate: f.date, amount, method: f.method as PaymentMethod, reference: f.reference || undefined, notes: notes || undefined }, ...(p ?? [])]);
          setBalances((b) => (b ?? []).map((x) => (x.landlordId === open ? { ...x, paidOut: x.paidOut + amount, payable: Math.round((x.payable - amount) * 100) / 100 } : x)));
          toast.success('Payout recorded');
        }}
      >
        <Field label="Landlord">
          <NativeSelect value={open ?? ''} onChange={(v) => openFor(v)} options={sampleLookups.landlords.map((l) => ({ value: l.id, label: l.name }))} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Amount (AED)">
            <Input type="number" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
          </Field>
          <Field label="Date">
            <Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          </Field>
          <Field label="Method">
            <NativeSelect value={f.method} onChange={(v) => setF({ ...f, method: v })} options={['BANK_TRANSFER', 'CHEQUE', 'CASH']} />
          </Field>
          <Field label="Reference">
            <Input value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} />
          </Field>
        </div>
      </ActionDialog>
    </div>
  );
}

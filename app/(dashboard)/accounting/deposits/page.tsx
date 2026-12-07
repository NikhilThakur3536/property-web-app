'use client';

import { useMemo, useState } from 'react';
import { History, Landmark, ShieldCheck, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { sampleApi, sampleLookups } from '@/lib/finance/api';
import type { DepositTxn, DepositTxnType } from '@/lib/finance/types';
import { ActionDialog, BuildingSelect, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Panel, StatCard, TableSkeleton, amt, fmtDate, humanize, money, newId, useQuery, usePaged, SampleNotice } from '@/components/finance/ui';

type Reg = Awaited<ReturnType<typeof sampleApi.depositRegister>>[number];

const ACTIONS: { value: DepositTxnType; label: string; hint: string }[] = [
  { value: 'COLLECT', label: 'Collect', hint: 'Money received from the tenant. Held as owed back to them.' },
  { value: 'APPLY_DAMAGES', label: 'Use for damages', hint: 'Deducted for move-out damages. Recorded as damage recovery income.' },
  { value: 'APPLY_INVOICE', label: 'Apply to invoice', hint: 'Settles an unpaid or final-settlement invoice.' },
  { value: 'REFUND', label: 'Refund', hint: 'Paid back to the tenant from the bank.' },
  { value: 'FORFEIT', label: 'Forfeit', hint: 'Kept by the domain, e.g. early termination. Recorded as income.' },
];

export default function DepositsPage() {
  const { data, setData, loading } = useQuery(() => sampleApi.depositRegister());
  const { data: txns, setData: setTxns } = useQuery(() => sampleApi.listDepositTxns());
  const [f, setF] = useState({ buildingId: '', status: '', heldBy: '' });
  const [act, setAct] = useState<Reg | null>(null);
  const [hist, setHist] = useState<Reg | null>(null);

  const rows = useMemo(() => (data ?? []).filter((r) => (!f.buildingId || r.buildingId === f.buildingId) && (!f.status || r.depositStatus === f.status) && (!f.heldBy || r.heldBy === f.heldBy)), [data, f]);
  const { pageRows, pager } = usePaged(rows);
  const held = (data ?? []).filter((r) => r.heldBy === 'DOMAIN').reduce((a, r) => a + r.held, 0);
  const heldLandlord = (data ?? []).filter((r) => r.heldBy === 'LANDLORD').reduce((a, r) => a + r.held, 0);
  const movedNov = (txns ?? []).filter((t) => t.txnDate.startsWith('2026-1') && t.txnType !== 'COLLECT').reduce((a, t) => a + t.amount, 0);

  return (
    <div className="space-y-6 p-6">
      <PageHeader title="Security deposits" subtitle="Deposits held per agreement, and every collection, deduction, refund and forfeit" />
      <SampleNotice what="Security deposits" />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Held by domain" value={money(held)} hint="Security Deposit Liability" icon={ShieldCheck} loading={loading} />
        <StatCard label="Held by landlords" value={money(heldLandlord)} hint="Tracked in Landlord Payable" icon={Landmark} tone="bg-orange-100 text-orange-700" loading={loading} />
        <StatCard label="Released since Oct" value={money(movedNov)} hint="Refunds, damages, forfeits" icon={Wallet} tone="bg-purple-100 text-purple-700" loading={!txns} />
      </div>
      <Panel title="Deposit register">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <BuildingSelect buildings={sampleLookups.buildings} value={f.buildingId} onChange={(v) => setF({ ...f, buildingId: v })} />
            <NativeSelect value={f.status} onChange={(v) => setF({ ...f, status: v })} options={['HELD', 'PARTIALLY_HELD', 'SETTLED', 'FORFEITED']} placeholder="All statuses" className="sm:w-44" />
            <NativeSelect value={f.heldBy} onChange={(v) => setF({ ...f, heldBy: v })} options={[{ value: 'DOMAIN', label: 'Held by domain' }, { value: 'LANDLORD', label: 'Held by landlord' }]} placeholder="Anyone" className="sm:w-44" />
          </div>
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead>Agreement</TableHead>
                <TableHead>Tenant</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Held by</TableHead>
                <TableHead className="text-right">Deposit</TableHead>
                <TableHead className="text-right">Deducted</TableHead>
                <TableHead className="text-right">Refunded</TableHead>
                <TableHead className="text-right">Held now</TableHead>
                <TableHead>Status</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeleton cols={10} />
              ) : rows.length === 0 ? (
                <EmptyRow cols={10} />
              ) : (
                pageRows.map((r) => (
                  <TableRow key={r.agreementRef}>
                    <TableCell className="font-medium">
                      {r.agreementRef}
                      <div className="text-xs text-muted-foreground">{humanize(r.agreementStatus)}</div>
                    </TableCell>
                    <TableCell>{sampleLookups.personName(r.tenantId)}</TableCell>
                    <TableCell>
                      {sampleLookups.unitLabel(r.propertyId)}
                      <div className="text-xs text-muted-foreground">{sampleLookups.buildingName(r.buildingId)}</div>
                    </TableCell>
                    <TableCell>
                      <FinBadge status={r.heldBy} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{amt(r.securityDeposit)}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(r.damages + r.applied + r.forfeited)}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(r.refunded)}</TableCell>
                    <TableCell className="text-right tabular-nums font-semibold">{amt(r.held)}</TableCell>
                    <TableCell>
                      <FinBadge status={r.depositStatus} />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button size="icon" variant="ghost" title="History" onClick={() => setHist(r)}>
                          <History className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setAct(r)}>
                          Action
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          {pager}
        </div>
      </Panel>

      <DepositActionDialog
        reg={act}
        onClose={() => setAct(null)}
        onSaved={(t) => {
          setTxns((x) => [t, ...(x ?? [])]);
          setData((d) =>
            (d ?? []).map((r) => {
              if (r.agreementRef !== t.agreementRef) return r;
              const k = { COLLECT: 'collected', REFUND: 'refunded', APPLY_DAMAGES: 'damages', APPLY_INVOICE: 'applied', FORFEIT: 'forfeited' }[t.txnType] as 'collected';
              const next = { ...r, [k]: r[k] + t.amount };
              next.held = Math.round((next.collected - next.refunded - next.damages - next.applied - next.forfeited) * 100) / 100;
              next.depositStatus = next.held === 0 ? (next.forfeited ? 'FORFEITED' : 'SETTLED') : next.held < next.securityDeposit ? 'PARTIALLY_HELD' : 'HELD';
              return next;
            })
          );
        }}
      />
      <ActionDialog open={!!hist} onOpenChange={(o) => !o && setHist(null)} title={`Deposit history · ${hist?.agreementRef ?? ''}`} confirmLabel="Done" onConfirm={() => undefined} wide>
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Movement</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(txns ?? [])
              .filter((t) => t.agreementRef === hist?.agreementRef)
              .map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{fmtDate(t.txnDate)}</TableCell>
                  <TableCell>{ACTIONS.find((a) => a.value === t.txnType)?.label}</TableCell>
                  <TableCell>{humanize(t.paymentMethod)}</TableCell>
                  <TableCell className="text-muted-foreground">{t.notes ?? ''}</TableCell>
                  <TableCell className={`text-right tabular-nums ${t.txnType === 'COLLECT' ? 'text-emerald-700' : 'text-red-600'}`}>
                    {t.txnType === 'COLLECT' ? '+' : '−'}
                    {amt(t.amount)}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </ActionDialog>
    </div>
  );
}

function DepositActionDialog({ reg, onClose, onSaved }: { reg: Reg | null; onClose: () => void; onSaved: (t: DepositTxn) => void }) {
  const [type, setType] = useState<DepositTxnType>('REFUND');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(sampleLookups.today);
  const [method, setMethod] = useState('BANK_TRANSFER');
  const action = ACTIONS.find((a) => a.value === type)!;
  const max = type === 'COLLECT' ? Infinity : reg?.held ?? 0;
  return (
    <ActionDialog
      open={!!reg}
      onOpenChange={(o) => !o && onClose()}
      title={`Deposit · ${reg?.agreementRef ?? ''}`}
      description={`${sampleLookups.personName(reg?.tenantId)} · held now ${money(reg?.held ?? 0)}`}
      reasonLabel="Notes"
      confirmLabel="Record"
      onConfirm={(notes) => {
        const v = Number(amount);
        if (!reg || !(v > 0)) {
          toast.error('Enter an amount');
          return false;
        }
        if (v > max) {
          toast.error(`Only ${money(max)} is held`);
          return false;
        }
        onSaved({ id: newId('dt'), agreementRef: reg.agreementRef, tenantId: reg.tenantId, propertyId: reg.propertyId, buildingId: reg.buildingId, txnType: type, amount: v, txnDate: date, paymentMethod: ['COLLECT', 'REFUND'].includes(type) ? method : undefined, notes: notes || undefined });
        toast.success(`${action.label} recorded and posted`);
        setAmount('');
      }}
    >
      <Field label="Action" hint={action.hint}>
        <NativeSelect value={type} onChange={(v) => setType(v as DepositTxnType)} options={ACTIONS.map((a) => ({ value: a.value, label: a.label }))} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (AED)">
          <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={type === 'COLLECT' ? '' : String(reg?.held ?? '')} />
        </Field>
        <Field label="Date">
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      {['COLLECT', 'REFUND'].includes(type) && (
        <Field label="Method">
          <NativeSelect value={method} onChange={setMethod} options={['BANK_TRANSFER', 'CHEQUE', 'CASH', 'STRIPE']} />
        </Field>
      )}
    </ActionDialog>
  );
}

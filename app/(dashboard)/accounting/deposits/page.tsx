'use client';

import { PAYMENT_METHODS, PaymentDetailFields, PaymentInfoText, emptyPaymentDetails, resolvePaymentDetails, type PaymentDetailsState } from '@/components/finance/payment-details';
import { useEffect, useMemo, useState } from 'react';
import { History, Landmark, ShieldCheck, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { depositApi, lookups, type DepositRegisterRow } from '@/lib/finance/api';
import { ActionDialog, BuildingSelect, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Panel, StatCard, TableSkeleton, amt, fmtDate, humanize, attempt, money, useQuery, usePaged } from '@/components/finance/ui';

type Reg = DepositRegisterRow;
type ActionType = 'COLLECT' | 'REFUND' | 'FORFEIT' | 'APPLY_INVOICE' | 'SETTLE';

const ACTIONS: { value: ActionType; label: string; hint: string }[] = [
  { value: 'COLLECT', label: 'Collect', hint: 'Money received from the tenant. Held as owed back to them.' },
  { value: 'APPLY_INVOICE', label: 'Apply to invoice', hint: 'Settles an unpaid or final-settlement invoice.' },
  { value: 'REFUND', label: 'Refund', hint: 'Paid back to the tenant from the bank.' },
  { value: 'FORFEIT', label: 'Forfeit', hint: 'Kept by the domain, e.g. early termination. Recorded as income.' },
  { value: 'SETTLE', label: 'Move-out settlement', hint: 'Deduct damages and refund the rest in one step.' },
];
const TXN_LABEL: Record<string, string> = { COLLECT: 'Collect', REFUND: 'Refund', APPLY_DAMAGES: 'Damages', APPLY_INVOICE: 'Applied to invoice', FORFEIT: 'Forfeit', TRANSFER_TO_LANDLORD: 'Transferred to landlord', LEGACY_BALANCE: 'Opening balance' };
const IN_TYPES = ['COLLECT', 'LEGACY_BALANCE'];

export default function DepositsPage() {
  const { data: reg, loading, reload } = useQuery(() => depositApi.register());
  const data = reg?.rows;
  const txns = reg?.txns;
  const [f, setF] = useState({ buildingId: '', status: '', heldBy: '' });
  const [act, setAct] = useState<Reg | null>(null);
  const [hist, setHist] = useState<Reg | null>(null);

  const rows = useMemo(() => (data ?? []).filter((r) => (!f.buildingId || r.buildingId === f.buildingId) && (!f.status || r.depositStatus === f.status) && (!f.heldBy || r.heldBy === f.heldBy)), [data, f]);
  const { pageRows, pager } = usePaged(rows);
  const held = (data ?? []).filter((r) => r.heldBy === 'DOMAIN').reduce((a, r) => a + r.held, 0);
  const heldLandlord = (data ?? []).filter((r) => r.heldBy === 'LANDLORD').reduce((a, r) => a + r.held, 0);
  const yearStart = `${lookups.today.slice(0, 4)}-01-01`;
  const released = (txns ?? []).filter((t) => t.txnDate >= yearStart && !IN_TYPES.includes(t.txnType)).reduce((a, t) => a + (t.isReversal ? -t.amount : t.amount), 0);

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader title="Security deposits" subtitle="Deposits held per agreement, and every collection, deduction, refund and forfeit" />
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Held by domain" value={money(held)} hint="Security Deposit Liability" icon={ShieldCheck} loading={loading} />
        <StatCard label="Held by landlords" value={money(heldLandlord)} hint="Tracked in Landlord Payable" icon={Landmark} tone="bg-orange-100 text-orange-700" loading={loading} />
        <StatCard label="Released this year" value={money(released)} hint="Refunds, damages, forfeits" icon={Wallet} tone="bg-purple-100 text-purple-700" loading={!txns} />
      </div>
      <Panel title="Deposit register">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <BuildingSelect buildings={lookups.buildings} value={f.buildingId} onChange={(v) => setF({ ...f, buildingId: v })} />
            <NativeSelect value={f.status} onChange={(v) => setF({ ...f, status: v })} options={['PENDING', 'HELD', 'PARTIALLY_REFUNDED', 'REFUNDED', 'FORFEITED', 'HELD_BY_LANDLORD']} placeholder="All statuses" className="sm:w-44" />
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
                  <TableRow key={r.agreementId}>
                    <TableCell className="font-medium">
                      {r.agreementRef}
                      <div className="text-xs text-muted-foreground">{humanize(r.agreementStatus)}</div>
                    </TableCell>
                    <TableCell>{r.tenantName}</TableCell>
                    <TableCell>
                      {r.unitLabel}
                      <div className="text-xs text-muted-foreground">{r.buildingName}</div>
                    </TableCell>
                    <TableCell>
                      <FinBadge status={r.heldBy} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{amt(r.securityDeposit)}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(r.damages + r.applied + r.forfeited + r.transferred)}</TableCell>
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
        onSaved={reload}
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
              .filter((t) => t.agreementId === hist?.agreementId)
              .map((t) => {
                const plus = IN_TYPES.includes(t.txnType) !== t.isReversal;
                return (
                  <TableRow key={t.id}>
                    <TableCell>{fmtDate(t.txnDate)}</TableCell>
                    <TableCell>
                      {TXN_LABEL[t.txnType] ?? humanize(t.txnType)}
                      {t.isReversal ? ' (reversal)' : ''}
                    </TableCell>
                    <TableCell>
                      {t.paymentMethod ? humanize(t.paymentMethod) : '—'}
                      <PaymentInfoText info={t} />
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {t.reference && <div className="text-foreground">{t.reference}</div>}
                      {t.notes ?? ''}
                    </TableCell>
                    <TableCell className={`text-right tabular-nums ${plus ? 'text-emerald-700' : 'text-red-600'}`}>
                      {plus ? '+' : '−'}
                      {amt(t.amount)}
                    </TableCell>
                  </TableRow>
                );
              })}
          </TableBody>
        </Table>
      </ActionDialog>
    </div>
  );
}

function DepositActionDialog({ reg, onClose, onSaved }: { reg: Reg | null; onClose: () => void; onSaved: () => void }) {
  const [type, setType] = useState<ActionType>('REFUND');
  const [amount, setAmount] = useState('');
  const [damages, setDamages] = useState('');
  const [invoiceId, setInvoiceId] = useState('');
  const [date, setDate] = useState(lookups.today);
  const [method, setMethod] = useState('BANK_TRANSFER');
  const [details, setDetails] = useState<PaymentDetailsState>(emptyPaymentDetails);
  const [invoices, setInvoices] = useState<{ id: string; number: string; balance: number; dueDate: string }[]>([]);
  const action = ACTIONS.find((a) => a.value === type)!;
  const held = reg?.held ?? 0;
  const max = type === 'COLLECT' ? Infinity : held;
  const needsReason = ['REFUND', 'FORFEIT', 'SETTLE'].includes(type);

  useEffect(() => {
    if (!reg) return;
    setAmount('');
    setDamages('');
    setInvoiceId('');
    setDate(lookups.today);
    setDetails(emptyPaymentDetails);
  }, [reg]);
  useEffect(() => {
    if (!reg || type !== 'APPLY_INVOICE') return;
    let live = true;
    depositApi.openInvoices(reg.agreementId).then((r) => live && setInvoices(r)).catch(() => live && setInvoices([]));
    return () => {
      live = false;
    };
  }, [reg, type]);

  return (
    <ActionDialog
      open={!!reg}
      onOpenChange={(o) => !o && onClose()}
      title={`Deposit · ${reg?.agreementRef ?? ''}`}
      description={`${reg?.tenantName ?? ''} · held now ${money(held)}`}
      reasonLabel={needsReason ? 'Reason' : 'Notes'}
      reasonRequired={needsReason}
      confirmLabel="Record"
      onConfirm={async (text) => {
        if (!reg) return false;
        if (date > lookups.today && type !== 'COLLECT') {
          toast.error('Date cannot be in the future');
          return false;
        }
        const v = Number(amount);
        const dmg = Number(damages || 0);
        if (type === 'SETTLE') {
          if (!(dmg >= 0) || dmg > held) {
            toast.error(`Damages must be between 0 and ${money(held)}`);
            return false;
          }
        } else {
          if (!(v > 0) || Math.round(v * 100) / 100 !== v) {
            toast.error('Enter an amount greater than 0 with at most 2 decimals');
            return false;
          }
          if (v > max) {
            toast.error(`Only ${money(max)} is held`);
            return false;
          }
        }
        const base = { agreementId: reg.agreementId, txnDate: date, notes: type === 'COLLECT' || type === 'APPLY_INVOICE' ? text || undefined : undefined };
        const saved = await attempt(async () => {
          // bank, cheque and proof details go only with actions where money changes hands
          const extra = type === 'COLLECT' || type === 'REFUND' ? await resolvePaymentDetails(method, details) : {};
          if (type === 'COLLECT') return depositApi.collect({ ...base, ...extra, amount: v, paymentMethod: method });
          if (type === 'REFUND') return depositApi.refund({ ...base, ...extra, amount: v, paymentMethod: method, reason: text });
          if (type === 'FORFEIT') return depositApi.forfeit({ ...base, amount: v, reason: text });
          if (type === 'APPLY_INVOICE') {
            if (!invoiceId) throw new Error('Choose an invoice');
            return depositApi.applyInvoice({ ...base, rentInvoiceId: invoiceId, amount: v });
          }
          const rest = Math.round((held - dmg) * 100) / 100;
          return depositApi.settle({ ...base, damagesAmount: dmg || undefined, refund: rest > 0 ? { amount: rest, paymentMethod: method } : undefined, reason: text });
        }, `${action.label} recorded and posted`);
        if (!saved) return false;
        onSaved();
      }}
    >
      <Field label="Action" hint={action.hint}>
        <NativeSelect value={type} onChange={(v) => setType(v as ActionType)} options={ACTIONS.map((a) => ({ value: a.value, label: a.label }))} />
      </Field>
      {type === 'APPLY_INVOICE' && (
        <Field label="Invoice">
          <NativeSelect value={invoiceId} onChange={setInvoiceId} options={invoices.map((i) => ({ value: i.id, label: `${i.number} · due ${fmtDate(i.dueDate)} · ${money(i.balance)}` }))} placeholder={invoices.length ? 'Select invoice' : 'No open invoices'} />
        </Field>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {type === 'SETTLE' ? (
          <Field label="Damages to deduct (AED)" hint={`The remaining ${money(Math.max(0, held - Number(damages || 0)))} is refunded`}>
            <Input type="number" min={0} max={held} step="0.01" value={damages} onChange={(e) => setDamages(e.target.value)} placeholder="0" />
          </Field>
        ) : (
          <Field label="Amount (AED)">
            <Input type="number" min={0} step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={type === 'COLLECT' ? '' : String(held || '')} />
          </Field>
        )}
        <Field label="Date">
          <Input type="date" max={lookups.today} value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      {['COLLECT', 'REFUND', 'SETTLE'].includes(type) && (
        <Field label="Method">
          <NativeSelect value={method} onChange={setMethod} options={PAYMENT_METHODS} />
        </Field>
      )}
      {(type === 'COLLECT' || type === 'REFUND') && <PaymentDetailFields method={method} value={details} onChange={setDetails} />}
    </ActionDialog>
  );
}

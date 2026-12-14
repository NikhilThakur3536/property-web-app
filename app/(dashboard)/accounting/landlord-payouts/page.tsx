'use client';

import { useCashAccounts } from '@/components/rent-inventory/rent-components';
import { PAYMENT_METHODS, PaymentDetailFields, PaymentInfoText, emptyPaymentDetails, resolvePaymentDetails, type PaymentDetailsState } from '@/components/finance/payment-details';
import { useState } from 'react';
import { Banknote, HandCoins, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { landlordPayoutApi, lookups, type LandlordPayoutRow } from '@/lib/finance/api';
import { ActionDialog, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Panel, StatCard, TableSkeleton, amt, attempt, fmtDate, humanize, money, useQuery, usePaged } from '@/components/finance/ui';

type Dialog = { kind: 'prepare'; landlordId: string } | { kind: 'pay'; payout: LandlordPayoutRow } | { kind: 'void'; payout: LandlordPayoutRow } | null;

export default function LandlordPayoutsPage() {
  const { data: balances, loading, reload: reloadBalances } = useQuery(() => landlordPayoutApi.balances());
  const { data: payouts, loading: pl, reload: reloadPayouts } = useQuery(() => landlordPayoutApi.list());
  const [dialog, setDialog] = useState<Dialog>(null);
  const [details, setDetails] = useState<PaymentDetailsState>(emptyPaymentDetails);
  const [accountId, setAccountId] = useState('');
  const cashAccounts = useCashAccounts(dialog?.kind === 'pay');
  const [f, setF] = useState({ amount: '', from: `${lookups.today.slice(0, 7)}-01`, to: lookups.today, date: lookups.today, method: 'BANK_TRANSFER', reference: '' });

  const { pageRows: balanceRows, pager: balancePager } = usePaged(balances ?? []);
  const { pageRows: payoutRows, pager: payoutPager } = usePaged(payouts ?? []);
  const owed = (balances ?? []).reduce((a, b) => a + b.payable, 0);
  const yearStart = `${lookups.today.slice(0, 4)}-01-01`;
  const paid = (payouts ?? []).filter((p) => p.status === 'PAID' && p.payoutDate >= yearStart).reduce((a, p) => a + p.amount, 0);
  const nameOf = (id: string) => balances?.find((b) => b.landlordId === id)?.landlordName ?? lookups.personName(id);
  const refresh = () => {
    reloadBalances();
    reloadPayouts();
  };
  const openPrepare = (landlordId: string) => {
    setF((x) => ({ ...x, amount: '', from: `${lookups.today.slice(0, 7)}-01`, to: lookups.today }));
    setDialog({ kind: 'prepare', landlordId });
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Landlord payouts"
        subtitle="Rent collected on landlord-payee leases is owed to the landlord, not income. Prepare a payout, approve it, then mark it paid."
        actions={
          <Button className="bg-emerald-600 hover:bg-emerald-700" disabled={!balances?.length} onClick={() => openPrepare(balances?.find((b) => b.available > 0)?.landlordId ?? balances![0].landlordId)}>
            <Plus className="h-4 w-4 mr-1" /> Prepare payout
          </Button>
        }
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard label="Owed to landlords" value={money(owed)} hint="Landlord Payable balance" icon={HandCoins} tone="bg-orange-100 text-orange-700" loading={loading} />
        <StatCard label="Paid out this year" value={money(paid)} icon={Banknote} tone="bg-emerald-100 text-emerald-700" loading={pl} />
      </div>
      <Panel title="Balance per landlord">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Landlord</TableHead>
              <TableHead className="text-right">Payable</TableHead>
              <TableHead className="text-right">Reserved (approved payouts)</TableHead>
              <TableHead className="text-right">Available to pay</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton cols={5} />
            ) : balanceRows.length === 0 ? (
              <EmptyRow cols={5} text="No landlord balances." />
            ) : (
              balanceRows.map((b) => (
                <TableRow key={b.landlordId}>
                  <TableCell className="font-medium">{b.landlordName}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(b.payable)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(b.reserved)}</TableCell>
                  <TableCell className={`text-right tabular-nums font-semibold ${b.available > 0 ? 'text-orange-700' : ''}`}>{amt(b.available)}</TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" disabled={b.available <= 0} onClick={() => openPrepare(b.landlordId)}>
                      Prepare payout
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
              <TableHead>Period</TableHead>
              <TableHead>Landlord</TableHead>
              <TableHead>Paid on</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {pl ? (
              <TableSkeleton cols={9} />
            ) : !payouts?.length ? (
              <EmptyRow cols={9} text="No payouts yet." />
            ) : (
              payoutRows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">
                    {p.payoutNo}
                    {p.isAdvance && <div className="text-xs text-muted-foreground">Advance</div>}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    {fmtDate(p.periodFrom)} – {fmtDate(p.periodTo)}
                  </TableCell>
                  <TableCell>{nameOf(p.landlordId)}</TableCell>
                  <TableCell>{p.payoutDate ? fmtDate(p.payoutDate) : '—'}</TableCell>
                  <TableCell>{p.paymentMethod ? humanize(p.paymentMethod) : '—'}</TableCell>
                  <TableCell>
                    {p.reference || '—'}
                    <PaymentInfoText info={p} />
                  </TableCell>
                  <TableCell>
                    <FinBadge status={p.status} />
                    {p.voidReason && <div className="text-xs text-muted-foreground">{p.voidReason}</div>}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{amt(p.amount)}</TableCell>
                  <TableCell className="whitespace-nowrap text-right">
                    {p.status === 'DRAFT' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          if (await attempt(() => landlordPayoutApi.approve(p.id), 'Payout approved')) refresh();
                        }}
                      >
                        Approve
                      </Button>
                    )}
                    {p.status === 'APPROVED' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setF((x) => ({ ...x, date: lookups.today, reference: '' }));
                          setDetails(emptyPaymentDetails);
                          setAccountId('');
                          setDialog({ kind: 'pay', payout: p });
                        }}
                      >
                        Mark paid
                      </Button>
                    )}
                    {p.status !== 'VOIDED' && (
                      <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setDialog({ kind: 'void', payout: p })}>
                        Void
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {payoutPager}
      </Panel>

      <ActionDialog
        open={dialog?.kind === 'prepare'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Prepare payout to landlord"
        description="Creates a draft for the period. Leave the amount empty to pay everything available. Approve it, then mark it paid once the money is sent."
        confirmLabel="Prepare payout"
        onConfirm={async () => {
          if (dialog?.kind !== 'prepare') return false;
          if (!f.from || !f.to || f.from > f.to) {
            toast.error('The period end must be on or after its start');
            return false;
          }
          if (f.amount && (!/^\d{1,16}(\.\d{1,2})?$/.test(f.amount.trim()) || !(Number(f.amount) > 0))) {
            toast.error('Amount must be greater than 0 with at most 2 decimals');
            return false;
          }
          const r = await attempt(() => landlordPayoutApi.prepare({ landlordId: dialog.landlordId, periodFrom: f.from, periodTo: f.to, amount: f.amount.trim() || undefined }), 'Draft payout prepared');
          if (!r) return false;
          refresh();
        }}
      >
        <Field label="Landlord">
          <NativeSelect value={dialog?.kind === 'prepare' ? dialog.landlordId : ''} onChange={(v) => v && setDialog({ kind: 'prepare', landlordId: v })} options={(balances ?? []).map((b) => ({ value: b.landlordId, label: `${b.landlordName} · ${money(b.available)} available` }))} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Period from">
            <Input type="date" max={f.to} value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} />
          </Field>
          <Field label="Period to">
            <Input type="date" min={f.from} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
          </Field>
        </div>
        <Field label="Amount (AED, optional)">
          <Input type="number" min={0} step="0.01" value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} placeholder="Everything available" />
        </Field>
      </ActionDialog>

      <ActionDialog
        open={dialog?.kind === 'pay'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={`Mark ${dialog?.kind === 'pay' ? dialog.payout.payoutNo : ''} as paid`}
        description="Posts the payout: clears what is owed to the landlord and reduces the bank account."
        confirmLabel="Mark paid"
        onConfirm={async () => {
          if (dialog?.kind !== 'pay') return false;
          if (!f.date || f.date > lookups.today) {
            toast.error('Choose a payment date that is not in the future');
            return false;
          }
          const r = await attempt(
            async () =>
              landlordPayoutApi.markPaid({ payoutId: dialog.payout.id, payoutDate: f.date, paymentMethod: f.method, reference: f.reference.trim() || undefined, paidFromAccountId: accountId || undefined, ...(await resolvePaymentDetails(f.method, details)) }),
            'Payout recorded'
          );
          if (!r) return false;
          refresh();
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Date">
            <Input type="date" max={lookups.today} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          </Field>
          <Field label="Method">
            <NativeSelect value={f.method} onChange={(v) => setF({ ...f, method: v })} options={PAYMENT_METHODS.filter((m) => m !== 'OTHER')} />
          </Field>
        </div>
        <Field label="Reference">
          <Input maxLength={100} value={f.reference} onChange={(e) => setF({ ...f, reference: e.target.value })} />
        </Field>
        {cashAccounts.length > 0 && (
          <Field label="Paid from account">
            <NativeSelect value={accountId} onChange={setAccountId} options={cashAccounts} placeholder="Default for the method" />
          </Field>
        )}
        <PaymentDetailFields method={f.method} value={details} onChange={setDetails} />
      </ActionDialog>

      <ActionDialog
        open={dialog?.kind === 'void'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={`Void ${dialog?.kind === 'void' ? dialog.payout.payoutNo : ''}`}
        description="A paid payout is reversed in the books."
        reasonLabel="Reason"
        reasonRequired
        destructive
        confirmLabel="Void payout"
        onConfirm={async (reason) => {
          if (dialog?.kind !== 'void') return false;
          const r = await attempt(() => landlordPayoutApi.void(dialog.payout.id, reason), 'Payout voided');
          if (!r) return false;
          refresh();
        }}
      />
    </div>
  );
}

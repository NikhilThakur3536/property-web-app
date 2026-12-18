'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups } from '@/lib/finance/api';
import type { Account, JournalEntry, PartyType } from '@/lib/finance/types';
import { ActionDialog, Field, NativeSelect, amt, attempt, newId } from './ui';
import { usePermissions } from './permissions';

type Line = { key: string; accountCode: string; debit: string; credit: string; buildingId: string; partyType: string; partyId: string; description: string };
const MAX_AMOUNT = 9_999_999_999.99;
const blank = (): Line => ({ key: newId('l'), accountCode: '', debit: '', credit: '', buildingId: '', partyType: '', partyId: '', description: '' });

/** Manual journal (journal/create). Saved as DRAFT, or posted straight away. */
export function ManualJournalDialog({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; onSaved: (j: JournalEntry) => void }) {
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [h, setH] = useState({ date: lookups.today, narration: '', referenceNo: '', voucherType: 'JOURNAL', post: 'DRAFT' });
  const { can } = usePermissions();
  const [lines, setLines] = useState<Line[]>([blank(), blank()]);
  useEffect(() => {
    accountingApi.listAccounts().then(setAccounts).catch(() => setAccounts([]));
  }, []);
  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the form each time the dialog opens
      setH({ date: lookups.today, narration: '', referenceNo: '', voucherType: 'JOURNAL', post: 'DRAFT' });
      setLines([blank(), blank()]);
    }
  }, [open]);

  const [tried, setTried] = useState(false);
  useEffect(() => {
    if (open) setTried(false);
  }, [open]);
  const postable = accounts.filter((a) => a.isPostingAllowed && a.isActive);
  const dr = lines.reduce((a, l) => a + Number(l.debit || 0), 0);
  const cr = lines.reduce((a, l) => a + Number(l.credit || 0), 0);
  const balanced = dr > 0 && Math.abs(dr - cr) < 0.005;
  const setL = (k: string, p: Partial<Line>) => setLines((ls) => ls.map((l) => (l.key === k ? { ...l, ...p } : l)));

  return (
    <ActionDialog
      wide
      open={open}
      onOpenChange={onOpenChange}
      title="New manual journal"
      description="For bank charges, accruals, capital and corrections. Automatic entries from rent, bills and payments cannot be edited here."
      confirmLabel={h.post === 'POSTED' ? 'Save & post' : 'Save draft'}
      onConfirm={async () => {
        setTried(true);
        if (!h.date) {
          toast.error('Date is required');
          return false;
        }
        if (!h.narration.trim()) {
          toast.error('Narration is required');
          return false;
        }
        if (h.narration.trim().length > 255) {
          toast.error('Narration must be 255 characters or fewer');
          return false;
        }
        if (lines.some((l) => Number(l.debit) < 0 || Number(l.credit) < 0)) {
          toast.error('Amounts must be greater than 0');
          return false;
        }
        if (lines.some((l) => Number(l.debit) > MAX_AMOUNT || Number(l.credit) > MAX_AMOUNT)) {
          toast.error('Amount is too large');
          return false;
        }
        if (lines.some((l) => l.accountCode && Number(l.debit) > 0 && Number(l.credit) > 0)) {
          toast.error('A line can be a debit or a credit, not both');
          return false;
        }
        if (lines.filter((l) => l.accountCode && (Number(l.debit) > 0 || Number(l.credit) > 0)).length < 2) {
          toast.error('A journal needs at least two lines with an account and an amount');
          return false;
        }
        if (!balanced) {
          toast.error(`Journal is not balanced: debits ${amt(dr)} and credits ${amt(cr)} differ by ${amt(Math.abs(dr - cr))}`);
          return false;
        }
        const used = lines.filter((l) => l.accountCode && (Number(l.debit) || Number(l.credit)));
        if (used.some((l) => l.partyType && !l.partyId)) {
          toast.error('Pick the party, or clear the party type');
          return false;
        }
        const j = await attempt(
          () =>
            accountingApi.createJournal(
              {
                voucherType: h.voucherType as 'JOURNAL' | 'CONTRA',
                transactionDate: h.date,
                narration: h.narration.trim(),
                referenceNo: h.referenceNo || undefined,
                lines: used.map((l) => ({
                  accountCode: l.accountCode,
                  debit: Number(l.debit || 0) || undefined,
                  credit: Number(l.credit || 0) || undefined,
                  buildingId: l.buildingId || null,
                  partyType: (l.partyType || null) as PartyType | null,
                  partyId: l.partyId || null,
                  description: l.description || undefined,
                })),
              },
              h.post === 'POSTED'
            ),
          h.post === 'POSTED' ? 'Journal posted' : 'Draft saved'
        );
        if (!j) return false;
        onSaved(j);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Date" required error={tried && !h.date ? 'Date is required' : undefined}>
          <Input type="date" value={h.date} onChange={(e) => setH({ ...h, date: e.target.value })} />
        </Field>
        <Field label="Narration" required error={tried && !h.narration.trim() ? 'Narration is required' : undefined} className="sm:col-span-2">
          <Input maxLength={255} value={h.narration} onChange={(e) => setH({ ...h, narration: e.target.value })} placeholder="e.g. Bank charges - November" />
        </Field>
        <Field label="Reference">
          <Input value={h.referenceNo} onChange={(e) => setH({ ...h, referenceNo: e.target.value })} />
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="Voucher type">
          <NativeSelect value={h.voucherType} onChange={(v) => setH({ ...h, voucherType: v })} options={[{ value: 'JOURNAL', label: 'Journal' }, { value: 'CONTRA', label: 'Contra (cash ↔ bank)' }]} />
        </Field>
      </div>
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead className="min-w-52">Account</TableHead>
              <TableHead className="min-w-36">Building</TableHead>
              <TableHead className="min-w-28">Party type</TableHead>
              <TableHead className="min-w-40">Party</TableHead>
              <TableHead className="w-28">Debit</TableHead>
              <TableHead className="w-28">Credit</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((l) => (
              <TableRow key={l.key}>
                <TableCell>
                  <NativeSelect value={l.accountCode} onChange={(v) => setL(l.key, { accountCode: v })} options={postable.map((a) => ({ value: a.code, label: a.name }))} placeholder="Account" />
                </TableCell>
                <TableCell>
                  <NativeSelect value={l.buildingId} onChange={(v) => setL(l.key, { buildingId: v })} options={lookups.buildings.map((b) => ({ value: b.id, label: b.name }))} placeholder="—" />
                </TableCell>
                <TableCell>
                  <NativeSelect value={l.partyType} onChange={(v) => setL(l.key, { partyType: v, partyId: '' })} options={['TENANT', 'LANDLORD', 'VENDOR']} placeholder="—" />
                </TableCell>
                <TableCell>
                  <NativeSelect value={l.partyId} disabled={!l.partyType} onChange={(v) => setL(l.key, { partyId: v })} options={l.partyType ? lookups.partyOptions(l.partyType as PartyType) : []} placeholder="—" />
                </TableCell>
                <TableCell>
                  <Input type="number" min={0} step="0.01" className="text-right" value={l.debit} onChange={(e) => setL(l.key, { debit: e.target.value, credit: e.target.value ? '' : l.credit })} />
                </TableCell>
                <TableCell>
                  <Input type="number" min={0} step="0.01" className="text-right" value={l.credit} onChange={(e) => setL(l.key, { credit: e.target.value, debit: e.target.value ? '' : l.debit })} />
                </TableCell>
                <TableCell>
                  <Button size="icon" variant="ghost" disabled={lines.length <= 2} onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))} aria-label="Delete" title="Delete">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={4} className={`text-right ${balanced ? 'text-emerald-700' : 'text-red-600'}`}>
                {balanced ? 'Balanced' : `Not balanced: difference ${amt(Math.abs(dr - cr))} (debits must equal credits)`}
              </TableCell>
              <TableCell className="text-right tabular-nums">{amt(dr)}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(cr)}</TableCell>
              <TableCell />
            </TableRow>
          </TableFooter>
        </Table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button size="sm" variant="outline" onClick={() => setLines((l) => [...l, blank()])}>
          <Plus className="h-4 w-4 mr-1" /> Add line
        </Button>
        <div className="w-48">
          <NativeSelect value={h.post} onChange={(v) => setH({ ...h, post: v })} options={can('JOURNAL', 'APPROVE') ? [{ value: 'DRAFT', label: 'Save as draft' }, { value: 'POSTED', label: 'Post now' }] : [{ value: 'DRAFT', label: 'Save as draft' }]} />
        </div>
      </div>
    </ActionDialog>
  );
}

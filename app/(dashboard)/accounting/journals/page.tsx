'use client';

import { useMemo, useState } from 'react';
import { Plus, Search, Send, Trash2, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups } from '@/lib/finance/api';
import { ActionDialog, BuildingSelect, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Pager, Panel, RowLink, TableSkeleton, amt, attempt, fmtDate, humanize, useQuery } from '@/components/finance/ui';
import { usePermissions } from '@/components/finance/permissions';
import { ManualJournalDialog } from '@/components/finance/journal-form';

const PER_PAGE = 15;
const TYPES = ['JOURNAL', 'SALES_INVOICE', 'RECEIPT', 'PAYMENT', 'CREDIT_NOTE', 'PURCHASE', 'DEPOSIT', 'CONTRA', 'OPENING', 'YEAR_END'];
type BulkResult = { okCount: number; failedCount: number; results: { id: string; ok: boolean; message?: string }[] };
const bulkToast = (r: BulkResult, verb: string) => {
  if (r.okCount) toast.success(`${r.okCount} journal(s) ${verb}`);
  const bad = r.results.find((x) => !x.ok);
  if (r.failedCount) toast.error(`${r.failedCount} not ${verb}${bad?.message ? `: ${bad.message}` : ''}`);
};

export default function JournalsPage() {
  const [f, setF] = useState({ status: '', type: '', entryType: '', buildingId: '', from: '', to: '', search: '' });
  // filters run on the server; the search box filters what was loaded
  const { data, setData, loading, reload } = useQuery(
    () => accountingApi.listJournals({ journalStatus: f.status || undefined, voucherType: f.type || undefined, entryType: f.entryType || undefined, buildingId: f.buildingId || undefined, dateFrom: f.from || undefined, dateTo: f.to || undefined }),
    [f.status, f.type, f.entryType, f.buildingId, f.from, f.to]
  );
  const { can } = usePermissions();
  const [reverseDate, setReverseDate] = useState(lookups.today);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [dialog, setDialog] = useState<'new' | 'post' | 'reverse' | 'delete' | null>(null);

  const rows = useMemo(
    () =>
      (data ?? []).filter((j) => !f.search || `${j.voucherNo} ${j.narration} ${j.referenceNo ?? ''}`.toLowerCase().includes(f.search.toLowerCase())),
    [data, f.search]
  );
  const pageRows = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const set = (k: keyof typeof f) => (v: string) => {
    setF((p) => ({ ...p, [k]: v }));
    setPage(1);
  };
  const sel = (data ?? []).filter((j) => selected.includes(j.id));
  const toPost = sel.filter((j) => j.journalStatus === 'DRAFT');
  const toReverse = sel.filter((j) => j.journalStatus === 'POSTED' && j.entryType === 'MANUAL' && !j.reversalOfId);
  const done = () => {
    setSelected([]);
    reload();
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Journals"
        subtitle="Every accounting entry. System entries come from rent, bills and payments; manual entries are yours."
        actions={
          can('JOURNAL', 'CREATE') && (
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('new')}>
              <Plus className="h-4 w-4 mr-1" /> Manual journal
            </Button>
          )
        }
      />
      <Panel>
        <div className="space-y-4 pt-2">
          <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-7">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input className="pl-9" placeholder="Voucher, narration, reference" value={f.search} onChange={(e) => set('search')(e.target.value)} />
            </div>
            <NativeSelect value={f.status} onChange={set('status')} options={['DRAFT', 'POSTED', 'REVERSED']} placeholder="All statuses" />
            <NativeSelect value={f.type} onChange={set('type')} options={TYPES} placeholder="All voucher types" />
            <NativeSelect value={f.entryType} onChange={set('entryType')} options={['SYSTEM', 'MANUAL']} placeholder="System & manual" />
            <Input type="date" aria-label="From date" title="From" value={f.from} onChange={(e) => set('from')(e.target.value)} />
            <Input type="date" aria-label="To date" title="To" value={f.to} onChange={(e) => set('to')(e.target.value)} />
          </div>
          <div className="flex">
            <BuildingSelect value={f.buildingId} onChange={set('buildingId')} />
          </div>
          {selected.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 px-4 py-2 text-sm">
              <span>
                {selected.length} selected · {toPost.length} draft · {toReverse.length} reversible
              </span>
              <div className="flex gap-2">
                {can('JOURNAL', 'APPROVE') && (
                  <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" disabled={!toPost.length} onClick={() => setDialog('post')}>
                    <Send className="h-4 w-4 mr-1" /> Post
                  </Button>
                )}
                {can('JOURNAL', 'REVERSE') && (
                  <Button size="sm" variant="outline" disabled={!toReverse.length} onClick={() => setDialog('reverse')}>
                    <Undo2 className="h-4 w-4 mr-1" /> Reverse
                  </Button>
                )}
                {can('JOURNAL', 'DELETE') && (
                  <Button size="sm" variant="outline" className="text-red-600" disabled={!toPost.length} onClick={() => setDialog('delete')}>
                    <Trash2 className="h-4 w-4 mr-1" /> Delete drafts
                  </Button>
                )}
              </div>
            </div>
          )}
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead className="w-8">
                  <input type="checkbox" aria-label="Select all journals" checked={pageRows.length > 0 && pageRows.every((r) => selected.includes(r.id))} onChange={(e) => setSelected(e.target.checked ? pageRows.map((r) => r.id) : [])} />
                </TableHead>
                <TableHead>Voucher</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Narration</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Amount (AED)</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeleton cols={9} />
              ) : pageRows.length === 0 ? (
                <EmptyRow cols={9} text={f.search ? "No journals match your search." : "No journals found."} />
              ) : (
                pageRows.map((j) => (
                  <TableRow key={j.id}>
                    <TableCell>
                      <input type="checkbox" aria-label="Select journal row" checked={selected.includes(j.id)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, j.id] : s.filter((x) => x !== j.id)))} />
                    </TableCell>
                    <TableCell>
                      <RowLink href={`/accounting/journals/${j.id}`}>{j.voucherNo && j.voucherNo !== '-' ? j.voucherNo : 'Draft'}</RowLink>
                      {j.referenceNo && <div className="text-xs text-muted-foreground">{j.referenceNo}</div>}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDate(j.postingDate)}</TableCell>
                    <TableCell className="max-w-80 whitespace-normal break-words">
                      <span className="line-clamp-2">{j.narration}</span>
                      {j.buildingId && <div className="text-xs text-muted-foreground">{lookups.buildingName(j.buildingId)}</div>}
                    </TableCell>
                    <TableCell>{humanize(j.voucherType)}</TableCell>
                    <TableCell>
                      <FinBadge status={j.entryType} />
                      {j.eventCode && <div className="font-mono text-[10px] text-muted-foreground mt-0.5">{j.eventCode}</div>}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{amt(j.totalDebit)}</TableCell>
                    <TableCell>
                      <FinBadge status={j.journalStatus} />
                    </TableCell>
                    <TableCell>
                      {j.journalStatus === 'DRAFT' && (
                        <Button size="icon" variant="ghost" className="text-red-600" aria-label={`Delete draft ${j.narration}`} title="Delete draft" onClick={() => { setSelected([j.id]); setDialog('delete'); }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
          <Pager page={page} total={rows.length} perPage={PER_PAGE} onChange={setPage} />
        </div>
      </Panel>
      <ManualJournalDialog open={dialog === 'new'} onOpenChange={(o) => !o && setDialog(null)} onSaved={(j) => setData((d) => [j, ...(d ?? [])])} />
      <ActionDialog
        open={dialog === 'post'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={`Post ${toPost.length} draft journal(s)`}
        description="Each gets a voucher number and is written to the general ledger."
        confirmLabel="Post"
        onConfirm={async () => {
          const r = await attempt(() => accountingApi.bulkPost(toPost.map((j) => j.id)));
          if (!r) return false;
          bulkToast(r, 'posted');
          done();
        }}
      />
      <ActionDialog
        open={dialog === 'delete'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={`Delete ${toPost.length} draft journal(s)`}
        description="Only drafts can be deleted. Posted journals are reversed instead."
        destructive
        confirmLabel="Delete"
        onConfirm={async () => {
          const r = await attempt(() => accountingApi.bulkDelete(toPost.map((j) => j.id)));
          if (!r) return false;
          bulkToast(r, 'deleted');
          done();
        }}
      />
      <ActionDialog
        open={dialog === 'reverse'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={`Reverse ${toReverse.length} journal(s)`}
        description="A mirror entry is posted for each on the date below. The originals stay in the ledger and are marked reversed."
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Reverse"
        onConfirm={async (reason) => {
          const r = await attempt(() => accountingApi.bulkReverse(toReverse.map((j) => j.id), reverseDate, reason));
          if (!r) return false;
          bulkToast(r, 'reversed');
          done();
        }}
      >
        <Field label="Reversal date">
          <Input type="date" value={reverseDate} onChange={(e) => setReverseDate(e.target.value)} />
        </Field>
      </ActionDialog>
    </div>
  );
}

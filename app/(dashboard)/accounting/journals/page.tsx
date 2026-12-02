'use client';

import { useMemo, useState } from 'react';
import { Plus, Search, Send, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups } from '@/lib/finance/api';
import { ActionDialog, BuildingSelect, DemoNotice, EmptyRow, FinBadge, NativeSelect, PageHeader, Pager, Panel, RowLink, TableSkeleton, amt, fmtDate, humanize, useQuery } from '@/components/finance/ui';
import { ManualJournalDialog } from '@/components/finance/journal-form';

const PER_PAGE = 15;
const TYPES = ['JOURNAL', 'SALES_INVOICE', 'RECEIPT', 'PAYMENT', 'PURCHASE', 'DEPOSIT', 'CONTRA', 'OPENING'];

export default function JournalsPage() {
  const { data, setData, loading } = useQuery(() => accountingApi.listJournals());
  const [f, setF] = useState({ status: '', type: '', entryType: '', buildingId: '', from: '', to: '', search: '' });
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string[]>([]);
  const [dialog, setDialog] = useState<'new' | 'post' | 'reverse' | null>(null);

  const rows = useMemo(
    () =>
      (data ?? []).filter(
        (j) =>
          (!f.status || j.journalStatus === f.status) &&
          (!f.type || j.voucherType === f.type) &&
          (!f.entryType || j.entryType === f.entryType) &&
          (!f.buildingId || j.buildingId === f.buildingId || j.lines.some((l) => l.buildingId === f.buildingId)) &&
          (!f.from || j.postingDate >= f.from) &&
          (!f.to || j.postingDate <= f.to) &&
          (!f.search || `${j.voucherNo} ${j.narration} ${j.referenceNo ?? ''}`.toLowerCase().includes(f.search.toLowerCase()))
      ),
    [data, f]
  );
  const pageRows = rows.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const set = (k: keyof typeof f) => (v: string) => {
    setF((p) => ({ ...p, [k]: v }));
    setPage(1);
  };
  const sel = (data ?? []).filter((j) => selected.includes(j.id));
  const toPost = sel.filter((j) => j.journalStatus === 'DRAFT');
  const toReverse = sel.filter((j) => j.journalStatus === 'POSTED' && j.entryType === 'MANUAL' && !j.reversalOfId);

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Journals"
        subtitle="Every accounting entry. System entries come from rent, bills and payments; manual entries are yours."
        actions={
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('new')}>
            <Plus className="h-4 w-4 mr-1" /> Manual journal
          </Button>
        }
      />
      <DemoNotice />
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
            <Input type="date" title="From" value={f.from} onChange={(e) => set('from')(e.target.value)} />
            <Input type="date" title="To" value={f.to} onChange={(e) => set('to')(e.target.value)} />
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
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" disabled={!toPost.length} onClick={() => setDialog('post')}>
                  <Send className="h-4 w-4 mr-1" /> Post
                </Button>
                <Button size="sm" variant="outline" disabled={!toReverse.length} onClick={() => setDialog('reverse')}>
                  <Undo2 className="h-4 w-4 mr-1" /> Reverse
                </Button>
              </div>
            </div>
          )}
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead className="w-8">
                  <input type="checkbox" checked={pageRows.length > 0 && pageRows.every((r) => selected.includes(r.id))} onChange={(e) => setSelected(e.target.checked ? pageRows.map((r) => r.id) : [])} />
                </TableHead>
                <TableHead>Voucher</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Narration</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Source</TableHead>
                <TableHead className="text-right">Amount (AED)</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeleton cols={8} />
              ) : pageRows.length === 0 ? (
                <EmptyRow cols={8} />
              ) : (
                pageRows.map((j) => (
                  <TableRow key={j.id}>
                    <TableCell>
                      <input type="checkbox" checked={selected.includes(j.id)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, j.id] : s.filter((x) => x !== j.id)))} />
                    </TableCell>
                    <TableCell>
                      <RowLink href={`/accounting/journals/${j.id}`}>{j.voucherNo}</RowLink>
                      {j.referenceNo && <div className="text-xs text-muted-foreground">{j.referenceNo}</div>}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">{fmtDate(j.postingDate)}</TableCell>
                    <TableCell className="max-w-80">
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
        description="Each gets a voucher number and is written to the general ledger. Entries in a closed month post to the first open month."
        confirmLabel="Post"
        onConfirm={() => {
          const ids = toPost.map((j) => j.id);
          setData((d) => (d ?? []).map((j, i) => (ids.includes(j.id) ? { ...j, journalStatus: 'POSTED', voucherNo: `JV/2026/${String(900 + i).padStart(5, '0')}` } : j)));
          setSelected([]);
          toast.success(`${ids.length} journal(s) posted`);
        }}
      />
      <ActionDialog
        open={dialog === 'reverse'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={`Reverse ${toReverse.length} journal(s)`}
        description="A mirror entry is posted for each. The originals stay in the ledger and are marked reversed."
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Reverse"
        onConfirm={() => {
          const ids = toReverse.map((j) => j.id);
          setData((d) => (d ?? []).map((j) => (ids.includes(j.id) ? { ...j, journalStatus: 'REVERSED' } : j)));
          setSelected([]);
          toast.success(`${ids.length} journal(s) reversed`);
        }}
      />
    </div>
  );
}

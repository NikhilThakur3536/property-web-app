'use client';

import { useMemo, useState } from 'react';
import { AlertTriangle, Eye, Plus, Send, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups } from '@/lib/finance/api';
import { warningCode, type OpeningLine, type OpeningPreview } from '@/lib/finance/reports';
import type { PartyType } from '@/lib/finance/types';
import { ActionDialog, BuildingSelect, EmptyRow, FinBadge, NativeSelect, PageHeader, Panel, amt, attempt, fmtDate, humanize, useQuery } from '@/components/finance/ui';
import { usePermissions } from '@/components/finance/permissions';

type Row = { key: string; accountId: string; debit: string; credit: string; partyType: string; partyId: string; buildingId: string; description: string };

const toRow = (l: OpeningLine, i: number): Row => ({
  key: `l${i}-${Math.random().toString(36).slice(2, 6)}`,
  accountId: l.accountId,
  debit: l.debit && Number(l.debit) ? String(l.debit) : '',
  credit: l.credit && Number(l.credit) ? String(l.credit) : '',
  partyType: l.partyType ?? '',
  partyId: l.partyId ?? '',
  buildingId: l.buildingId ?? '',
  description: l.description ?? '',
});
const toLine = (r: Row): OpeningLine => ({
  accountId: r.accountId,
  debit: Number(r.debit) > 0 ? Number(r.debit).toFixed(2) : null,
  credit: Number(r.credit) > 0 ? Number(r.credit).toFixed(2) : null,
  partyType: (r.partyType || null) as PartyType | null,
  partyId: r.partyId || null,
  buildingId: r.buildingId || null,
  description: r.description || null,
});
const blankRow = (): Row => toRow({ accountId: '' }, Date.now());

const WARNING_TEXT: Record<string, string> = {
  DEPOSITS_CHANGED_SINCE_POSTED: 'Held deposits changed since the opening was posted. Tick "Refresh deposits" to post the difference.',
  OPENING_ACCOUNT_DERIVED: 'A line uses an account the opening fills from your records (tenant receivable, customer advance, security deposit or opening equity). Remove it; it will be refused on post.',
};

export default function OpeningBalancesPage() {
  const { can, domainWide, ready } = usePermissions();
  const allowed = can('JOURNAL', 'APPROVE') && domainWide;
  const { data: state, loading, reload } = useQuery(() => (allowed ? accountingApi.getOpening() : Promise.resolve(null)), [allowed]);
  const { data: accounts } = useQuery(() => accountingApi.listAccounts());
  const [rows, setRows] = useState<Row[] | null>(null);
  const [preview, setPreview] = useState<OpeningPreview | null>(null);
  const [previewing, setPreviewing] = useState(false);
  const [posting, setPosting] = useState(false);
  const [refreshDeposits, setRefreshDeposits] = useState(false);

  // edits start from the lines as last posted
  const lines = rows ?? (state?.manualLines ?? []).map(toRow);
  const edit = (next: Row[]) => {
    setRows(next);
    setPreview(null);
  };
  const setRow = (key: string, p: Partial<Row>) => edit(lines.map((r) => (r.key === key ? { ...r, ...p } : r)));

  const balanceSheet = useMemo(() => (accounts ?? []).filter((a) => a.isPostingAllowed && a.isActive && ['ASSET', 'LIABILITY', 'EQUITY'].includes(a.type)), [accounts]);
  const totalDr = lines.reduce((s, r) => s + (Number(r.debit) || 0), 0);
  const totalCr = lines.reduce((s, r) => s + (Number(r.credit) || 0), 0);
  const depositsChanged = !!preview?.warnings.some((w) => warningCode(w) === 'DEPOSITS_CHANGED_SINCE_POSTED');

  const validate = () => {
    for (const [i, r] of lines.entries()) {
      if (!r.accountId) return toast.error(`Line ${i + 1}: choose an account`), false;
      if ((Number(r.debit) > 0) === (Number(r.credit) > 0)) return toast.error(`Line ${i + 1}: enter either a debit or a credit`), false;
      if (r.partyType && !r.partyId) return toast.error(`Line ${i + 1}: choose the ${r.partyType.toLowerCase()}`), false;
    }
    return true;
  };
  const runPreview = async () => {
    if (!validate()) return;
    setPreviewing(true);
    const r = await attempt(() => accountingApi.previewOpening(lines.map(toLine), { refreshDeposits }));
    setPreviewing(false);
    if (r !== false) setPreview(r);
  };

  if (ready && !allowed)
    return (
      <div className="space-y-4 p-4 sm:p-5">
        <PageHeader title="Opening balances" />
        <p className="rounded-lg border bg-white p-6 text-sm text-muted-foreground">Opening balances need journal approval rights for the whole domain.</p>
      </div>
    );

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Opening balances"
        subtitle={state?.goLiveDate ? `Balances at the go-live date, ${fmtDate(state.goLiveDate)}` : 'Balances at the go-live date'}
        actions={
          <>
            <Button variant="outline" disabled={previewing || loading} onClick={runPreview}>
              <Eye className="h-4 w-4 mr-1" /> {previewing ? 'Checking…' : 'Preview'}
            </Button>
            <Button className="bg-emerald-600 hover:bg-emerald-700" disabled={!preview || posting} onClick={() => setPosting(true)} title={!preview ? 'Preview first' : undefined}>
              <Send className="h-4 w-4 mr-1" /> Post opening
            </Button>
          </>
        }
      />
      <p className="text-sm text-muted-foreground">
        Tenant dues, advances and held deposits are worked out from your records. Add the rest yourself below, for example cash in hand, bank balances and money owed to landlords. The difference goes to opening equity for each building. Posting again only writes what changed.
      </p>

      {loading && !state ? (
        <Skeleton className="h-48 w-full" />
      ) : (
        <>
          <Panel title="What is posted now">
            <Table>
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead>Section</TableHead>
                  <TableHead>Building</TableHead>
                  <TableHead>Revision</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Lines</TableHead>
                  <TableHead className="text-right">Debit</TableHead>
                  <TableHead className="text-right">Credit</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!state?.streams.length ? (
                  <EmptyRow cols={7} text="Nothing posted yet." />
                ) : (
                  state.streams.map((s, i) => (
                    <TableRow key={`${s.section}-${s.buildingId}-${i}`}>
                      <TableCell className="font-medium">{humanize(s.section)}</TableCell>
                      <TableCell>{s.buildingId ? lookups.buildingName(s.buildingId) : '—'}</TableCell>
                      <TableCell>
                        {s.revision ?? '—'} <span className="text-xs text-muted-foreground">{s.eventCode === 'OPENING_BALANCE_ADJUSTED' ? 'adjusted' : ''}</span>
                      </TableCell>
                      <TableCell>{s.postStatus ? <FinBadge status={s.postStatus} /> : '—'}</TableCell>
                      <TableCell className="text-right tabular-nums">{s.lineCount ?? '—'}</TableCell>
                      <TableCell className="text-right tabular-nums">{amt(Number(s.debitTotal ?? 0))}</TableCell>
                      <TableCell className="text-right tabular-nums">{amt(Number(s.creditTotal ?? 0))}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </Panel>

          <Panel
            title="Your opening lines"
            actions={
              <Button size="sm" variant="outline" onClick={() => edit([...lines, blankRow()])}>
                <Plus className="h-4 w-4 mr-1" /> Add line
              </Button>
            }
          >
            <p className="mb-3 text-xs text-muted-foreground">Balance-sheet accounts only. Landlord, supplier and similar control accounts need the party. Removing every line and posting clears the lines you posted before.</p>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-gray-100">
                  <TableRow>
                    <TableHead className="min-w-56">Account</TableHead>
                    <TableHead className="w-32 text-right">Debit</TableHead>
                    <TableHead className="w-32 text-right">Credit</TableHead>
                    <TableHead className="min-w-64">Party</TableHead>
                    <TableHead className="min-w-44">Building</TableHead>
                    <TableHead className="min-w-48">Description</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {!lines.length ? (
                    <EmptyRow cols={7} text="No lines. Add cash, bank and other balances you carry into the system." />
                  ) : (
                    lines.map((r) => (
                      <TableRow key={r.key}>
                        <TableCell>
                          <NativeSelect value={r.accountId} onChange={(v) => setRow(r.key, { accountId: v })} options={balanceSheet.map((a) => ({ value: a.id, label: a.name }))} placeholder="Select" />
                        </TableCell>
                        <TableCell>
                          <Input type="number" min="0" step="0.01" className="text-right" value={r.debit} onChange={(e) => setRow(r.key, { debit: e.target.value, credit: e.target.value ? '' : r.credit })} />
                        </TableCell>
                        <TableCell>
                          <Input type="number" min="0" step="0.01" className="text-right" value={r.credit} onChange={(e) => setRow(r.key, { credit: e.target.value, debit: e.target.value ? '' : r.debit })} />
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <NativeSelect
                              value={r.partyType}
                              onChange={(v) => setRow(r.key, { partyType: v, partyId: '' })}
                              options={[
                                { value: 'TENANT', label: 'Tenant' },
                                { value: 'LANDLORD', label: 'Landlord' },
                                { value: 'VENDOR', label: 'Supplier' },
                              ]}
                              placeholder="None"
                              className="w-28"
                            />
                            {r.partyType && <NativeSelect value={r.partyId} onChange={(v) => setRow(r.key, { partyId: v })} options={lookups.partyOptions(r.partyType as PartyType)} placeholder="Select" />}
                          </div>
                        </TableCell>
                        <TableCell>
                          <BuildingSelect value={r.buildingId} onChange={(v) => setRow(r.key, { buildingId: v })} placeholder="None" className="sm:w-full" />
                        </TableCell>
                        <TableCell>
                          <Input value={r.description} onChange={(e) => setRow(r.key, { description: e.target.value })} />
                        </TableCell>
                        <TableCell>
                          <Button size="icon" variant="ghost" className="text-red-600" onClick={() => edit(lines.filter((x) => x.key !== r.key))} aria-label="Delete" title="Delete">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
                {lines.length > 0 && (
                  <TableFooter>
                    <TableRow>
                      <TableCell>Your lines</TableCell>
                      <TableCell className="text-right tabular-nums">{amt(totalDr)}</TableCell>
                      <TableCell className="text-right tabular-nums">{amt(totalCr)}</TableCell>
                      <TableCell colSpan={4} className="text-xs font-normal text-muted-foreground">
                        Need not balance: the difference goes to opening equity.
                      </TableCell>
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            </div>
          </Panel>

          {preview && <PreviewView preview={preview} depositsChanged={depositsChanged} refreshDeposits={refreshDeposits} setRefreshDeposits={(v) => (setRefreshDeposits(v), setPreview(null))} />}
        </>
      )}

      <ActionDialog
        open={posting}
        onOpenChange={setPosting}
        title="Post the opening balances"
        description={`Posts the changes shown in the preview as an opening voucher dated ${state?.goLiveDate ? fmtDate(state.goLiveDate) : 'the go-live date'}. Only the difference from what is already posted is written.`}
        confirmLabel="Post"
        onConfirm={async () => {
          const r = await attempt(() => accountingApi.postOpening(lines.map(toLine), { refreshDeposits }));
          if (r === false) return false;
          const posted = r.posted?.length ?? 0;
          toast.success(posted ? `Posted ${posted} change(s)${r.posted.map((p) => p.voucherNo).filter(Boolean).length ? `: ${r.posted.map((p) => p.voucherNo).filter(Boolean).join(', ')}` : ''}` : 'Nothing changed; nothing was posted');
          setRows(null);
          setPreview(null);
          setRefreshDeposits(false);
          reload();
        }}
      />
    </div>
  );
}

function PreviewView({ preview, depositsChanged, refreshDeposits, setRefreshDeposits }: { preview: OpeningPreview; depositsChanged: boolean; refreshDeposits: boolean; setRefreshDeposits: (v: boolean) => void }) {
  return (
    <Panel title="Preview (nothing written yet)">
      <div className="space-y-5">
        {preview.warnings.length > 0 && (
          <div className="space-y-1 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            {preview.warnings.map((w, i) => {
              const c = warningCode(w);
              return (
                <p key={i} className="flex gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    {WARNING_TEXT[c] ?? (typeof w === 'string' ? humanize(w) : w.message ?? humanize(c))}
                    {typeof w === 'object' && w.accountId ? <span className="text-xs"> ({lookups.accounts.find((a) => a.id === w.accountId)?.code ?? ''})</span> : null}
                  </span>
                </p>
              );
            })}
            {depositsChanged && (
              <label className="mt-2 flex items-center gap-2 font-medium">
                <input type="checkbox" checked={refreshDeposits} onChange={(e) => setRefreshDeposits(e.target.checked)} /> Refresh deposits (then preview again)
              </label>
            )}
          </div>
        )}
        <Block title="By section and building" rows={preview.sections} />
        <Block title="What posting would write" rows={preview.changes} empty="No changes: posting now would write nothing." />
        {preview.balancingEquity != null && <Block title="Opening equity per building" rows={Array.isArray(preview.balancingEquity) ? preview.balancingEquity : [preview.balancingEquity]} />}
        <Block title="Ledger vs documents" rows={preview.booksCheck} empty="Every party's ledger matches their invoices and deposits." />
      </div>
    </Panel>
  );
}

const colTitle = (k: string) => humanize(k.replace(/Id$/, '').replace(/([a-z0-9])([A-Z])/g, '$1_$2'));

/** Renders a list of flat objects as a table: amounts right-aligned, ids shown as names. */
function Block({ title, rows, empty }: { title: string; rows: unknown; empty?: string }) {
  const list = (Array.isArray(rows) ? rows : rows && typeof rows === 'object' ? Object.entries(rows).map(([k, v]) => (v && typeof v === 'object' ? { key: k, ...(v as object) } : { key: k, value: v })) : []) as Record<string, unknown>[];
  if (!list.length) return empty ? <p className="text-sm text-muted-foreground">{empty}</p> : null;
  const cols = [...new Set(list.flatMap((r) => Object.keys(r).filter((k) => r[k] === null || typeof r[k] !== 'object')))];
  const isAmount = (k: string) => /total|debit|credit|amount|balance|equity|difference|posted|derived|ledger|documents/i.test(k) && !/count|id$/i.test(k);
  const show = (k: string, v: unknown) => {
    if (v == null || v === '') return '—';
    if (k === 'buildingId') return lookups.buildingName(String(v));
    if (k === 'partyId') return lookups.personById(String(v))?.name ?? lookups.vendorName(String(v));
    if (k === 'accountId') return lookups.accounts.find((a) => a.id === v)?.name ?? String(v).slice(0, 8);
    if (typeof v === 'boolean') return v ? 'Yes' : 'No';
    if (isAmount(k) && !Number.isNaN(Number(v))) return amt(Number(v));
    return typeof v === 'string' && /^[A-Z_]+$/.test(v) ? humanize(v) : String(v);
  };
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              {cols.map((c) => (
                <TableHead key={c} className={isAmount(c) ? 'text-right' : ''}>
                  {colTitle(c)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {list.map((r, i) => (
              <TableRow key={i}>
                {cols.map((c) => (
                  <TableCell key={c} className={isAmount(c) ? 'text-right tabular-nums' : ''}>
                    {show(c, r[c])}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

'use client';

import { Fragment, useState } from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups, reportsApi } from '@/lib/finance/api';
import type { GeneralLedger, TreeSection } from '@/lib/finance/reports';
import type { PartyType } from '@/lib/finance/types';
import { BuildingSelect, EmptyRow, NativeSelect, PageHeader, Panel, RowLink, TableSkeleton, amt, attempt, fmtDate, humanize, useQuery } from '@/components/finance/ui';
import { DateRange, ExportButtons, RawFallback, monthStart, yearStart } from '@/components/finance/report-ui';
import { Statement } from '@/components/finance/statement';
import { usePermissions } from '@/components/finance/permissions';

const blank = (v: number) => (Math.abs(v) < 0.005 ? '' : amt(v));

export default function AccountingReportsPage() {
  const { can, domainWide, ready } = usePermissions();
  if (ready && !can('ACCOUNTING_REPORT')) {
    return (
      <div className="space-y-4 p-4 sm:p-5">
        <PageHeader title="Accounting reports" />
        <p className="rounded-lg border bg-white p-6 text-sm text-muted-foreground">Your role cannot see accounting reports. Ask the owner to give it Accounting report access.</p>
      </div>
    );
  }
  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader title="Accounting reports" subtitle="Live from the ledger. Every report downloads as CSV or Excel with the filters you set." />
      <Tabs defaultValue={domainWide ? 'tb' : 'pl'}>
        <TabsList className="flex-wrap h-auto">
          {domainWide && <TabsTrigger value="tb">Trial balance</TabsTrigger>}
          <TabsTrigger value="gl">General ledger</TabsTrigger>
          <TabsTrigger value="pl">Profit & loss</TabsTrigger>
          {domainWide && <TabsTrigger value="bs">Balance sheet</TabsTrigger>}
          <TabsTrigger value="party">Party statement</TabsTrigger>
          <TabsTrigger value="balances">Party balances</TabsTrigger>
          <TabsTrigger value="aging">Receivables ageing</TabsTrigger>
          {domainWide && <TabsTrigger value="check">Books check</TabsTrigger>}
        </TabsList>
        <TabsContent value="tb" className="pt-4">
          <TrialBalance />
        </TabsContent>
        <TabsContent value="gl" className="pt-4">
          <GeneralLedgerReport />
        </TabsContent>
        <TabsContent value="pl" className="pt-4">
          <ProfitLoss />
        </TabsContent>
        <TabsContent value="bs" className="pt-4">
          <BalanceSheet />
        </TabsContent>
        <TabsContent value="party" className="pt-4">
          <Statement title="Party statement" />
        </TabsContent>
        <TabsContent value="balances" className="pt-4">
          <PartyBalances />
        </TabsContent>
        <TabsContent value="aging" className="pt-4">
          <Aging />
        </TabsContent>
        <TabsContent value="check" className="pt-4">
          <IntegrityCheck />
        </TabsContent>
      </Tabs>
    </div>
  );
}

/* ------------------------------------------------------------------ trial balance */

function TrialBalance() {
  const [range, setRange] = useState({ from: yearStart(lookups.today), to: lookups.today });
  const [rollup, setRollup] = useState(false);
  const [zero, setZero] = useState(false);
  const filter = { dateFrom: range.from, dateTo: range.to, level: rollup ? ('rollup' as const) : ('leaf' as const), includeZero: zero };
  const { data, loading } = useQuery(() => reportsApi.trialBalance(filter), [range.from, range.to, rollup, zero]);
  const rows = data?.rows ?? [];
  const pairs = [
    ['Opening', 'openingDebit', 'openingCredit'],
    ['Movement', 'periodDebit', 'periodCredit'],
    ['Closing', 'closingDebit', 'closingCredit'],
  ] as const;
  return (
    <Panel
      title="Trial balance"
      actions={
        <>
          <DateRange from={range.from} to={range.to} onChange={(from, to) => setRange({ from, to })} />
          <label className="flex items-center gap-1 text-sm">
            <input type="checkbox" checked={rollup} onChange={(e) => setRollup(e.target.checked)} /> Show parent totals
          </label>
          <label className="flex items-center gap-1 text-sm">
            <input type="checkbox" checked={zero} onChange={(e) => setZero(e.target.checked)} /> Include empty
          </label>
          <ExportButtons report="trial-balance" body={filter} />
        </>
      }
    >
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead rowSpan={2}>Account</TableHead>
            {pairs.map(([l]) => (
              <TableHead key={l} colSpan={2} className="text-center border-l">
                {l}
              </TableHead>
            ))}
          </TableRow>
          <TableRow>
            {pairs.flatMap(([l]) => [
              <TableHead key={`${l}d`} className="text-right border-l">
                Debit
              </TableHead>,
              <TableHead key={`${l}c`} className="text-right">
                Credit
              </TableHead>,
            ])}
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={7} />
          ) : !rows.length ? (
            <EmptyRow cols={7} text="No postings in this period." />
          ) : (
            rows.map((r) => (
              <TableRow key={r.key} className={r.isGroup ? 'bg-gray-50 font-medium' : ''}>
                <TableCell style={{ paddingLeft: `${0.75 + r.depth}rem` }}>
                  {r.name} <span className="font-mono text-xs text-muted-foreground">{r.code}</span>
                </TableCell>
                {pairs.flatMap(([l, d, c]) => [
                  <TableCell key={`${l}d`} className="text-right tabular-nums border-l">
                    {blank(r[d])}
                  </TableCell>,
                  <TableCell key={`${l}c`} className="text-right tabular-nums">
                    {blank(r[c])}
                  </TableCell>,
                ])}
              </TableRow>
            ))
          )}
        </TableBody>
        {data && rows.length > 0 && (
          <TableFooter>
            <TableRow>
              <TableCell className={data.balanced ? 'text-emerald-700' : 'text-red-600'}>{data.balanced ? 'Balanced' : 'Does not balance'}</TableCell>
              {pairs.flatMap(([l, d, c]) => [
                <TableCell key={`${l}d`} className="text-right tabular-nums border-l">
                  {amt(data.totals[d])}
                </TableCell>,
                <TableCell key={`${l}c`} className="text-right tabular-nums">
                  {amt(data.totals[c])}
                </TableCell>,
              ])}
            </TableRow>
          </TableFooter>
        )}
      </Table>
      {data && <RawFallback raw={data.raw} empty={!rows.length} />}
    </Panel>
  );
}

/* ------------------------------------------------------------------ general ledger */

function GeneralLedgerReport() {
  const { data: accounts } = useQuery(() => accountingApi.listAccounts());
  const [accountId, setAccountId] = useState('');
  const [range, setRange] = useState({ from: monthStart(lookups.today), to: lookups.today });
  const [buildingId, setBuildingId] = useState('');
  const [pages, setPages] = useState<GeneralLedger[]>([]);
  const [more, setMore] = useState(false);
  const filter = { dateFrom: range.from, dateTo: range.to, accountIds: accountId ? [accountId] : undefined, buildingId: buildingId || undefined };
  const { data, loading } = useQuery(async () => {
    const r = await reportsApi.generalLedger(filter);
    setPages([]);
    return r;
  }, [accountId, range.from, range.to, buildingId]);
  const all = data ? [data, ...pages] : [];
  const last = all[all.length - 1];
  // pages continue the same account blocks: merge lines by account
  const blocks = all.flatMap((p) => p.blocks).reduce<GeneralLedger['blocks']>((acc, b) => {
    const prev = acc.find((x) => x.key === b.key);
    if (prev) prev.lines = [...prev.lines, ...b.lines];
    else acc.push({ ...b, lines: [...b.lines] });
    return acc;
  }, []);
  const loadMore = async () => {
    if (!last?.nextCursor) return;
    setMore(true);
    const r = await attempt(() => reportsApi.generalLedger({ ...filter, cursor: last.nextCursor }));
    if (r) setPages((p) => [...p, r]);
    setMore(false);
  };
  return (
    <Panel
      title="General ledger"
      actions={
        <>
          <NativeSelect
            value={accountId}
            onChange={setAccountId}
            options={(accounts ?? []).filter((a) => a.isPostingAllowed).map((a) => ({ value: a.id, label: `${a.name} (${a.code})` }))}
            placeholder="All accounts"
            className="w-64"
          />
          <DateRange from={range.from} to={range.to} onChange={(from, to) => setRange({ from, to })} />
          <BuildingSelect value={buildingId} onChange={setBuildingId} />
          <ExportButtons report="general-ledger" body={filter} />
        </>
      }
    >
      <p className="mb-3 text-xs text-muted-foreground">Up to 366 days at a time.</p>
      {loading ? (
        <Table>
          <TableBody>
            <TableSkeleton cols={7} />
          </TableBody>
        </Table>
      ) : !blocks.length ? (
        <p className="py-6 text-center text-sm text-muted-foreground">No entries in this period.</p>
      ) : (
        <div className="space-y-6">
          {blocks.map((b) => (
            <Table key={b.key}>
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead colSpan={7} className="text-foreground">
                    {b.name} <span className="font-mono text-xs text-muted-foreground">{b.code}</span>
                  </TableHead>
                </TableRow>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Voucher</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Party / building</TableHead>
                  <TableHead className="text-right">Debit</TableHead>
                  <TableHead className="text-right">Credit</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow className="bg-gray-50">
                  <TableCell colSpan={6}>Opening balance</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(b.openingBalance)}</TableCell>
                </TableRow>
                {b.lines.map((l) => (
                  <TableRow key={l.key}>
                    <TableCell className="whitespace-nowrap">{fmtDate(l.date)}</TableCell>
                    <TableCell>{l.journalId ? <RowLink href={`/accounting/journals/${l.journalId}`}>{l.voucherNo}</RowLink> : l.voucherNo}</TableCell>
                    <TableCell className="max-w-80 whitespace-normal break-words">{l.narration}</TableCell>
                    <TableCell className="text-sm">
                      {l.partyId && <div>{l.partyName ?? lookups.partyName(l.partyType as PartyType, l.partyId)}</div>}
                      {l.buildingId && <div className="text-xs text-muted-foreground">{lookups.buildingName(l.buildingId)}</div>}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{blank(l.debit)}</TableCell>
                    <TableCell className="text-right tabular-nums">{blank(l.credit)}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(l.runningBalance)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={4}>Totals and closing balance (whole range)</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(b.totalDebit)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(b.totalCredit)}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(b.closingBalance)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          ))}
          {last?.nextCursor && (
            <div className="text-center">
              <Button variant="outline" size="sm" disabled={more} onClick={loadMore}>
                {more ? 'Loading…' : 'Load more lines'}
              </Button>
            </div>
          )}
        </div>
      )}
      {data && <RawFallback raw={data.raw} empty={!blocks.length} />}
    </Panel>
  );
}

/* ------------------------------------------------------------------ P&L + balance sheet */

function TreeRows({ section, cols }: { section: TreeSection; cols: { key: string }[] }) {
  return (
    <>
      <TableRow className="bg-gray-50">
        <TableCell colSpan={cols.length + 1} className="font-semibold">
          {section.title}
        </TableCell>
      </TableRow>
      {section.rows.length === 0 ? (
        <TableRow>
          <TableCell colSpan={cols.length + 1} className="pl-8 text-muted-foreground">
            None
          </TableCell>
        </TableRow>
      ) : (
        section.rows.map((r) => (
          <TableRow key={`${section.title}-${r.key}`} className={r.isGroup ? 'font-medium' : ''}>
            <TableCell style={{ paddingLeft: `${1.5 + r.depth}rem` }}>{r.name}</TableCell>
            {cols.map((c) => (
              <TableCell key={c.key} className="text-right tabular-nums">
                {blank(r.values[c.key] ?? 0)}
              </TableCell>
            ))}
          </TableRow>
        ))
      )}
      {Object.keys(section.total).length > 0 && (
        <TableRow>
          <TableCell className="font-medium">Total {section.title.toLowerCase()}</TableCell>
          {cols.map((c) => (
            <TableCell key={c.key} className="text-right tabular-nums font-medium border-t">
              {amt(section.total[c.key] ?? 0)}
            </TableCell>
          ))}
        </TableRow>
      )}
    </>
  );
}

function ProfitLoss() {
  const { domainWide } = usePermissions();
  const [range, setRange] = useState({ from: yearStart(lookups.today), to: lookups.today });
  const [byBuilding, setByBuilding] = useState(!domainWide);
  const filter = { dateFrom: range.from, dateTo: range.to, columns: byBuilding ? ('building' as const) : ('total' as const) };
  const { data, loading } = useQuery(() => reportsApi.profitLoss(filter), [range.from, range.to, byBuilding]);
  const cols = data?.columns ?? [];
  return (
    <Panel
      title="Profit & loss"
      actions={
        <>
          <DateRange from={range.from} to={range.to} onChange={(from, to) => setRange({ from, to })} />
          <label className="flex items-center gap-1 text-sm">
            <input type="checkbox" checked={byBuilding} onChange={(e) => setByBuilding(e.target.checked)} /> One column per building
          </label>
          <ExportButtons report="profit-loss" body={filter} />
        </>
      }
    >
      {loading || !data ? (
        <Table>
          <TableBody>
            <TableSkeleton cols={2} />
          </TableBody>
        </Table>
      ) : (
        <div className="overflow-x-auto">
          <Table className={cols.length > 1 ? '' : 'max-w-2xl'}>
            {cols.length > 1 && (
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead />
                  {cols.map((c) => (
                    <TableHead key={c.key} className="text-right whitespace-nowrap">
                      {c.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
            )}
            <TableBody>
              <TreeRows section={data.revenue} cols={cols} />
              <TreeRows section={data.expense} cols={cols} />
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell className="text-base">Net profit</TableCell>
                {cols.map((c) => {
                  const v = data.netProfit[c.key] ?? 0;
                  return (
                    <TableCell key={c.key} className={`text-right tabular-nums text-base ${v >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>
                      {amt(v)}
                    </TableCell>
                  );
                })}
              </TableRow>
            </TableFooter>
          </Table>
        </div>
      )}
      {data && <RawFallback raw={data.raw} empty={!data.revenue.rows.length && !data.expense.rows.length} />}
    </Panel>
  );
}

function BalanceSheet() {
  const [asOf, setAsOf] = useState(lookups.today);
  const { data, loading } = useQuery(() => reportsApi.balanceSheet(asOf), [asOf]);
  const cols = [{ key: 'TOTAL' }];
  return (
    <Panel
      title="Balance sheet"
      actions={
        <>
          <Input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="w-40" />
          <ExportButtons report="balance-sheet" body={{ asOfDate: asOf }} />
        </>
      }
    >
      {loading || !data ? (
        <Table>
          <TableBody>
            <TableSkeleton cols={2} />
          </TableBody>
        </Table>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Table>
            <TableBody>
              <TreeRows section={data.assets} cols={cols} />
              <TableRow className="bg-gray-100">
                <TableCell className="font-semibold">Total assets</TableCell>
                <TableCell className="text-right tabular-nums font-semibold">{amt(data.totalAssets)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <Table>
            <TableBody>
              <TreeRows section={data.liabilities} cols={cols} />
              <TreeRows section={data.equity} cols={cols} />
              <TableRow className="bg-gray-100">
                <TableCell className="font-semibold">Liabilities + equity</TableCell>
                <TableCell className="text-right tabular-nums font-semibold">{amt(data.totalLiabilities + data.totalEquity)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <p className={`text-sm lg:col-span-2 ${data.balanced ? 'text-emerald-700' : 'text-red-600'}`}>
            {data.balanced ? 'Assets equal liabilities plus equity.' : 'Does not balance. Run the books check.'} Until year-end closing exists, profit shows in equity as current-year and prior-year earnings.
          </p>
        </div>
      )}
      {data && <RawFallback raw={data.raw} empty={!data.assets.rows.length && !data.liabilities.rows.length && !data.equity.rows.length} />}
    </Panel>
  );
}

/* ------------------------------------------------------------------ party balances + ageing */

const PER_PAGE = 50;

function PartyBalances() {
  const [type, setType] = useState<PartyType>('TENANT');
  const [asOf, setAsOf] = useState(lookups.today);
  const [buildingId, setBuildingId] = useState('');
  const [all, setAll] = useState(false);
  const [page, setPage] = useState(1);
  const filter = { partyType: type, asOfDate: asOf, buildingId: buildingId || undefined, nonZeroOnly: !all };
  const { data, loading } = useQuery(() => reportsApi.partyBalances({ ...filter, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }), [type, asOf, buildingId, all, page]);
  // Columns can arrive keyed by account id, code or name; show each account once, by name.
  const { data: chart } = useQuery(() => accountingApi.listAccounts());
  const columns = new Map<string, { key: string; label: string; sources: string[] }>();
  (data?.accounts ?? []).forEach((c) => {
    const acc = (chart ?? []).find((a) => [a.id, a.code, a.name].includes(c.key) || a.name === c.label);
    const key = acc?.id ?? c.key;
    const col = columns.get(key) ?? { key, label: acc?.name ?? c.label, sources: [] };
    col.sources.push(c.key);
    columns.set(key, col);
  });
  const accounts = [...columns.values()];
  const reset = () => setPage(1);
  return (
    <Panel
      title="Party balances"
      actions={
        <>
          <NativeSelect
            value={type}
            onChange={(v) => {
              setType(v as PartyType);
              reset();
            }}
            options={[
              { value: 'TENANT', label: 'Tenants' },
              { value: 'LANDLORD', label: 'Landlords' },
              { value: 'VENDOR', label: 'Suppliers' },
            ]}
            className="w-36"
          />
          <Input type="date" value={asOf} onChange={(e) => (setAsOf(e.target.value), reset())} className="w-40" />
          <BuildingSelect value={buildingId} onChange={(v) => (setBuildingId(v), reset())} />
          <label className="flex items-center gap-1 text-sm">
            <input type="checkbox" checked={all} onChange={(e) => (setAll(e.target.checked), reset())} /> Include settled
          </label>
          <ExportButtons report="party-balances" body={filter} />
        </>
      }
    >
      <p className="mb-3 text-xs text-muted-foreground">Positive = they owe us. Negative = advances or deposits we hold, or money we owe them.</p>
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Party</TableHead>
              {accounts.map((a) => (
                <TableHead key={a.key} className="text-right whitespace-nowrap">
                  {a.label}
                </TableHead>
              ))}
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton cols={accounts.length + 2} />
            ) : !data?.rows.length ? (
              <EmptyRow cols={accounts.length + 2} text="No balances." />
            ) : (
              data.rows.map((r) => (
                <TableRow key={r.key}>
                  <TableCell className="font-medium">{r.partyName}</TableCell>
                  {accounts.map((a) => (
                    <TableCell key={a.key} className="text-right tabular-nums">
                      {blank(a.sources.reduce((sum, k) => sum + (r.byAccount[k] ?? 0), 0))}
                    </TableCell>
                  ))}
                  <TableCell className={`text-right tabular-nums font-semibold ${r.total > 0 ? 'text-red-600' : ''}`}>{amt(r.total)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
          {data && data.rows.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell>All {data.count} parties</TableCell>
                {accounts.map((a) => (
                  <TableCell key={a.key} className="text-right tabular-nums">
                    {data.totals[a.key] !== undefined ? amt(data.totals[a.key]) : ''}
                  </TableCell>
                ))}
                <TableCell className="text-right tabular-nums">{amt(data.grandTotal)}</TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>
      {data && data.count > PER_PAGE && (
        <div className="mt-3 flex items-center justify-end gap-2 text-sm">
          <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>
            Previous
          </Button>
          <span>
            Page {page} of {Math.ceil(data.count / PER_PAGE)}
          </span>
          <Button size="sm" variant="outline" disabled={page * PER_PAGE >= data.count} onClick={() => setPage(page + 1)}>
            Next
          </Button>
        </div>
      )}
      {data && <RawFallback raw={data.raw} empty={!data.rows.length && !!data.count} />}
    </Panel>
  );
}

const BOUND_PRESETS: Record<string, number[]> = {
  '0,30,60,90': [0, 30, 60, 90],
  '0,15,30,60,90,180': [0, 15, 30, 60, 90, 180],
  '0,30,90,180,365': [0, 30, 90, 180, 365],
};

function Aging() {
  const [asOf, setAsOf] = useState(lookups.today);
  const [buildingId, setBuildingId] = useState('');
  const [preset, setPreset] = useState('0,30,60,90');
  const filter = { asOfDate: asOf, buildingId: buildingId || undefined, bounds: BOUND_PRESETS[preset] };
  const { data, loading } = useQuery(() => reportsApi.arAging(filter), [asOf, buildingId, preset]);
  const labels = data?.labels ?? [];
  const cols = labels.length + 4;
  return (
    <Panel
      title="Receivables ageing"
      actions={
        <>
          <Input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="w-40" />
          <BuildingSelect value={buildingId} onChange={setBuildingId} />
          <NativeSelect
            value={preset}
            onChange={setPreset}
            options={[
              { value: '0,30,60,90', label: '30 / 60 / 90 days' },
              { value: '0,15,30,60,90,180', label: '15 / 30 / 60 / 90 / 180' },
              { value: '0,30,90,180,365', label: '30 / 90 / 180 / 365' },
            ]}
            className="w-48"
          />
          <ExportButtons report="ar-aging" body={filter} />
        </>
      }
    >
      {data && data.reconciled !== null && (
        <p className={`mb-3 text-sm ${data.reconciled ? 'text-emerald-700' : 'text-red-600'}`}>
          {data.reconciled ? 'Matches the tenant receivable account.' : 'Does not match the tenant receivable account. Run the books check.'}
        </p>
      )}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Tenant</TableHead>
              <TableHead>Building</TableHead>
              {labels.map((l) => (
                <TableHead key={l} className="text-right whitespace-nowrap">
                  {l}
                </TableHead>
              ))}
              <TableHead className="text-right">Unapplied credit</TableHead>
              <TableHead className="text-right">Net</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton cols={cols} />
            ) : !data?.rows.length ? (
              <EmptyRow cols={cols} text="Nobody owes anything." />
            ) : (
              data.rows.map((r) => (
                <TableRow key={r.key}>
                  <TableCell className="font-medium">{r.partyName}</TableCell>
                  <TableCell>{r.buildingId ? lookups.buildingName(r.buildingId) : '—'}</TableCell>
                  {labels.map((l, i) => (
                    <TableCell key={l} className={`text-right tabular-nums ${i > 0 && r.buckets[i] ? 'text-red-600' : ''}`}>
                      {blank(r.buckets[i] ?? 0)}
                    </TableCell>
                  ))}
                  <TableCell className="text-right tabular-nums">{blank(r.unappliedCredit)}</TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">{amt(r.net)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
          {data && data.rows.length > 0 && (
            <TableFooter>
              <TableRow>
                <TableCell colSpan={2}>Total</TableCell>
                {labels.map((l, i) => (
                  <TableCell key={l} className="text-right tabular-nums">
                    {amt(data.totals.buckets[i] ?? 0)}
                  </TableCell>
                ))}
                <TableCell className="text-right tabular-nums">{amt(data.totals.unappliedCredit)}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(data.totals.net)}</TableCell>
              </TableRow>
            </TableFooter>
          )}
        </Table>
      </div>
      {data && <RawFallback raw={data.raw} empty={!data.rows.length && !!data.totals.net} />}
    </Panel>
  );
}

/* ------------------------------------------------------------------ integrity */

function IntegrityCheck() {
  const { data, loading, reload } = useQuery(() => reportsApi.integrityCheck());
  return (
    <Panel
      title="Books check"
      actions={
        <>
          <Button size="sm" variant="outline" onClick={reload} disabled={loading}>
            {loading ? 'Checking…' : 'Run again'}
          </Button>
          <ExportButtons report="integrity-check" body={{}} />
        </>
      }
    >
      <p className="mb-4 text-sm text-muted-foreground">Checks that every journal balances, that stored account balances match the ledger, and that no line sits outside its period.</p>
      {loading || !data ? (
        <Table>
          <TableBody>
            <TableSkeleton cols={2} rows={3} />
          </TableBody>
        </Table>
      ) : (
        <div className="space-y-4">
          <div className={`flex items-center gap-2 rounded-md border px-4 py-3 ${data.ok ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-red-200 bg-red-50 text-red-800'}`}>
            {data.ok ? <CheckCircle2 className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
            <span className="font-medium">{data.ok ? 'The books are consistent.' : 'Problems found. See below.'}</span>
            {data.trialBalance && (
              <span className="ml-auto text-sm">
                Trial balance: debit {amt(data.trialBalance.debit)} · credit {amt(data.trialBalance.credit)} · {data.trialBalance.balanced ? 'balanced' : 'not balanced'}
              </span>
            )}
          </div>
          <Table>
            <TableBody>
              {data.issues.map((i) => (
                <Fragment key={i.title}>
                  <TableRow>
                    <TableCell className="font-medium">{i.title}</TableCell>
                    <TableCell className={`text-right tabular-nums ${i.count ? 'text-red-600 font-semibold' : 'text-emerald-700'}`}>{i.count || 'None'}</TableCell>
                  </TableRow>
                  {i.items.slice(0, 50).map((it, k) => (
                    <TableRow key={k}>
                      <TableCell colSpan={2} className="pl-8 text-xs">
                        {it?.journalEntryId || it?.journalId ? (
                          <RowLink href={`/accounting/journals/${it.journalEntryId ?? it.journalId}`}>{it.voucherNo ?? 'Open journal'}</RowLink>
                        ) : null}{' '}
                        <span className="text-muted-foreground">
                          {Object.entries(it ?? {})
                            .filter(([key, v]) => !['journalEntryId', 'journalId', 'voucherNo'].includes(key) && v !== null && typeof v !== 'object')
                            .map(([key, v]) => `${humanize(key.replace(/([a-z0-9])([A-Z])/g, '$1_$2'))}: ${v}`)
                            .join(' · ')}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Panel>
  );
}

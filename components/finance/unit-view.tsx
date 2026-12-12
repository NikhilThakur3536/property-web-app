'use client';

import { useEffect, useState } from 'react';
import { FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { lookups } from '@/lib/finance/api';
import { unitReportsApi, type UnitMoney, type UnitStatementLine, type UnitViewRow } from '@/lib/finance/reports';
import { DownloadButton } from './download-button';
import { RawFallback } from './report-ui';
import { BuildingSelect, EmptyRow, FinBadge, NativeSelect, Pager, Panel, StatStrip, TableSkeleton, amt, fmtDate, humanize, money, useQuery } from './ui';

const PER_PAGE = 25;
const STATUSES = [
  { value: 'PENDING', label: 'Rent pending' },
  { value: 'COMPLETE', label: 'Rent complete' },
  { value: 'NO_RENT', label: 'No rent' },
];
const MONEY_COLS: [keyof UnitMoney, string][] = [
  ['rentBilled', 'Rent billed'],
  ['rentPaid', 'Rent paid'],
  ['rentOutstanding', 'Rent due'],
  ['chargesBilled', 'Charges billed'],
  ['chargesPaid', 'Charges paid'],
  ['chargesOutstanding', 'Charges due'],
  ['expense', 'Expense'],
  ['net', 'Net'],
];

function useDebounced(v: string, ms = 400) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

export function UnitView() {
  const [f, setF] = useState({ fromMonth: `${lookups.today.slice(0, 4)}-01`, toMonth: lookups.today.slice(0, 7), buildingId: '', rentStatus: '' });
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [unit, setUnit] = useState<UnitViewRow | null>(null);
  const searchKey = useDebounced(search);
  const filters = { ...f, search: searchKey };
  const { data, loading } = useQuery(
    () => unitReportsApi.view({ ...filters, limit: PER_PAGE, offset: (page - 1) * PER_PAGE }),
    [f.fromMonth, f.toMonth, f.buildingId, f.rentStatus, searchKey, page]
  );
  const set = (p: Partial<typeof f>) => {
    setF({ ...f, ...p });
    setPage(1);
  };
  const rows = data?.rows ?? [];
  const t = data?.totals;

  return (
    <div className="space-y-4">
      <StatStrip
        loading={loading}
        items={[
          { label: 'Rent due', value: money(t?.rentOutstanding ?? 0) },
          { label: 'Charges due', value: money(t?.chargesOutstanding ?? 0) },
          { label: 'Expense allocated', value: money(t?.expense ?? 0) },
          { label: 'Net', value: <span className={(t?.net ?? 0) < 0 ? 'text-red-600' : 'text-emerald-700'}>{money(t?.net ?? 0)}</span> },
        ]}
      />
      <Panel title="Every unit" actions={<DownloadButton size="sm" label="Excel" disabled={!rows.length} run={() => unitReportsApi.exportView(filters)} />}>
        <div className="mb-4 flex flex-wrap gap-3 pt-2">
          <Input
            placeholder="Search unit"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-48"
          />
          <BuildingSelect value={f.buildingId} onChange={(v) => set({ buildingId: v })} />
          <Input type="month" value={f.fromMonth} max={f.toMonth} onChange={(e) => set({ fromMonth: e.target.value })} className="w-40" title="From month" />
          <Input type="month" value={f.toMonth} min={f.fromMonth} onChange={(e) => set({ toMonth: e.target.value })} className="w-40" title="To month" />
          <NativeSelect value={f.rentStatus} onChange={(v) => set({ rentStatus: v })} options={STATUSES} placeholder="Any rent status" className="sm:w-44" />
        </div>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead>Unit</TableHead>
                <TableHead>Rent</TableHead>
                {MONEY_COLS.map(([k, label]) => (
                  <TableHead key={k} className="whitespace-nowrap text-right">
                    {label}
                  </TableHead>
                ))}
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableSkeleton cols={11} />
              ) : !rows.length ? (
                <EmptyRow cols={11} text="No units match these filters." />
              ) : (
                rows.map((r) => (
                  <TableRow key={r.propertyId}>
                    <TableCell>
                      <div className="font-medium">{r.unit}</div>
                      <div className="text-xs text-muted-foreground">{[r.building, r.tenant].filter(Boolean).join(' · ')}</div>
                    </TableCell>
                    <TableCell>
                      <FinBadge status={r.rentStatus} />
                    </TableCell>
                    {MONEY_COLS.map(([k]) => (
                      <TableCell key={k} className={`text-right tabular-nums ${k === 'net' && r.net < 0 ? 'text-red-600' : ''}`}>
                        {amt(r[k])}
                      </TableCell>
                    ))}
                    <TableCell className="text-right">
                      <Button size="sm" variant="ghost" onClick={() => setUnit(r)}>
                        <FileText className="mr-1 h-4 w-4" /> Statement
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
            {t && rows.length > 0 && (
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={2}>Total</TableCell>
                  {MONEY_COLS.map(([k]) => (
                    <TableCell key={k} className="text-right tabular-nums">
                      {amt(t[k])}
                    </TableCell>
                  ))}
                  <TableCell />
                </TableRow>
              </TableFooter>
            )}
          </Table>
        </div>
        <Pager page={page} total={data?.count ?? 0} perPage={PER_PAGE} onChange={setPage} />
        {data && <RawFallback raw={data.raw} empty={!rows.length && !t && !Array.isArray((data.raw as any)?.rows)} />}
      </Panel>
      <UnitStatementDialog unit={unit} fromMonth={f.fromMonth} toMonth={f.toMonth} onClose={() => setUnit(null)} />
    </div>
  );
}

function UnitStatementDialog({ unit, fromMonth, toMonth, onClose }: { unit: UnitViewRow | null; fromMonth: string; toMonth: string; onClose: () => void }) {
  const { data, loading } = useQuery(
    () => (unit ? unitReportsApi.statement(unit.propertyId, fromMonth, toMonth) : Promise.resolve(null)),
    [unit?.propertyId, fromMonth, toMonth]
  );
  const t = data?.totals;
  return (
    <Dialog open={!!unit} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-[calc(100vw-2rem)] overflow-y-auto sm:max-w-4xl">
        <DialogHeader className="pr-8">
          <DialogTitle>Unit statement · {unit?.unit}</DialogTitle>
          <DialogDescription>
            {[unit?.building, unit?.tenant].filter(Boolean).join(' · ')} · {fromMonth} to {toMonth}
          </DialogDescription>
        </DialogHeader>
        {unit && (
          <div className="flex gap-2">
            <DownloadButton size="sm" label="PDF" run={() => unitReportsApi.exportStatement(unit.propertyId, fromMonth, toMonth, 'pdf')} />
            <DownloadButton size="sm" label="Excel" run={() => unitReportsApi.exportStatement(unit.propertyId, fromMonth, toMonth, 'xlsx')} />
          </div>
        )}
        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : data ? (
          <div className="space-y-4">
            {t && (
              <StatStrip
                items={[
                  { label: 'Rent due', value: money(t.rentOutstanding) },
                  { label: 'Charges due', value: money(t.chargesOutstanding) },
                  { label: 'Expense', value: money(t.expense) },
                  { label: 'Net', value: money(t.net) },
                ]}
              />
            )}
            <StatementTable title="Rent invoices" rows={data.rent} />
            <StatementTable title="Building charges" rows={data.charges} />
            <StatementTable title="Expenses allocated" rows={data.expenses} expense />
            <RawFallback raw={data.raw} empty={!t && !data.rent.length && !data.charges.length && !data.expenses.length} />
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

const readableDate = (d: string) => (/^\d{4}-\d{2}-\d{2}/.test(d) ? fmtDate(d) : d || '—');

function StatementTable({ title, rows, expense }: { title: string; rows: UnitStatementLine[]; expense?: boolean }) {
  return (
    <div>
      <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</p>
      <div className="overflow-x-auto rounded-md border">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Details</TableHead>
              <TableHead className="text-right">{expense ? 'Amount' : 'Billed'}</TableHead>
              {!expense && (
                <>
                  <TableHead className="text-right">Paid</TableHead>
                  <TableHead className="text-right">Due</TableHead>
                  <TableHead>Status</TableHead>
                </>
              )}
            </TableRow>
          </TableHeader>
          <TableBody>
            {!rows.length ? (
              <EmptyRow cols={expense ? 3 : 6} text="Nothing in this period." />
            ) : (
              rows.map((r) => (
                <TableRow key={r.key}>
                  <TableCell className="whitespace-nowrap">{readableDate(r.date)}</TableCell>
                  <TableCell>
                    {r.reference && <span className="mr-2 font-medium">{r.reference}</span>}
                    <span className="text-muted-foreground">{humanize(r.description)}</span>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{amt(r.billed)}</TableCell>
                  {!expense && (
                    <>
                      <TableCell className="text-right tabular-nums">{amt(r.paid)}</TableCell>
                      <TableCell className="text-right tabular-nums">{amt(r.outstanding)}</TableCell>
                      <TableCell>{r.status ? <FinBadge status={r.status} /> : '—'}</TableCell>
                    </>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

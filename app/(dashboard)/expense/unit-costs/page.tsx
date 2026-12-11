'use client';

import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { expenseApi, lookups } from '@/lib/finance/api';
import { BuildingSelect, EmptyRow, NativeSelect, PageHeader, Panel, RowLink, StatStrip, TableSkeleton, amt, downloadCsv, fmtDate, money, useQuery, usePaged } from '@/components/finance/ui';
import { DateRange, yearStart } from '@/components/finance/report-ui';

/** What each unit costs, from the per-unit split written when a supplier bill is approved. */
export default function UnitCostsPage() {
  const [f, setF] = useState({ buildingId: '', propertyId: '', categoryId: '', from: yearStart(lookups.today), to: lookups.today });
  const [view, setView] = useState<'lines' | 'units'>('units');
  const { data: categories } = useQuery(() => expenseApi.listCategories());
  const { data, loading } = useQuery(
    () => expenseApi.listUnitCosts({ buildingId: f.buildingId || undefined, propertyId: f.propertyId || undefined, expenseCategoryId: f.categoryId || undefined, fromDate: f.from || undefined, toDate: f.to || undefined }),
    [f.buildingId, f.propertyId, f.categoryId, f.from, f.to]
  );
  const rows = useMemo(() => data ?? [], [data]);
  const total = rows.reduce((s, r) => s + r.amount, 0);

  // per unit: total and per category
  const byUnit = useMemo(() => {
    const m = new Map<string, { propertyId: string; buildingId: string; total: number; byCat: Map<string, number> }>();
    rows.forEach((r) => {
      const u = m.get(r.propertyId) ?? { propertyId: r.propertyId, buildingId: r.buildingId, total: 0, byCat: new Map() };
      u.total += r.amount;
      u.byCat.set(r.expenseCategoryId, (u.byCat.get(r.expenseCategoryId) ?? 0) + r.amount);
      m.set(r.propertyId, u);
    });
    return [...m.values()].sort((a, b) => b.total - a.total);
  }, [rows]);
  const usedCats = useMemo(() => [...new Set(rows.map((r) => r.expenseCategoryId))], [rows]);
  const { pageRows: linePage, pager: linePager } = usePaged(rows);
  const { pageRows: unitPage, pager: unitPager } = usePaged(byUnit);

  const exportCsv = () =>
    view === 'units'
      ? downloadCsv(
          'unit-costs',
          ['Building', 'Unit', ...usedCats.map((c) => lookups.categoryName(c)), 'Total'],
          byUnit.map((u) => [lookups.buildingName(u.buildingId), lookups.unitLabel(u.propertyId), ...usedCats.map((c) => u.byCat.get(c) ?? 0), u.total])
        )
      : downloadCsv(
          'unit-cost-lines',
          ['Period from', 'Period to', 'Building', 'Unit', 'Category', 'Share basis', 'Amount', 'Recharged'],
          rows.map((r) => [r.periodStart, r.periodEnd, lookups.buildingName(r.buildingId), lookups.unitLabel(r.propertyId), lookups.categoryName(r.expenseCategoryId), r.basisValue, r.amount, r.isRecharged ? 'Yes' : 'No'])
        );

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader title="Unit costs" subtitle="What each unit costs, split from approved supplier bills" />
      <StatStrip
        loading={loading}
        items={[
          { label: 'Total cost', value: money(total) },
          { label: 'Units', value: byUnit.length },
          { label: 'Average per unit', value: money(byUnit.length ? total / byUnit.length : 0) },
          { label: 'Recharged to payers', value: money(rows.filter((r) => r.isRecharged).reduce((s, r) => s + r.amount, 0)) },
        ]}
      />
      <Panel
        actions={
          <Button variant="outline" size="sm" disabled={!rows.length} onClick={exportCsv}>
            <Download className="h-4 w-4 mr-1" /> Export
          </Button>
        }
      >
        <div className="mb-4 flex flex-wrap gap-3 pt-2">
          <BuildingSelect value={f.buildingId} onChange={(v) => setF({ ...f, buildingId: v, propertyId: '' })} />
          <NativeSelect
            value={f.propertyId}
            onChange={(v) => setF({ ...f, propertyId: v })}
            options={(f.buildingId ? lookups.unitsOf(f.buildingId) : []).map((u) => ({ value: u.id, label: u.name }))}
            placeholder={f.buildingId ? 'All units' : 'Choose a building first'}
            disabled={!f.buildingId}
            className="sm:w-44"
          />
          <NativeSelect value={f.categoryId} onChange={(v) => setF({ ...f, categoryId: v })} options={(categories ?? []).map((c) => ({ value: c.id, label: c.name }))} placeholder="All categories" className="sm:w-48" />
          <DateRange from={f.from} to={f.to} onChange={(from, to) => setF({ ...f, from, to })} />
          <NativeSelect
            value={view}
            onChange={(v) => setView(v as 'lines' | 'units')}
            options={[
              { value: 'units', label: 'Total per unit' },
              { value: 'lines', label: 'Every bill line' },
            ]}
            className="sm:w-40"
          />
        </div>
        {view === 'units' ? (
          <>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-gray-100">
                  <TableRow>
                    <TableHead>Unit</TableHead>
                    {usedCats.map((c) => (
                      <TableHead key={c} className="text-right whitespace-nowrap">
                        {lookups.categoryName(c)}
                      </TableHead>
                    ))}
                    <TableHead className="text-right">Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableSkeleton cols={usedCats.length + 2} />
                  ) : !byUnit.length ? (
                    <EmptyRow cols={usedCats.length + 2} text="No approved bills split to units in this period." />
                  ) : (
                    unitPage.map((u) => (
                      <TableRow key={u.propertyId}>
                        <TableCell>
                          <span className="font-medium">{lookups.unitLabel(u.propertyId)}</span>
                          <div className="text-xs text-muted-foreground">{lookups.buildingName(u.buildingId)}</div>
                        </TableCell>
                        {usedCats.map((c) => (
                          <TableCell key={c} className="text-right tabular-nums">
                            {u.byCat.get(c) ? amt(u.byCat.get(c)) : ''}
                          </TableCell>
                        ))}
                        <TableCell className="text-right tabular-nums font-semibold">{amt(u.total)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
                {byUnit.length > 0 && (
                  <TableFooter>
                    <TableRow>
                      <TableCell>All units</TableCell>
                      {usedCats.map((c) => (
                        <TableCell key={c} className="text-right tabular-nums">
                          {amt(rows.filter((r) => r.expenseCategoryId === c).reduce((s, r) => s + r.amount, 0))}
                        </TableCell>
                      ))}
                      <TableCell className="text-right tabular-nums">{amt(total)}</TableCell>
                    </TableRow>
                  </TableFooter>
                )}
              </Table>
            </div>
            {unitPager}
          </>
        ) : (
          <>
            <Table>
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead>Period</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Bill</TableHead>
                  <TableHead className="text-right">Share basis</TableHead>
                  <TableHead className="text-right">Amount (AED)</TableHead>
                  <TableHead>Recharged</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableSkeleton cols={7} />
                ) : !rows.length ? (
                  <EmptyRow cols={7} text="No approved bills split to units in this period." />
                ) : (
                  linePage.map((r) => (
                    <TableRow key={r.id}>
                      <TableCell className="whitespace-nowrap">
                        {fmtDate(r.periodStart)} – {fmtDate(r.periodEnd)}
                      </TableCell>
                      <TableCell>
                        {lookups.unitLabel(r.propertyId)}
                        <div className="text-xs text-muted-foreground">{lookups.buildingName(r.buildingId)}</div>
                      </TableCell>
                      <TableCell>{lookups.categoryName(r.expenseCategoryId)}</TableCell>
                      <TableCell>{r.expenseBillId ? <RowLink href={`/expense/bills/${r.expenseBillId}`}>Open bill</RowLink> : '—'}</TableCell>
                      <TableCell className="text-right tabular-nums">{r.basisValue}</TableCell>
                      <TableCell className="text-right tabular-nums">{amt(r.amount)}</TableCell>
                      <TableCell>{r.isRecharged ? 'Yes' : 'No'}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            {linePager}
          </>
        )}
      </Panel>
    </div>
  );
}

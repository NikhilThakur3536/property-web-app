'use client';

import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { AppDispatch, RootState } from '@/redux/store';
import { exportRentInvoices, getRentSummary, listRentInvoices, sendRentReminder } from '@/redux/actions/domain/rent';
import { ActionDialog, NativeSelect, Pager, money, useOptions, useRun } from '@/components/rent-inventory/shared';
import { INVOICE_STATUSES, INVOICE_TYPES, InvoicesTable, OPEN_INVOICE } from '@/components/rent-inventory/rent-components';
import { FilterBar, RentShell, StatusPills } from '@/components/rent-inventory/rent-ui';

const PER_PAGE = 10;
const EMPTY = { status: '', invoiceType: '', buildingId: '', dueFrom: '', dueTo: '', search: '' };

export default function RentInvoicesPage() {
  const dispatch = useDispatch<AppDispatch>();
  const run = useRun();
  const buildings = useOptions('building');
  const { rows, count, loading } = useSelector((s: RootState) => s.rent.invoices);
  const { summary, summaryLoading } = useSelector((s: RootState) => s.rent);
  const [page, setPage] = useState(1);
  const [f, setF] = useState(EMPTY);
  const [selected, setSelected] = useState<string[]>([]);
  const [remindOpen, setRemindOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    dispatch(getRentSummary({ month: new Date().toISOString().slice(0, 7), buildingId: f.buildingId || undefined }));
  }, [dispatch, f.buildingId]);

  // a link such as /rent/invoices?status=OVERDUE opens pre-filtered
  useEffect(() => {
    const s = new URLSearchParams(window.location.search).get('status');
    if (s && (INVOICE_STATUSES as readonly string[]).includes(s)) setF((p) => ({ ...p, status: s }));
  }, []);

  const filters = useCallback(
    () => ({
      status: f.status as any,
      invoiceType: f.invoiceType || undefined,
      buildingId: f.buildingId || undefined,
      dueFrom: f.dueFrom || undefined,
      dueTo: f.dueTo || undefined,
      searchKey: f.search.trim() || undefined,
    }),
    [f]
  );
  const load = useCallback(() => {
    dispatch(listRentInvoices({ limit: PER_PAGE, offset: (page - 1) * PER_PAGE, ...filters() }));
  }, [dispatch, page, filters]);

  useEffect(() => setPage(1), [f]);
  useEffect(() => {
    load();
    setSelected([]);
  }, [load]);

  const openSelected = rows.filter((r) => selected.includes(r.id) && OPEN_INVOICE.includes(r.status)).map((r) => r.id);
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const cur = summary?.currencyCode || 'AED';
  const rangeInvalid = !!f.dueFrom && !!f.dueTo && f.dueFrom > f.dueTo;

  return (
    <RentShell
      title="Invoices"
      stats={[
        { label: 'Expected this month', value: money(summary?.expected, cur), loading: summaryLoading },
        { label: 'Collected', value: money(summary?.collected, cur), tone: 'text-emerald-700', loading: summaryLoading },
        { label: 'Outstanding', value: money(summary?.outstanding, cur), loading: summaryLoading },
        { label: 'Overdue', value: money(summary?.overdueAmount, cur), hint: `${summary?.overdueCount ?? 0} invoice(s)`, tone: 'text-red-600', loading: summaryLoading },
      ]}
      subtitle={loading ? 'Loading…' : `${count} invoice${count === 1 ? '' : 's'}`}
      actions={
        <Button
          variant="outline"
          disabled={exporting}
          onClick={async () => {
            setExporting(true);
            try {
              const { searchKey, ...exportFilters } = filters();
              void searchKey; // the export endpoint has no search filter
              await exportRentInvoices(exportFilters);
            } catch (e: any) {
              toast.error(e.message || 'Export failed');
            } finally {
              setExporting(false);
            }
          }}
        >
          <Download className="mr-1 h-4 w-4" /> Export
        </Button>
      }
    >
      <FilterBar active={JSON.stringify(f) !== JSON.stringify(EMPTY)} onClear={() => setF(EMPTY)}>
        <Input placeholder="Search invoice number" aria-label="Search invoice number" value={f.search} onChange={(e) => set('search')(e.target.value)} className="w-full sm:w-56" />
        <NativeSelect value={f.buildingId} onChange={set('buildingId')} options={buildings} placeholder="All buildings" className="sm:w-52" />
        <NativeSelect value={f.invoiceType} onChange={set('invoiceType')} options={INVOICE_TYPES} placeholder="All types" className="sm:w-44" />
        <div className="flex items-center gap-2">
          <Input type="date" aria-label="Due from" value={f.dueFrom} max={f.dueTo || undefined} onChange={(e) => set('dueFrom')(e.target.value)} className="w-40" />
          <span className="text-xs text-muted-foreground">to</span>
          <Input type="date" aria-label="Due to" value={f.dueTo} min={f.dueFrom || undefined} onChange={(e) => set('dueTo')(e.target.value)} className="w-40" />
        </div>
        {rangeInvalid && <p className="w-full text-xs text-red-600">Due-to date must be on or after due-from.</p>}
        <div className="w-full">
          <StatusPills value={f.status} onChange={set('status')} options={INVOICE_STATUSES} allLabel="All invoices" />
        </div>
      </FilterBar>

      {selected.length > 0 && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm">
          <span>
            {selected.length} selected, {openSelected.length} unpaid
          </span>
          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" disabled={!openSelected.length} onClick={() => setRemindOpen(true)}>
            <Bell className="mr-1 h-4 w-4" /> Send reminder
          </Button>
        </div>
      )}
      <InvoicesTable rows={rows} loading={loading} selected={selected} onSelect={setSelected} />
      <Pager page={page} total={count} perPage={PER_PAGE} onChange={setPage} />

      <ActionDialog
        open={remindOpen}
        onOpenChange={setRemindOpen}
        title={`Remind ${openSelected.length} tenant(s)`}
        description="Sends an email and in-app reminder for each unpaid invoice selected."
        reasonLabel="Message (optional)"
        confirmLabel="Send reminder"
        onConfirm={async (message) => {
          const r = await run(sendRentReminder({ rentInvoiceIds: openSelected, message: message || undefined }), 'Reminders sent');
          if (!r.ok) return false;
          setSelected([]);
        }}
      />
    </RentShell>
  );
}

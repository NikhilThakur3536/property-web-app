'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertTriangle, Bell, Download, Percent, Plus, Search, Wallet, Banknote } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { AppDispatch, RootState } from '@/redux/store';
import {
  exportRentInvoices,
  getRentSummary,
  listRentAgreements,
  listRentInvoices,
  listRentPayments,
  sendRentReminder,
} from '@/redux/actions/domain/rent';
import {
  ActionDialog,
  NativeSelect,
  PageHeader,
  Pager,
  StatCard,
  money,
  tr,
  useLang,
  useOptions,
  useRun,
} from '@/components/rent-inventory/shared';
import {
  AGREEMENT_STATUSES,
  AgreementsTable,
  INVOICE_STATUSES,
  INVOICE_TYPES,
  InvoicesTable,
  OPEN_INVOICE,
  PAYMENT_STATUSES,
  PaymentsTable,
} from '@/components/rent-inventory/rent-components';

const PER_PAGE = 10;
const thisMonth = () => new Date().toISOString().slice(0, 7);

export default function RentPage() {
  const [tab, setTab] = useState('overview');
  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Rent Management"
        subtitle="Agreements, invoices and payments across your buildings"
        actions={
          <Button asChild className="bg-emerald-600 hover:bg-emerald-700">
            <Link href="/rent/agreements/new">
              <Plus className="h-4 w-4 mr-1" /> New agreement
            </Link>
          </Button>
        }
      />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="agreements">Agreements</TabsTrigger>
          <TabsTrigger value="invoices">Invoices</TabsTrigger>
          <TabsTrigger value="payments">Payments</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="pt-4">
          <Overview />
        </TabsContent>
        <TabsContent value="agreements" className="pt-4">
          {tab === 'agreements' && <Agreements />}
        </TabsContent>
        <TabsContent value="invoices" className="pt-4">
          {tab === 'invoices' && <Invoices />}
        </TabsContent>
        <TabsContent value="payments" className="pt-4">
          {tab === 'payments' && <Payments />}
        </TabsContent>
      </Tabs>
    </div>
  );
}

function BuildingFilter({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const buildings = useOptions('building');
  return <NativeSelect value={value} onChange={onChange} options={buildings} placeholder="All buildings" className="sm:w-56" />;
}

/* ---------------- Overview ---------------- */

function Overview() {
  const dispatch = useDispatch<AppDispatch>();
  const lang = useLang();
  const { summary, summaryLoading } = useSelector((s: RootState) => s.rent);
  const [month, setMonth] = useState(thisMonth());
  const [buildingId, setBuildingId] = useState('');

  useEffect(() => {
    dispatch(getRentSummary({ month, buildingId: buildingId || undefined }));
  }, [dispatch, month, buildingId]);

  const cur = summary?.currencyCode || 'AED';
  const rate = summary?.collectionRate != null ? `${Math.round(Number(summary.collectionRate) * (summary.collectionRate <= 1 ? 100 : 1))}%` : '—';
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row gap-3">
        <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="sm:w-44" />
        <BuildingFilter value={buildingId} onChange={setBuildingId} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Expected" value={money(summary?.expected, cur)} icon={Wallet} loading={summaryLoading} />
        <StatCard label="Collected" value={money(summary?.collected, cur)} icon={Banknote} tone="bg-emerald-100 text-emerald-700" loading={summaryLoading} />
        <StatCard label="Collection rate" value={rate} hint={`Outstanding ${money(summary?.outstanding, cur)}`} icon={Percent} tone="bg-purple-100 text-purple-700" loading={summaryLoading} />
        <StatCard
          label="Overdue"
          value={summary?.overdueCount ?? 0}
          hint={money(summary?.overdueAmount, cur)}
          icon={AlertTriangle}
          tone="bg-red-100 text-red-700"
          loading={summaryLoading}
        />
      </div>
      {!!summary?.perBuilding?.length && (
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base">By building</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead>Building</TableHead>
                  <TableHead className="text-right">Expected</TableHead>
                  <TableHead className="text-right">Collected</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                  <TableHead className="text-right">Overdue</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {summary.perBuilding.map((b: any, i: number) => (
                  <TableRow key={b.buildingId ?? i}>
                    <TableCell>{tr(b.buildingName ?? b.building?.name ?? b.name, lang) || b.buildingId}</TableCell>
                    <TableCell className="text-right">{money(b.expected, cur)}</TableCell>
                    <TableCell className="text-right">{money(b.collected, cur)}</TableCell>
                    <TableCell className="text-right">{money(b.outstanding, cur)}</TableCell>
                    <TableCell className="text-right">{b.overdueCount ?? 0}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

/* ---------------- Agreements ---------------- */

function useDebounced(v: string, ms = 400) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

function Agreements() {
  const dispatch = useDispatch<AppDispatch>();
  const { rows, count, loading } = useSelector((s: RootState) => s.rent.agreements);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [buildingId, setBuildingId] = useState('');
  const [search, setSearch] = useState('');
  const searchKey = useDebounced(search);

  useEffect(() => setPage(1), [status, buildingId, searchKey]);
  useEffect(() => {
    dispatch(
      listRentAgreements({
        limit: PER_PAGE,
        offset: (page - 1) * PER_PAGE,
        status: status as any,
        buildingId: buildingId || undefined,
        searchKey: searchKey || undefined,
      })
    );
  }, [dispatch, page, status, buildingId, searchKey]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search agreements" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <NativeSelect value={status} onChange={setStatus} options={AGREEMENT_STATUSES} placeholder="All statuses" className="sm:w-44" />
        <BuildingFilter value={buildingId} onChange={setBuildingId} />
      </div>
      <AgreementsTable rows={rows} loading={loading} />
      <Pager page={page} total={count} perPage={PER_PAGE} onChange={setPage} />
    </div>
  );
}

/* ---------------- Invoices ---------------- */

function Invoices() {
  const dispatch = useDispatch<AppDispatch>();
  const run = useRun();
  const { rows, count, loading } = useSelector((s: RootState) => s.rent.invoices);
  const [page, setPage] = useState(1);
  const [f, setF] = useState({ status: '', invoiceType: '', buildingId: '', dueFrom: '', dueTo: '' });
  const [selected, setSelected] = useState<string[]>([]);
  const [remindOpen, setRemindOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  const filters = useCallback(
    () => ({
      status: f.status as any,
      invoiceType: f.invoiceType || undefined,
      buildingId: f.buildingId || undefined,
      dueFrom: f.dueFrom || undefined,
      dueTo: f.dueTo || undefined,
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

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <NativeSelect value={f.status} onChange={set('status')} options={INVOICE_STATUSES} placeholder="All statuses" />
        <NativeSelect value={f.invoiceType} onChange={set('invoiceType')} options={INVOICE_TYPES} placeholder="All types" />
        <BuildingFilter value={f.buildingId} onChange={set('buildingId')} />
        <Input type="date" title="Due from" value={f.dueFrom} onChange={(e) => set('dueFrom')(e.target.value)} />
        <Input type="date" title="Due to" value={f.dueTo} onChange={(e) => set('dueTo')(e.target.value)} />
        <div className="flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            disabled={exporting}
            onClick={async () => {
              setExporting(true);
              try {
                await exportRentInvoices(filters());
              } catch (e: any) {
                toast.error(e.message || 'Export failed');
              } finally {
                setExporting(false);
              }
            }}
          >
            <Download className="h-4 w-4 mr-1" /> Export
          </Button>
        </div>
      </div>
      {selected.length > 0 && (
        <div className="flex items-center justify-between rounded-lg bg-emerald-50 px-4 py-2 text-sm">
          <span>
            {selected.length} selected, {openSelected.length} unpaid
          </span>
          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" disabled={!openSelected.length} onClick={() => setRemindOpen(true)}>
            <Bell className="h-4 w-4 mr-1" /> Send reminder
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
    </div>
  );
}

/* ---------------- Payments ---------------- */

function Payments() {
  const dispatch = useDispatch<AppDispatch>();
  const { rows, count, loading } = useSelector((s: RootState) => s.rent.payments);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('PENDING_VERIFICATION');
  const [buildingId, setBuildingId] = useState('');

  const load = useCallback(() => {
    dispatch(
      listRentPayments({ limit: PER_PAGE, offset: (page - 1) * PER_PAGE, paymentStatus: status as any, buildingId: buildingId || undefined })
    );
  }, [dispatch, page, status, buildingId]);
  useEffect(() => setPage(1), [status, buildingId]);
  useEffect(load, [load]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3">
        <NativeSelect value={status} onChange={setStatus} options={PAYMENT_STATUSES} placeholder="All statuses" className="sm:w-56" />
        <BuildingFilter value={buildingId} onChange={setBuildingId} />
      </div>
      <PaymentsTable rows={rows} loading={loading} onChanged={load} />
      <Pager page={page} total={count} perPage={PER_PAGE} onChange={setPage} />
    </div>
  );
}

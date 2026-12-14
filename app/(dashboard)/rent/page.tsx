'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AlertTriangle, Banknote, Percent, Plus, ShieldAlert, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { AppDispatch, RootState } from '@/redux/store';
import { getRentSummary, listRentInvoices, listRentPayments, type RentInvoice, type RentPayment } from '@/redux/actions/domain/rent';
import { NativeSelect, fmtDate, money, personName, tr, unitName, useLang, useOptions } from '@/components/rent-inventory/shared';
import { EmptyState, KpiCard, RentShell, Section } from '@/components/rent-inventory/rent-ui';

const thisMonth = () => new Date().toISOString().slice(0, 7);

export default function RentOverviewPage() {
  const dispatch = useDispatch<AppDispatch>();
  const lang = useLang();
  const buildings = useOptions('building');
  const { summary, summaryLoading } = useSelector((s: RootState) => s.rent);
  const [month, setMonth] = useState(thisMonth());
  const [buildingId, setBuildingId] = useState('');
  const [overdue, setOverdue] = useState<{ rows: RentInvoice[]; count: number } | null>(null);
  const [toVerify, setToVerify] = useState<{ rows: RentPayment[]; count: number } | null>(null);

  useEffect(() => {
    dispatch(getRentSummary({ month, buildingId: buildingId || undefined }));
  }, [dispatch, month, buildingId]);

  useEffect(() => {
    let live = true;
    dispatch(listRentInvoices({ limit: 5, offset: 0, status: 'OVERDUE', buildingId: buildingId || undefined } as any))
      .unwrap()
      .then((r) => live && setOverdue({ rows: r.rows ?? [], count: r.count ?? 0 }))
      .catch(() => live && setOverdue({ rows: [], count: 0 }));
    dispatch(listRentPayments({ limit: 5, offset: 0, paymentStatus: 'PENDING_VERIFICATION', buildingId: buildingId || undefined } as any))
      .unwrap()
      .then((r) => live && setToVerify({ rows: r.rows ?? [], count: r.count ?? 0 }))
      .catch(() => live && setToVerify({ rows: [], count: 0 }));
    return () => {
      live = false;
    };
  }, [dispatch, buildingId]);

  const cur = summary?.currencyCode || 'AED';
  const rateNum = summary?.collectionRate != null && Number(summary?.expected) > 0 ? Number(summary.collectionRate) * (Number(summary.collectionRate) <= 1 ? 100 : 1) : undefined;

  return (
    <RentShell
      title="Rent"
      subtitle="How rent is doing across your buildings"
      actions={
        <Button asChild className="bg-emerald-600 hover:bg-emerald-700">
          <Link href="/rent/agreements/new">
            <Plus className="mr-1 h-4 w-4" /> New agreement
          </Link>
        </Button>
      }
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <Input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="sm:w-44" aria-label="Month" />
        <NativeSelect value={buildingId} onChange={setBuildingId} options={buildings} placeholder="All buildings" className="sm:w-56" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Expected this month" value={money(summary?.expected, cur)} icon={Wallet} loading={summaryLoading} accent="bg-blue-500" tone="bg-blue-50 text-blue-700" />
        <KpiCard label="Collected" value={money(summary?.collected, cur)} icon={Banknote} loading={summaryLoading} />
        <KpiCard
          label="Collection rate"
          value={rateNum != null ? `${Math.round(rateNum)}%` : '—'}
          hint={`Outstanding ${money(summary?.outstanding, cur)}`}
          icon={Percent}
          progress={rateNum}
          loading={summaryLoading}
          accent="bg-purple-500"
          tone="bg-purple-50 text-purple-700"
        />
        <KpiCard
          label="Overdue"
          value={summary?.overdueCount ?? 0}
          hint={money(summary?.overdueAmount, cur)}
          icon={AlertTriangle}
          loading={summaryLoading}
          accent="bg-red-500"
          tone="bg-red-50 text-red-700"
          href="/rent/invoices?status=OVERDUE"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section
          title={`Overdue invoices${overdue?.count ? ` (${overdue.count})` : ''}`}
          action={
            <Link href="/rent/invoices?status=OVERDUE" className="text-xs font-medium text-emerald-700 hover:underline">
              View all
            </Link>
          }
        >
          {overdue && overdue.rows.length === 0 ? (
            <EmptyState title="Nothing overdue" text="Every invoice is paid or not yet due." />
          ) : (
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead className="text-right">Balance</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(overdue?.rows ?? []).map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>
                      <Link href={`/rent/invoices/${i.id}`} className="font-medium text-emerald-700 hover:underline">
                        {i.invoiceNumber}
                      </Link>
                      <div className="text-xs text-muted-foreground">{unitName(i.property, lang, i.propertyId)}</div>
                    </TableCell>
                    <TableCell>{personName(i.tenant, lang)}</TableCell>
                    <TableCell className="whitespace-nowrap text-red-600">{fmtDate(i.dueDate)}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{money(i.balanceDue, i.currencyCode || cur)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Section>

        <Section
          title={`Payments to verify${toVerify?.count ? ` (${toVerify.count})` : ''}`}
          action={
            <Link href="/rent/payments" className="text-xs font-medium text-emerald-700 hover:underline">
              View all
            </Link>
          }
        >
          {toVerify && toVerify.rows.length === 0 ? (
            <EmptyState title="Nothing waiting" text="Uploaded payment proofs will appear here for review." />
          ) : (
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(toVerify?.rows ?? []).map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="whitespace-nowrap">{fmtDate(p.paymentDate ?? p.createdAt)}</TableCell>
                    <TableCell>{(p.paymentMethod ?? '').replace(/_/g, ' ') || '—'}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{money(p.amount, cur)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Section>
      </div>

      {!!summary?.perBuilding?.length && (
        <Section title="By building">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-gray-50">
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
                    <TableCell className="font-medium">{tr(b.buildingName ?? b.building?.name ?? b.name, lang) || b.buildingId}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(b.expected, cur)}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(b.collected, cur)}</TableCell>
                    <TableCell className="text-right tabular-nums">{money(b.outstanding, cur)}</TableCell>
                    <TableCell className="text-right">
                      {b.overdueCount ? (
                        <span className="inline-flex items-center gap-1 text-red-600">
                          <ShieldAlert className="h-3.5 w-3.5" />
                          {b.overdueCount}
                        </span>
                      ) : (
                        0
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </Section>
      )}
    </RentShell>
  );
}

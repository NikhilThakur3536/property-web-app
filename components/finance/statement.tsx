'use client';

import { useState } from 'react';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { lookups, reportsApi } from '@/lib/finance/api';
import type { PartyType } from '@/lib/finance/types';
import { BuildingSelect, EmptyRow, Field, NativeSelect, Panel, RowLink, TableSkeleton, amt, fmtDate, useQuery } from './ui';
import { DateRange, ExportButtons, RawFallback, yearStart } from './report-ui';

/** Statement of account for a tenant, landlord or supplier, from the ledger (accounting/report/party-statement). */
export function Statement({ title = 'Statement of account' }: { title?: string }) {
  const [type, setType] = useState<PartyType>('TENANT');
  const [party, setParty] = useState('');
  const [from, setFrom] = useState(yearStart(lookups.today));
  const [to, setTo] = useState(lookups.today);
  const [buildingId, setBuildingId] = useState('');
  const options = lookups.partyOptions(type);
  const filter = { partyType: type, partyId: party, dateFrom: from, dateTo: to, buildingId: buildingId || undefined };
  const { data, loading } = useQuery(() => (party ? reportsApi.partyStatement(filter) : Promise.resolve(null)), [type, party, from, to, buildingId]);
  const closing = data?.closingBalance ?? 0;
  return (
    <Panel title={title} actions={<ExportButtons report="party-statement" body={filter} disabled={!party} />}>
      <div className="mb-4 grid gap-3 sm:grid-cols-4">
        <Field label="Party type">
          <NativeSelect
            value={type}
            onChange={(v) => {
              setType(v as PartyType);
              setParty('');
            }}
            options={[
              { value: 'TENANT', label: 'Tenant' },
              { value: 'LANDLORD', label: 'Landlord' },
              { value: 'VENDOR', label: 'Supplier' },
            ]}
          />
        </Field>
        <Field label="Party">
          <NativeSelect value={party} onChange={setParty} options={options} placeholder="Select" />
        </Field>
        <Field label="Building">
          <BuildingSelect value={buildingId} onChange={setBuildingId} className="sm:w-full" />
        </Field>
        <Field label="Dates">
          <DateRange
            from={from}
            to={to}
            onChange={(f, t) => {
              setFrom(f);
              setTo(t);
            }}
          />
        </Field>
      </div>
      {!party ? (
        <p className="py-6 text-center text-sm text-muted-foreground">Choose a party to see their statement.</p>
      ) : (
        <>
          <Table>
            <TableHeader className="bg-gray-100">
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Voucher</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Account</TableHead>
                <TableHead className="text-right">Debit</TableHead>
                <TableHead className="text-right">Credit</TableHead>
                <TableHead className="text-right">Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <TableRow className="bg-gray-50">
                <TableCell colSpan={6} className="font-medium">
                  Opening balance
                </TableCell>
                <TableCell className="text-right tabular-nums font-medium">{amt(data?.openingBalance ?? 0)}</TableCell>
              </TableRow>
              {loading ? (
                <TableSkeleton cols={7} rows={3} />
              ) : !data?.lines.length ? (
                <EmptyRow cols={7} text="No movements in this period." />
              ) : (
                data.lines.map((r) => (
                  <TableRow key={r.key}>
                    <TableCell className="whitespace-nowrap">{fmtDate(r.date)}</TableCell>
                    <TableCell>{r.journalId ? <RowLink href={`/accounting/journals/${r.journalId}`}>{r.voucherNo}</RowLink> : r.voucherNo}</TableCell>
                    <TableCell className="max-w-72 whitespace-normal break-words">{r.narration}</TableCell>
                    <TableCell className="text-muted-foreground">{r.accountName ?? (r.accountCode ? lookups.accountName(r.accountCode) : '')}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.debit ? amt(r.debit) : ''}</TableCell>
                    <TableCell className="text-right tabular-nums">{r.credit ? amt(r.credit) : ''}</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(r.runningBalance)}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
            <TableFooter>
              <TableRow>
                <TableCell colSpan={6}>Closing balance {closing < 0 ? '(we owe them or hold their money)' : closing > 0 ? '(they owe us)' : ''}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(closing)}</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
          {!!data?.byAccount.length && (
            <div className="mt-4 max-w-xl">
              <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">By account</p>
              <Table>
                <TableBody>
                  {data.byAccount.map((a) => (
                    <TableRow key={a.key}>
                      <TableCell>{a.name}</TableCell>
                      <TableCell className="text-right tabular-nums">{amt(a.balance)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          {data && <RawFallback raw={data.raw} empty={!data.lines.length && !data.openingBalance && !data.closingBalance} />}
        </>
      )}
    </Panel>
  );
}

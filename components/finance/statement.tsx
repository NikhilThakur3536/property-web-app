'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { financeApi, lookups } from '@/lib/finance/api';
import type { PartyType } from '@/lib/finance/types';
import { EmptyRow, Field, NativeSelect, Panel, RowLink, TableSkeleton, amt, fmtDate, useQuery } from './ui';

const exportBtn = (
  <Button variant="outline" size="sm" onClick={() => toast.info('Export will download the statement once the API is connected')}>
    <Download className="h-4 w-4 mr-1" /> Export
  </Button>
);

/** Statement of account for a tenant, landlord or supplier (finance/payer-statement, accounting/report/party-statement). */
export function Statement({ title = 'Statement of account' }: { title?: string }) {
  const [type, setType] = useState<PartyType>('LANDLORD');
  const [party, setParty] = useState('ll1');
  const [from, setFrom] = useState('2026-09-01');
  const [to, setTo] = useState(lookups.today);
  const { data, loading } = useQuery(() => financeApi.payerStatement(type, party, from, to), [type, party, from, to]);
  const options = lookups.partyOptions(type);
  return (
    <Panel title={title} actions={exportBtn}>
      <div className="grid gap-3 sm:grid-cols-4 mb-4">
        <Field label="Party type">
          <NativeSelect
            value={type}
            onChange={(v) => {
              setType(v as PartyType);
              setParty(lookups.partyOptions(v as PartyType)[0]?.value ?? '');
            }}
            options={['TENANT', 'LANDLORD', 'VENDOR']}
          />
        </Field>
        <Field label="Party">
          <NativeSelect value={party} onChange={setParty} options={options} />
        </Field>
        <Field label="From">
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </Field>
        <Field label="To">
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </Field>
      </div>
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
            <TableCell className="text-right tabular-nums font-medium">{amt(data?.opening ?? 0)}</TableCell>
          </TableRow>
          {loading ? (
            <TableSkeleton cols={7} rows={3} />
          ) : !data?.rows.length ? (
            <EmptyRow cols={7} text="No movements in this period." />
          ) : (
            data.rows.map((r, i) => (
              <TableRow key={`${r.journalId}-${i}`}>
                <TableCell className="whitespace-nowrap">{fmtDate(r.date)}</TableCell>
                <TableCell>
                  <RowLink href={`/accounting/journals/${r.journalId}`}>{r.voucherNo}</RowLink>
                </TableCell>
                <TableCell className="max-w-72">{r.description}</TableCell>
                <TableCell className="text-muted-foreground">{lookups.accountName(r.accountCode)}</TableCell>
                <TableCell className="text-right tabular-nums">{r.debit ? amt(r.debit) : ''}</TableCell>
                <TableCell className="text-right tabular-nums">{r.credit ? amt(r.credit) : ''}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(r.balance)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={6}>Closing balance {data && data.closing < 0 ? '(we owe them)' : data && data.closing > 0 ? '(they owe us)' : ''}</TableCell>
            <TableCell className="text-right tabular-nums">{amt(data?.closing ?? 0)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </Panel>
  );
}

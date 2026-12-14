'use client';

import { BookOpen } from 'lucide-react';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups } from '@/lib/finance/api';
import type { JournalLine } from '@/lib/finance/types';
import { EmptyRow, FinBadge, Panel, RowLink, amt, fmtDate, useQuery } from './ui';
import { usePermissions } from './permissions';

export function JournalLinesTable({ lines }: { lines: JournalLine[] }) {
  const dr = lines.reduce((a, l) => a + l.debit, 0);
  const cr = lines.reduce((a, l) => a + l.credit, 0);
  return (
    <Table>
      <TableHeader className="bg-gray-100">
        <TableRow>
          <TableHead className="w-10">#</TableHead>
          <TableHead>Account</TableHead>
          <TableHead>Building</TableHead>
          <TableHead>Party</TableHead>
          <TableHead>Description</TableHead>
          <TableHead className="text-right">Debit</TableHead>
          <TableHead className="text-right">Credit</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {lines.length === 0 ? (
          <EmptyRow cols={7} />
        ) : (
          lines.map((l) => (
            <TableRow key={l.lineNo}>
              <TableCell className="text-muted-foreground">{l.lineNo}</TableCell>
              <TableCell>
                <div className="font-medium">{lookups.accountName(l.accountCode)}</div>
                <div className="text-xs text-muted-foreground font-mono">{l.accountCode}</div>
              </TableCell>
              <TableCell>
                {lookups.buildingName(l.buildingId)}
                {l.propertyId && <div className="text-xs text-muted-foreground">{lookups.unitLabel(l.propertyId)}</div>}
              </TableCell>
              <TableCell>
                {l.partyId ? (
                  <>
                    {lookups.partyName(l.partyType, l.partyId)}
                    <div className="text-xs text-muted-foreground">{l.partyType?.toLowerCase()}</div>
                  </>
                ) : (
                  '—'
                )}
              </TableCell>
              <TableCell className="max-w-64 whitespace-normal break-words text-muted-foreground">{l.description ?? ''}</TableCell>
              <TableCell className="text-right tabular-nums">{l.debit ? amt(l.debit) : ''}</TableCell>
              <TableCell className="text-right tabular-nums">{l.credit ? amt(l.credit) : ''}</TableCell>
            </TableRow>
          ))
        )}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={5} className="text-right font-medium">
            Total
          </TableCell>
          <TableCell className="text-right tabular-nums font-semibold">{amt(dr)}</TableCell>
          <TableCell className="text-right tabular-nums font-semibold">{amt(cr)}</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

/** "Accounting" card on a source document: the journals it created. */
/** Journals posted for a bill / invoice / payment. Hidden for roles without journal access. */
export function RelatedJournals(props: { sourceId: string; search?: string; emptyText?: string }) {
  const { can } = usePermissions();
  return can('JOURNAL') ? <RelatedJournalsInner {...props} /> : null;
}

function RelatedJournalsInner({ sourceId, search, emptyText }: { sourceId: string; search?: string; emptyText?: string }) {
  // accounting may not be enabled yet: show "nothing posted" instead of an error
  const { data, loading } = useQuery(() => accountingApi.listJournals(search ? { search } : {}).catch(() => []), [search]);
  const js = (data ?? []).filter((j) => j.sourceId === sourceId);
  return (
    <Panel
      title={
        <span className="flex items-center gap-2">
          <BookOpen className="h-4 w-4" /> Accounting entries
        </span>
      }
    >
      {loading ? (
        <p className="text-sm text-muted-foreground">Loading…</p>
      ) : js.length === 0 ? (
        <p className="text-sm text-muted-foreground">{emptyText ?? 'Nothing posted yet. Entries are created automatically when this document is approved or paid.'}</p>
      ) : (
        <div className="space-y-6">
          {js.map((j) => (
            <div key={j.id} className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <RowLink href={`/accounting/journals/${j.id}`}>{j.voucherNo}</RowLink>
                <span className="text-muted-foreground">{fmtDate(j.postingDate)}</span>
                <span className="text-muted-foreground">· {j.eventCode}</span>
                <FinBadge status={j.journalStatus} />
              </div>
              <JournalLinesTable lines={j.lines} />
            </div>
          ))}
        </div>
      )}
    </Panel>
  );
}

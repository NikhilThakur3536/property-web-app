'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowLeft, Lock, Send, Trash2, Undo2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { accountingApi, lookups } from '@/lib/finance/api';
import { ActionDialog, DemoNotice, FinBadge, KV, PageHeader, Panel, RowLink, fmtDate, humanize, money, useQuery } from '@/components/finance/ui';
import { JournalLinesTable } from '@/components/finance/journal-view';

const SOURCE_LINK: Record<string, (id: string) => string> = {
  EXPENSE_BILL: (id) => `/expense/bills/${id}`,
  COLLECTION_INVOICE: (id) => `/collection/invoices/${id}`,
};

export default function JournalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: j, setData: setJ, loading } = useQuery(() => accountingApi.getJournal(id), [id]);
  const [dialog, setDialog] = useState<'post' | 'reverse' | 'delete' | null>(null);

  if (!j) return <div className="p-6">{loading ? <Skeleton className="h-64 w-full" /> : <p className="text-muted-foreground">Journal not found.</p>}</div>;
  const manual = j.entryType === 'MANUAL';
  const src = j.sourceType && j.sourceId && SOURCE_LINK[j.sourceType]?.(j.sourceId);

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title={`Journal ${j.voucherNo}`}
        subtitle={j.narration}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/accounting/journals">
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Link>
            </Button>
            {j.journalStatus === 'DRAFT' && (
              <>
                <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('post')}>
                  <Send className="h-4 w-4 mr-1" /> Post
                </Button>
                <Button variant="destructive" onClick={() => setDialog('delete')}>
                  <Trash2 className="h-4 w-4 mr-1" /> Delete draft
                </Button>
              </>
            )}
            {j.journalStatus === 'POSTED' && manual && !j.reversalOfId && (
              <Button variant="outline" onClick={() => setDialog('reverse')}>
                <Undo2 className="h-4 w-4 mr-1" /> Reverse
              </Button>
            )}
          </>
        }
      />
      <DemoNotice />
      {!manual && (
        <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-4 py-2 text-sm text-slate-700">
          <Lock className="h-4 w-4" /> Created automatically by {humanize(j.sourceType)}. To change it, change the source document; the journal is reversed and re-posted for you.
        </div>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel
          title={
            <span className="flex items-center justify-between w-full">
              Header <FinBadge status={j.journalStatus} />
            </span>
          }
        >
          <KV
            rows={[
              ['Voucher type', humanize(j.voucherType)],
              ['Transaction date', fmtDate(j.transactionDate)],
              ['Posting date', fmtDate(j.postingDate)],
              ['Reference', j.referenceNo ?? '—'],
              ['Building', lookups.buildingName(j.buildingId)],
            ]}
          />
        </Panel>
        <Panel title="Origin">
          <KV
            rows={[
              ['Entry', <FinBadge key="e" status={j.entryType} />],
              ['Event', j.eventCode ?? '—'],
              ['Source', src ? <RowLink key="s" href={src}>{humanize(j.sourceType)}</RowLink> : humanize(j.sourceType)],
              ['Reversal of', j.reversalOfId ? <RowLink key="r" href={`/accounting/journals/${j.reversalOfId}`}>View original</RowLink> : '—'],
              ['Reversed by', j.reversedById ? <RowLink key="b" href={`/accounting/journals/${j.reversedById}`}>View reversal</RowLink> : '—'],
              ['Total', money(j.totalDebit)],
            ]}
          />
        </Panel>
      </div>
      <Panel title="Lines">
        <JournalLinesTable lines={j.lines} />
      </Panel>

      <ActionDialog
        open={dialog === 'post'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Post journal"
        description="It gets a voucher number and is written to the ledger. It can no longer be edited, only reversed."
        confirmLabel="Post"
        onConfirm={() => {
          setJ({ ...j, journalStatus: 'POSTED', voucherNo: 'JV/2026/00999' });
          toast.success('Posted');
        }}
      />
      <ActionDialog
        open={dialog === 'reverse'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Reverse journal"
        description="Posts a mirror entry with debits and credits swapped."
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Reverse"
        onConfirm={() => {
          setJ({ ...j, journalStatus: 'REVERSED' });
          toast.success('Reversed');
        }}
      />
      <ActionDialog
        open={dialog === 'delete'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Delete draft"
        destructive
        confirmLabel="Delete"
        onConfirm={() => {
          toast.success('Draft deleted');
          router.push('/accounting/journals');
        }}
      />
    </div>
  );
}

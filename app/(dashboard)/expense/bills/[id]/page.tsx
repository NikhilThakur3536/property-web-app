'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useRef, useState } from 'react';
import { ArrowLeft, Ban, CheckCircle2, HandCoins, Paperclip, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { expenseApi, lookups, uploadMedia } from '@/lib/finance/api';
import { usePermissions } from '@/components/finance/permissions';
import {
  ALLOCATION_METHOD_LABEL,
  ActionDialog,
  EmptyRow,
  FinBadge,
  KV,
  NativeSelect,
  PageHeader,
  Panel,
  amt,
  fmtDate,
  attempt,
  money,
  useQuery,
} from '@/components/finance/ui';
import { RecordSupplierPaymentDialog, applyPaymentToBills } from '@/components/finance/expense-dialogs';
import { RelatedJournals } from '@/components/finance/journal-view';

type Dialog = 'approve' | 'cancel' | 'pay' | null;

export default function ExpenseBillPage() {
  const { id } = useParams<{ id: string }>();
  const { data: bill, setData: setBill, loading } = useQuery(() => expenseApi.getBill(id), [id]);
  const { data: vendors } = useQuery(() => expenseApi.listVendors());
  const { data: payments, setData: setPayments } = useQuery(() => expenseApi.listPayments({ expenseBillId: id }), [id]);
  // the saved unit split once approved; before that a preview of what approval will write
  const approved = !!bill && !['DRAFT', 'CANCELLED'].includes(bill.billStatus);
  const { data: saved } = useQuery(() => (approved ? expenseApi.billAllocations(id) : Promise.resolve([])), [id, approved]);
  const [dialog, setDialog] = useState<Dialog>(null);
  const [lineId, setLineId] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { can } = usePermissions();

  const line = bill?.lines.find((l) => l.id === (lineId || bill.lines[0]?.id));
  const allocations = !line ? [] : approved ? (saved ?? []).filter((a) => a.lineId === line.id) : expenseApi.allocateLine(line);
  const billPayments = (payments ?? []).filter((p) => !p.allocations.length || p.allocations.some((a) => a.expenseBillId === id));

  const attach = async (file: File | undefined) => {
    if (!file || !bill) return;
    setUploading(true);
    const ok = await attempt(async () => {
      const media = await uploadMedia(file);
      await expenseApi.attachToBill(bill.id, media.id);
      setBill((b) => (b ? { ...b, attachmentMediaId: media.id, attachmentName: file.name } : b));
    }, 'Invoice attached');
    setUploading(false);
    if (fileRef.current) fileRef.current.value = '';
    return ok;
  };

  if (!bill) {
    return <div className="p-6">{loading ? <Skeleton className="h-64 w-full" /> : <p className="text-muted-foreground">Bill not found.</p>}</div>;
  }

  const vendor = vendors?.find((v) => v.id === bill.vendorId);
  const payable = ['APPROVED', 'PARTIALLY_PAID'].includes(bill.billStatus);

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        inTopbar
        title={`Bill ${bill.billNumber}`}
        subtitle={`${lookups.vendorName(bill.vendorId)} · ${bill.vendorInvoiceNumber ?? 'supplier invoice no. not entered'}`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/expense">
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Link>
            </Button>
            {bill.billStatus === 'DRAFT' && (
              <>
                {can('EXPENSE_BILL', 'UPDATE') && (
                  <>
                    <input ref={fileRef} type="file" accept=".pdf,image/*" className="hidden" onChange={(e) => attach(e.target.files?.[0])} />
                    <Button variant="outline" disabled={uploading} onClick={() => fileRef.current?.click()}>
                      <Upload className="h-4 w-4 mr-1" /> {uploading ? 'Uploading…' : 'Attach invoice'}
                    </Button>
                  </>
                )}
                {can('EXPENSE_BILL', 'APPROVE') && (
                  <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('approve')}>
                    <CheckCircle2 className="h-4 w-4 mr-1" /> Approve
                  </Button>
                )}
              </>
            )}
            {payable && can('EXPENSE_PAYMENT', 'CREATE') && (
              <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('pay')}>
                <HandCoins className="h-4 w-4 mr-1" /> Record payment
              </Button>
            )}
            {(bill.billStatus === 'DRAFT' || (bill.billStatus === 'APPROVED' && bill.paidAmount === 0)) && can('EXPENSE_BILL', 'UPDATE') && (
              <Button variant="destructive" onClick={() => setDialog('cancel')}>
                <Ban className="h-4 w-4 mr-1" /> Cancel
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          title={
            <span className="flex items-center justify-between w-full">
              Summary <FinBadge status={bill.billStatus} />
            </span>
          }
        >
          <KV
            rows={[
              ['Supplier', lookups.vendorName(bill.vendorId)],
              ['Source', bill.expenseContractId ? <Link className="text-emerald-700 hover:underline" href={`/expense/contracts/${bill.expenseContractId}`}>Contract</Link> : 'One-off expense'],
              ['Bill date', fmtDate(bill.billDate)],
              ['Due date', fmtDate(bill.dueDate)],
              ['Period', bill.periodStart ? `${fmtDate(bill.periodStart)} – ${fmtDate(bill.periodEnd)}` : '—'],
              ['Approved', bill.approvedAt ? fmtDate(bill.approvedAt, true) : '—'],
              [
                'Attachment',
                bill.attachmentMediaId ? (
                  <span className="inline-flex items-center gap-1">
                    <Paperclip className="h-3 w-3" />
                    {bill.attachmentName ?? 'Invoice attached'}
                  </span>
                ) : (
                  '—'
                ),
              ],
            ]}
          />
          {bill.cancelReason && <p className="mt-3 rounded-md bg-red-50 p-2 text-sm text-red-700">Cancelled: {bill.cancelReason}</p>}
          {bill.notes && <p className="mt-3 text-sm text-muted-foreground">{bill.notes}</p>}
        </Panel>
        <Panel title="Amounts">
          <KV
            rows={[
              ['Subtotal', money(bill.subtotal)],
              ['VAT', money(bill.taxAmount)],
              ['Total', <span key="t" className="text-base">{money(bill.totalAmount)}</span>],
              ['Paid', money(bill.paidAmount)],
              ['Balance', <span key="b" className={bill.billStatus !== 'CANCELLED' && bill.balanceAmount > 0 ? 'text-red-600' : 'text-emerald-700'}>{money(bill.billStatus === 'CANCELLED' ? 0 : bill.balanceAmount)}</span>],
            ]}
          />
        </Panel>
        <Panel title="Supplier">
          <KV
            rows={[
              ['Contact', vendor?.contactPerson ?? '—'],
              ['Email', vendor?.email ?? '—'],
              ['Terms', vendor ? `${vendor.paymentTermsDays} days` : '—'],
              ['TRN', vendor?.taxRegistrationNumber ?? '—'],
              ['Bank', vendor?.bankDetails ? `${vendor.bankDetails.bankName} · ${vendor.bankDetails.iban}` : '—'],
            ]}
          />
        </Panel>
      </div>

      <Panel title="Building cost (bill lines)">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Building</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Unit split</TableHead>
              <TableHead>Recoverable</TableHead>
              <TableHead className="text-right">Amount</TableHead>
              <TableHead className="text-right">VAT</TableHead>
              <TableHead className="text-right">Total</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {bill.lines.map((l) => (
              <TableRow key={l.id} className={l.id === line?.id ? 'bg-emerald-50/60' : ''}>
                <TableCell className="font-medium">{lookups.buildingName(l.buildingId)}</TableCell>
                <TableCell>{lookups.categoryName(l.expenseCategoryId)}</TableCell>
                <TableCell className="max-w-64 whitespace-normal break-words">{l.description}</TableCell>
                <TableCell>{ALLOCATION_METHOD_LABEL[l.unitAllocationMethod]}</TableCell>
                <TableCell>{l.isRecoverable ? 'Yes' : 'No'}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(l.amount)}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(l.taxAmount)}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(l.totalAmount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell colSpan={5} className="text-right">
                Total
              </TableCell>
              <TableCell className="text-right tabular-nums">{amt(bill.subtotal)}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(bill.taxAmount)}</TableCell>
              <TableCell className="text-right tabular-nums">{amt(bill.totalAmount)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      </Panel>

      <Panel
        title={bill.billStatus === 'DRAFT' ? 'Unit cost preview (saved on approval)' : 'Unit cost'}
        actions={
          bill.lines.length > 1 && (
            <NativeSelect
              value={line?.id ?? ''}
              onChange={setLineId}
              options={bill.lines.map((l) => ({ value: l.id, label: `${lookups.buildingName(l.buildingId)} · ${lookups.categoryName(l.expenseCategoryId)}` }))}
              className="w-72"
            />
          )
        }
      >
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Unit</TableHead>
              <TableHead className="text-right">Basis</TableHead>
              <TableHead className="text-right">Share</TableHead>
              <TableHead className="text-right">Unit cost (AED)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {allocations.length === 0 ? (
              <EmptyRow cols={4} text="This line stays at building level (no unit split)." />
            ) : (
              allocations.map((a) => {
                const total = allocations.reduce((s, x) => s + x.basisValue, 0);
                return (
                  <TableRow key={a.propertyId}>
                    <TableCell>{lookups.unitLabel(a.propertyId)}</TableCell>
                    <TableCell className="text-right tabular-nums">{line?.unitAllocationMethod === 'AREA' ? `${a.basisValue} sq ft` : '1 unit'}</TableCell>
                    <TableCell className="text-right tabular-nums">{((a.basisValue / total) * 100).toFixed(2)}%</TableCell>
                    <TableCell className="text-right tabular-nums">{amt(a.amount)}</TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Panel>

      <Panel title="Payments">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Payment</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Reference</TableHead>
              <TableHead className="text-right">Applied to this bill</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {billPayments.length === 0 ? (
              <EmptyRow cols={5} text="No payments yet." />
            ) : (
              billPayments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-medium">{p.paymentNumber}</TableCell>
                  <TableCell>{fmtDate(p.paymentDate)}</TableCell>
                  <TableCell>{p.paymentMethod.replace('_', ' ').toLowerCase()}</TableCell>
                  <TableCell>{p.chequeNumber ? `Cheque ${p.chequeNumber}` : p.transactionReference ?? '—'}</TableCell>
                  <TableCell className="text-right tabular-nums">{amt(p.allocations.find((a) => a.expenseBillId === id)?.amount)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Panel>

      <RelatedJournals sourceId={bill.id} search={bill.billNumber} emptyText="Nothing posted yet. Approving the bill posts the expense per building and the amount owed to the supplier." />

      <ActionDialog
        open={dialog === 'approve'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Approve bill"
        description="Saves the unit cost split shown above and posts: expense per building (debit), VAT input (debit), owed to supplier (credit)."
        confirmLabel="Approve"
        onConfirm={async () => {
          const b = await attempt(() => expenseApi.approveBill(bill.id), 'Bill approved');
          if (!b) return false;
          setBill(b);
        }}
      />
      <ActionDialog
        open={dialog === 'cancel'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Cancel bill"
        description={bill.approvedAt ? 'The posted journal will be reversed on today’s date.' : 'The draft will be closed.'}
        destructive
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Cancel bill"
        onConfirm={async (reason) => {
          const b = await attempt(() => expenseApi.cancelBill(bill.id, reason), 'Bill cancelled');
          if (!b) return false;
          setBill(b);
        }}
      />
      <RecordSupplierPaymentDialog
        open={dialog === 'pay'}
        onOpenChange={(o) => !o && setDialog(null)}
        vendors={vendors ?? []}
        bills={[bill]}
        fixedVendorId={bill.vendorId}
        fixedBillId={bill.id}
        onSaved={(p) => {
          setBill((b) => (b ? applyPaymentToBills([b], p)[0] : b));
          setPayments((ps) => [p, ...(ps ?? [])]);
        }}
      />
    </div>
  );
}

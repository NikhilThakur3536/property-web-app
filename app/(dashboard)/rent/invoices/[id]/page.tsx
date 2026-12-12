'use client';

import { DownloadButton } from '@/components/finance/download-button';
import { downloadFile } from '@/lib/finance/http';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft, Ban, Bell, FileText, HandCoins, Percent, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import type { AppDispatch, RootState } from '@/redux/store';
import {
  adjustRentInvoice,
  cancelRentInvoice,
  getRentInvoice,
  getRentReminderLog,
  listRentPayments,
  openInvoiceDocument,
  sendRentReminder,
  waiveRentInvoice,
  type InvoiceLine,
} from '@/redux/actions/domain/rent';
import {
  ActionDialog,
  Field,
  PageHeader,
  StatusBadge,
  fmtDate,
  humanize,
  invoiceBalance,
  money,
  personName,
  tr,
  unitName,
  useLang,
  useRun,
} from '@/components/rent-inventory/shared';
import { LineEditor, OPEN_INVOICE, PaymentsTable, RecordPaymentDialog } from '@/components/rent-inventory/rent-components';

type Kind = 'pay' | 'adjust' | 'cancel' | 'waive' | 'remind' | null;

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const run = useRun();
  const lang = useLang();
  const { invoice: inv, invoiceLoading, payments } = useSelector((s: RootState) => s.rent);
  const [dialog, setDialog] = useState<Kind>(null);
  const [discount, setDiscount] = useState('');
  const [addLines, setAddLines] = useState<InvoiceLine[]>([]);
  const [removeIds, setRemoveIds] = useState<string[]>([]);
  const [log, setLog] = useState<any[] | null>(null);

  const load = useCallback(() => {
    dispatch(getRentInvoice(id));
    dispatch(listRentPayments({ rentInvoiceId: id, limit: 50 }));
    dispatch(getRentReminderLog(id)).then((r: any) => {
      const d = r.meta?.requestStatus === 'fulfilled' ? r.payload : [];
      setLog(Array.isArray(d) ? d : d?.rows ?? d?.logs ?? []);
    });
  }, [dispatch, id]);
  useEffect(load, [load]);

  const act = async (action: any, msg: string) => {
    const r = await run(action, msg);
    if (!r.ok) return false;
    load();
  };

  if (!inv || inv.id !== id) {
    return (
      <div className="p-6">{invoiceLoading ? <Skeleton className="h-64 w-full" /> : <p className="text-muted-foreground">Invoice not found.</p>}</div>
    );
  }

  const cur = inv.currencyCode || 'AED';
  const open = OPEN_INVOICE.includes(inv.status);
  const balance = invoiceBalance(inv);
  const agreementId = inv.rentAgreementId ?? inv.agreement?.id;

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        inTopbar
        title={`Invoice ${inv.invoiceNumber || inv.id.slice(0, 8)}`}
        subtitle={`${unitName(inv.property ?? inv.agreement?.property, lang)} · ${personName(inv.tenant ?? inv.agreement?.tenant, lang)}`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href={agreementId ? `/rent/agreements/${agreementId}` : '/rent'}>
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Link>
            </Button>
            <Button variant="outline" onClick={() => openInvoiceDocument(inv.id).catch((e) => toast.error(e.message))}>
              <FileText className="h-4 w-4 mr-1" /> Document
            </Button>
            <DownloadButton label="PDF" run={() => downloadFile(`/rent/invoice/${inv.id}/download`, `${inv.invoiceNumber || 'invoice'}.pdf`)} />
            {open && (
              <>
                <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('pay')}>
                  <HandCoins className="h-4 w-4 mr-1" /> Record payment
                </Button>
                <Button variant="outline" onClick={() => setDialog('remind')}>
                  <Bell className="h-4 w-4 mr-1" /> Remind
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setDiscount(String(inv.discountAmount ?? ''));
                    setAddLines([]);
                    setRemoveIds([]);
                    setDialog('adjust');
                  }}
                >
                  <Percent className="h-4 w-4 mr-1" /> Adjust
                </Button>
                <Button variant="outline" onClick={() => setDialog('waive')}>
                  <Sparkles className="h-4 w-4 mr-1" /> Waive
                </Button>
                {Number(inv.amountPaid ?? 0) === 0 && (
                  <Button variant="destructive" onClick={() => setDialog('cancel')}>
                    <Ban className="h-4 w-4 mr-1" /> Cancel
                  </Button>
                )}
              </>
            )}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              Summary <StatusBadge status={inv.status} />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {[
              ['Type', humanize(inv.invoiceType)],
              ['Period', inv.periodStart ? `${fmtDate(inv.periodStart)} – ${fmtDate(inv.periodEnd)}` : '—'],
              ['Due date', fmtDate(inv.dueDate)],
              ['Issued', fmtDate(inv.issueDate)],
              ['Subtotal', money(inv.subtotal, cur)],
              ['Discount', money(inv.discountAmount, cur)],
              ['Tax', money(inv.taxAmount, cur)],
              ['Late fee', money(inv.lateFeeAmount, cur)],
              ['Total', money(inv.totalAmount, cur)],
              ['Paid', money(inv.amountPaid, cur)],
              ...(Number(inv.writtenOffAmount) > 0 ? [['Written off', money(inv.writtenOffAmount, cur)]] : []),
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <span className="text-muted-foreground">{k}</span>
                <span>{v}</span>
              </div>
            ))}
            <div className="flex justify-between gap-4 border-t pt-2 text-base font-bold">
              <span>Balance</span>
              <span>{money(balance, cur)}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Line items</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {(inv.items ?? []).length === 0 && <p className="text-muted-foreground">No line items</p>}
            {(inv.items ?? []).map((it: any, i: number) => (
              <div key={it.id ?? i} className="flex justify-between gap-4 border-b pb-2 last:border-0">
                <span>
                  {tr(it.name ?? it.description, lang)}
                  <span className="ml-2 text-xs text-muted-foreground">{humanize(it.chargeType)}</span>
                </span>
                <span className="font-medium">{money(it.amount ?? it.lineTotal, cur)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Payments</CardTitle>
        </CardHeader>
        <CardContent>
          <PaymentsTable rows={payments.rows} loading={payments.loading} onChanged={load} />
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Reminder log</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {log === null ? (
            <Skeleton className="h-10 w-full" />
          ) : log.length === 0 ? (
            <p className="text-muted-foreground">No reminders sent yet</p>
          ) : (
            log.map((l: any, i: number) => (
              <div key={l.id ?? i} className="flex flex-wrap justify-between gap-2 border-b pb-2 last:border-0">
                <span>
                  {humanize(l.reminderType ?? l.type ?? l.trigger)} · {humanize(l.channel)}
                  {l.offsetDays != null && <span className="text-muted-foreground"> ({l.offsetDays} days)</span>}
                </span>
                <span className="text-muted-foreground">{fmtDate(l.sentAt ?? l.createdAt, true)}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <RecordPaymentDialog open={dialog === 'pay'} onOpenChange={(o) => !o && setDialog(null)} rentInvoiceId={inv.id} defaultAmount={balance} onDone={load} />

      <ActionDialog
        open={dialog === 'remind'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Send reminder"
        description="Email and in-app reminder to the payer."
        reasonLabel="Message (optional)"
        confirmLabel="Send"
        onConfirm={(message) => act(sendRentReminder({ rentInvoiceIds: [inv.id], message: message || undefined }), 'Reminder sent')}
      />

      <ActionDialog
        open={dialog === 'adjust'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Adjust invoice"
        description="Change the discount, add lines or remove lines. Totals are recalculated."
        confirmLabel="Save adjustment"
        wide
        onConfirm={() => {
          const add = addLines.filter((l) => l.name.en.trim() && Number(l.amount) > 0).map((l) => ({ ...l, name: { en: l.name.en, ar: l.name.ar || l.name.en } }));
          return act(
            adjustRentInvoice({
              rentInvoiceId: inv.id,
              ...(discount !== '' ? { discountAmount: Number(discount) } : {}),
              ...(add.length ? { addItems: add } : {}),
              ...(removeIds.length ? { removeItemIds: removeIds } : {}),
            }),
            'Invoice adjusted'
          );
        }}
      >
        <Field label="Discount amount">
          <Input type="number" min={0} step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />
        </Field>
        {(inv.items ?? []).some((it: any) => it.id) && (
          <Field label="Remove lines">
            <div className="space-y-1">
              {(inv.items ?? []).map((it: any) =>
                it.id ? (
                  <label key={it.id} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={removeIds.includes(it.id)}
                      onChange={(e) => setRemoveIds((r) => (e.target.checked ? [...r, it.id] : r.filter((x) => x !== it.id)))}
                    />
                    {tr(it.name ?? it.description, lang)} · {money(it.amount ?? it.lineTotal, cur)}
                  </label>
                ) : null
              )}
            </div>
          </Field>
        )}
        <Field label="Add lines">
          <LineEditor lines={addLines} onChange={setAddLines} />
        </Field>
      </ActionDialog>

      <ActionDialog
        open={dialog === 'waive'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Waive remaining balance"
        description={`Writes off ${money(balance, cur)}. The invoice becomes WAIVED.`}
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Waive"
        destructive
        onConfirm={(reason) => act(waiveRentInvoice({ rentInvoiceId: inv.id, reason }), 'Invoice waived')}
      />

      <ActionDialog
        open={dialog === 'cancel'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Cancel invoice"
        description="Only unpaid invoices can be cancelled."
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Cancel invoice"
        destructive
        onConfirm={(reason) => act(cancelRentInvoice({ rentInvoiceId: inv.id, reason }), 'Invoice cancelled')}
      />
    </div>
  );
}

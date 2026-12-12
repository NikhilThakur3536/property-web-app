'use client';

import { DownloadButton } from '@/components/finance/download-button';
import { downloadFile } from '@/lib/finance/http';
import { AgreementDocuments } from '@/components/rent-inventory/agreement-documents';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft, FilePlus, Pause, Pencil, Play, Power, Receipt, XOctagon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { AppDispatch, RootState } from '@/redux/store';
import {
  activateRentAgreement,
  createOneOffInvoice,
  editRentAgreement,
  generateRentInvoice,
  getRentAgreement,
  holdRentAgreement,
  listRentInvoices,
  resumeRentAgreement,
  terminateRentAgreement,
  type InvoiceLine,
} from '@/redux/actions/domain/rent';
import {
  ActionDialog,
  Field,
  PageHeader,
  StatusBadge,
  fmtDate,
  humanize,
  money,
  personName,
  today,
  tr,
  unitName,
  useLang,
  useRun,
} from '@/components/rent-inventory/shared';
import { InvoicesTable, LineEditor } from '@/components/rent-inventory/rent-components';
import { AgreementForm } from '@/components/rent-inventory/agreement-form';

type DialogKind = 'activate' | 'hold' | 'resume' | 'terminate' | 'generate' | 'oneoff' | null;

export default function AgreementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const dispatch = useDispatch<AppDispatch>();
  const run = useRun();
  const lang = useLang();
  const { agreement: a, agreementLoading, invoices, settings } = useSelector((s: RootState) => s.rent);
  const [dialog, setDialog] = useState<DialogKind>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [firstInvoice, setFirstInvoice] = useState(true);
  const [withBuildingCharges, setWithBuildingCharges] = useState(true);
  const [endDate, setEndDate] = useState(today());
  const [periodStart, setPeriodStart] = useState(today());
  const [dueDate, setDueDate] = useState(today());
  const [lines, setLines] = useState<InvoiceLine[]>([{ name: { en: '' }, amount: 0, chargeType: 'OTHER' }]);

  const load = useCallback(() => {
    dispatch(getRentAgreement(id));
    dispatch(listRentInvoices({ rentAgreementId: id, limit: 50 }));
  }, [dispatch, id]);
  useEffect(load, [load]);

  const act = async (action: any, msg: string) => {
    const r = await run(action, msg);
    if (!r.ok) return false;
    load();
  };

  if (!a || a.id !== id) {
    return (
      <div className="space-y-4 p-4 sm:p-5">
        {agreementLoading ? <Skeleton className="h-64 w-full" /> : <p className="text-muted-foreground">Agreement not found.</p>}
      </div>
    );
  }

  const cur = a.currencyCode || 'AED';
  const live = a.status === 'ACTIVE' || a.status === 'ON_HOLD';

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        inTopbar
        title={`Agreement ${a.agreementNumber || a.id.slice(0, 8)}`}
        subtitle={`${unitName(a.property, lang, a.propertyId)} · ${personName(a.tenant, lang)}`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/rent">
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Link>
            </Button>
            <DownloadButton label="PDF" run={() => downloadFile(`/rent/agreement/${a.id}/pdf`, `agreement-${a.agreementNumber || a.id}.pdf`)} />
            {a.status !== 'TERMINATED' && a.status !== 'ENDED' && (
              <Button variant="outline" onClick={() => setEditOpen(true)}>
                <Pencil className="h-4 w-4 mr-1" /> Edit
              </Button>
            )}
            {a.status === 'DRAFT' && (
              <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('activate')}>
                <Power className="h-4 w-4 mr-1" /> Activate
              </Button>
            )}
            {a.status === 'ACTIVE' && (
              <Button variant="outline" onClick={() => setDialog('hold')}>
                <Pause className="h-4 w-4 mr-1" /> Hold
              </Button>
            )}
            {a.status === 'ON_HOLD' && (
              <Button variant="outline" onClick={() => setDialog('resume')}>
                <Play className="h-4 w-4 mr-1" /> Resume
              </Button>
            )}
            {live && (
              <Button variant="destructive" onClick={() => setDialog('terminate')}>
                <XOctagon className="h-4 w-4 mr-1" /> Terminate
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-5">
        <Card className="border-0 shadow-sm lg:col-span-3">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              Details <StatusBadge status={a.status} />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {[
              ['Period', `${fmtDate(a.startDate)} – ${a.endDate ? fmtDate(a.endDate) : 'open'}`],
              ['Billing', `${humanize(a.billingCycle)}, due day ${a.dueDay ?? '—'}, ${a.graceDays ?? 0} grace days`],
              ['First period', humanize(a.firstPeriodMode)],
              ['Payer → payee', `${humanize(a.payerType)} → ${humanize(a.payeeType)}`],
              ['Landlord', personName(a.landlord, lang)],
              ['Security deposit', money(a.securityDeposit, cur)],
              ['Notes', a.notes || '—'],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-4">
                <span className="text-muted-foreground">{k}</span>
                <span className="text-right">{v}</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm self-start lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Charges</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            {(a.charges ?? []).length === 0 && <p className="text-muted-foreground">No charges</p>}
            {(a.charges ?? []).map((c, i) => (
              <div key={c.id ?? i} className="flex items-start justify-between gap-4 border-b pb-3 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <div className="font-medium">{tr(c.name, lang)}</div>
                  <div className="text-xs text-muted-foreground">
                    {humanize(c.chargeType)}
                    {c.isTaxable ? ' · taxable' : ''}
                    {c.effectiveFrom ? ` · from ${fmtDate(c.effectiveFrom)}` : ''}
                    {c.effectiveTo ? ` · until ${fmtDate(c.effectiveTo)}` : ''}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="font-semibold tabular-nums">{c.calcType === 'PERCENT' ? `${c.percent}%` : money(c.amount, cur)}</div>
                  {c.calcType === 'PERCENT' && <div className="text-xs text-muted-foreground">of {humanize(c.percentBase)}</div>}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">Invoices</CardTitle>
          {live && (
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => setDialog('generate')}>
                <Receipt className="h-4 w-4 mr-1" /> Generate period
              </Button>
              <Button size="sm" variant="outline" onClick={() => setDialog('oneoff')}>
                <FilePlus className="h-4 w-4 mr-1" /> One-off invoice
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent>
          <InvoicesTable rows={invoices.rows} loading={invoices.loading} />
        </CardContent>
      </Card>

      <AgreementDocuments agreementId={a.id} />

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit agreement</DialogTitle>
          </DialogHeader>
          <AgreementForm
            initial={a}
            settings={settings}
            submitLabel="Save changes"
            onSubmit={async ({ propertyId, ...body }) => {
              void propertyId;
              const r = await run(editRentAgreement({ rentAgreementId: a.id, ...body }), 'Agreement updated');
              if (r.ok) {
                setEditOpen(false);
                load();
              }
              return r.ok;
            }}
          />
        </DialogContent>
      </Dialog>

      <ActionDialog
        open={dialog === 'activate'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Activate agreement"
        description="Starts billing on the configured cycle. The tenant is notified."
        confirmLabel="Activate"
        onConfirm={() => act(activateRentAgreement({ rentAgreementId: a.id, generateFirstInvoice: firstInvoice, includeBuildingCharges: withBuildingCharges }), 'Agreement activated')}
      >
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={firstInvoice} onChange={(e) => setFirstInvoice(e.target.checked)} />
          Generate the first invoice now
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={withBuildingCharges} onChange={(e) => setWithBuildingCharges(e.target.checked)} />
          Bring in the building&apos;s charges included in rent first
        </label>
      </ActionDialog>

      <ActionDialog
        open={dialog === 'hold'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Put agreement on hold"
        description="No new invoices are generated while on hold. Existing invoices stay open."
        reasonLabel="Reason (optional)"
        confirmLabel="Hold"
        onConfirm={(reason) => act(holdRentAgreement({ rentAgreementId: a.id, reason: reason || undefined }), 'Agreement on hold')}
      />

      <ActionDialog
        open={dialog === 'resume'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Resume agreement"
        description="Invoicing restarts from the next period."
        confirmLabel="Resume"
        onConfirm={() => act(resumeRentAgreement({ rentAgreementId: a.id }), 'Agreement resumed')}
      />

      <ActionDialog
        open={dialog === 'terminate'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Terminate agreement"
        description="Creates a prorated final invoice up to the end date and cancels later invoices. This cannot be undone."
        destructive
        reasonLabel="Reason (optional)"
        confirmLabel="Terminate"
        onConfirm={() => {
          if (!endDate) {
            toast.error('Choose an end date');
            return false;
          }
          return act(terminateRentAgreement({ rentAgreementId: a.id, endDate }), 'Agreement terminated');
        }}
      >
        <Field label="End date">
          <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
        </Field>
      </ActionDialog>

      <ActionDialog
        open={dialog === 'generate'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Generate invoice for a period"
        description="Safe to repeat: if the period already has an invoice, nothing new is created."
        confirmLabel="Generate"
        onConfirm={async () => {
          const r = await run<any>(generateRentInvoice({ rentAgreementId: a.id, periodStart }));
          if (!r.ok) return false;
          toast.success(r.data?.created === false ? 'That period already has an invoice' : 'Invoice generated');
          load();
        }}
      >
        <Field label="Period start">
          <Input type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
        </Field>
      </ActionDialog>

      <ActionDialog
        open={dialog === 'oneoff'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="One-off invoice"
        description="For fees outside the normal rent cycle."
        confirmLabel="Create invoice"
        wide
        onConfirm={() => {
          const items = lines.filter((l) => l.name.en.trim() && Number(l.amount) > 0);
          if (!items.length) {
            toast.error('Add at least one line with a name and amount');
            return false;
          }
          return act(
            createOneOffInvoice({ rentAgreementId: a.id, dueDate, items: items.map((l) => ({ ...l, name: { en: l.name.en, ar: l.name.ar || l.name.en } })) }),
            'Invoice created'
          );
        }}
      >
        <Field label="Due date">
          <Input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
        </Field>
        <LineEditor lines={lines} onChange={setLines} />
      </ActionDialog>
    </div>
  );
}

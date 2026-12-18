'use client';

import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { AgreementInput, RentAgreement, RentCharge, RentSettings } from '@/redux/actions/domain/rent';
import { Field, NativeSelect, today, useOptions } from './shared';
import { BILLING_CYCLES, ChargesEditor, chargesForApi, emptyCharge } from './rent-components';

type Form = Omit<AgreementInput, 'charges'> & { buildingId?: string };

/** Agreement editor used by "new" and by the edit dialog on the detail page. */
export function AgreementForm({
  initial,
  settings,
  submitLabel,
  onSubmit,
}: {
  initial?: RentAgreement | null;
  settings?: RentSettings | null;
  submitLabel: string;
  onSubmit: (body: AgreementInput) => Promise<boolean>;
}) {
  const editing = !!initial;
  const [f, setF] = useState<Form>(() => ({
    buildingId: initial?.property?.buildingId ?? '',
    propertyId: initial?.propertyId ?? '',
    tenantId: initial?.tenantId ?? '',
    landlordId: initial?.landlordId ?? '',
    payerType: initial?.payerType ?? 'TENANT',
    payeeType: initial?.payeeType ?? 'DOMAIN',
    startDate: initial?.startDate?.slice(0, 10) ?? today(),
    endDate: initial?.endDate?.slice(0, 10) ?? '',
    billingCycle: initial?.billingCycle ?? 'MONTHLY',
    dueDay: initial?.dueDay ?? settings?.defaultDueDay ?? 1,
    graceDays: initial?.graceDays ?? settings?.defaultGraceDays ?? 5,
    firstPeriodMode: initial?.firstPeriodMode ?? 'PRORATED',
    securityDeposit: initial?.securityDeposit ?? 0,
    notes: initial?.notes ?? '',
  }));
  const [charges, setCharges] = useState<RentCharge[]>(() => initial?.charges?.map((c) => ({ ...c })) ?? [emptyCharge('BASE_RENT')]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing && settings)
      setF((p) => ({ ...p, dueDay: settings.defaultDueDay ?? p.dueDay, graceDays: settings.defaultGraceDays ?? p.graceDays }));
  }, [settings, editing]);

  const buildings = useOptions('building');
  const units = useOptions('property', { buildingId: f.buildingId || undefined }, !editing);
  const tenants = useOptions('tenant', { buildingId: f.buildingId || undefined });
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((p) => ({ ...p, [k]: v }));

  const [formError, setFormError] = useState('');
  const fail = (msg: string) => {
    setFormError(msg);
    toast.error(msg);
  };

  const submit = async () => {
    setFormError('');
    const missing: string[] = [];
    if (!f.propertyId) missing.push('Unit');
    if (f.payerType === 'TENANT' && !f.tenantId) missing.push('Tenant');
    if (!f.startDate) missing.push('Start date');
    if (missing.length) return fail(`Required: ${missing.join(', ')}`);
    const live = charges.filter((c) => !c.remove);
    if (!live.some((c) => c.chargeType === 'BASE_RENT')) return fail('Add a base rent charge');
    if (live.some((c) => !c.name?.en?.trim())) return fail('Every charge needs an English name');
    const { buildingId, ...rest } = f;
    const body: AgreementInput = {
      ...rest,
      tenantId: rest.tenantId || undefined,
      landlordId: rest.landlordId || undefined,
      endDate: rest.endDate || null,
      dueDay: Number(rest.dueDay),
      graceDays: Number(rest.graceDays ?? 0),
      securityDeposit: Number(rest.securityDeposit ?? 0),
      notes: rest.notes || undefined,
      charges: chargesForApi(charges, editing),
    };
    void buildingId;
    setBusy(true);
    try {
      await onSubmit(body);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Unit and parties</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {!editing && (
            <>
              <Field label="Building">
                <NativeSelect value={f.buildingId ?? ''} options={buildings} placeholder="All buildings" onChange={(v) => setF((p) => ({ ...p, buildingId: v, propertyId: '' }))} />
              </Field>
              <Field label="Unit">
                <NativeSelect value={f.propertyId} options={units} placeholder="Select unit" onChange={(v) => set('propertyId', v)} />
              </Field>
            </>
          )}
          <Field label="Tenant">
            <NativeSelect value={f.tenantId ?? ''} options={tenants} placeholder="Select tenant" onChange={(v) => set('tenantId', v)} />
          </Field>
          <Field label="Payer">
            <NativeSelect value={f.payerType} options={['TENANT', 'LANDLORD']} onChange={(v) => set('payerType', v as any)} />
          </Field>
          <Field label="Payee">
            <NativeSelect value={f.payeeType} options={['DOMAIN', 'LANDLORD']} onChange={(v) => set('payeeType', v as any)} />
          </Field>
          {(f.payerType === 'LANDLORD' || f.payeeType === 'LANDLORD') && (
            <Field label="Landlord ID">
              <Input value={f.landlordId ?? ''} onChange={(e) => set('landlordId', e.target.value)} />
            </Field>
          )}
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Term and billing</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Start date">
            <Input type="date" value={f.startDate} onChange={(e) => set('startDate', e.target.value)} />
          </Field>
          <Field label="End date" hint="Leave empty for open-ended">
            <Input type="date" value={f.endDate ?? ''} onChange={(e) => set('endDate', e.target.value)} />
          </Field>
          <Field label="Billing cycle">
            <NativeSelect value={f.billingCycle} options={BILLING_CYCLES} onChange={(v) => set('billingCycle', v)} />
          </Field>
          <Field label="First period">
            <NativeSelect value={f.firstPeriodMode ?? 'PRORATED'} options={['PRORATED', 'FULL']} onChange={(v) => set('firstPeriodMode', v as any)} />
          </Field>
          <Field label="Due day" hint="1–28">
            <Input type="number" min={1} max={28} value={f.dueDay} onChange={(e) => set('dueDay', Number(e.target.value))} />
          </Field>
          <Field label="Grace days">
            <Input type="number" min={0} value={f.graceDays ?? 0} onChange={(e) => set('graceDays', Number(e.target.value))} />
          </Field>
          <Field label="Security deposit">
            <Input type="number" min={0} step="0.01" value={f.securityDeposit ?? 0} onChange={(e) => set('securityDeposit', Number(e.target.value))} />
          </Field>
          <Field label="Notes" className="sm:col-span-2 lg:col-span-4">
            <Textarea rows={2} value={f.notes ?? ''} onChange={(e) => set('notes', e.target.value)} />
          </Field>
        </CardContent>
      </Card>

      <Card className="border-0 shadow-sm">
        <CardHeader>
          <CardTitle className="text-base">Charges</CardTitle>
          {editing && (
            <p className="text-sm text-muted-foreground">
              Existing charges can only be removed. New ones can start on a future date, which keeps past invoices unchanged.
            </p>
          )}
        </CardHeader>
        <CardContent>
          <ChargesEditor charges={charges} onChange={setCharges} showEffectiveFrom={editing} />
        </CardContent>
      </Card>

      {formError && (
        <p role="alert" className="text-right text-sm text-red-600">
          {formError}
        </p>
      )}
      <div className="flex justify-end">
        <Button className="bg-emerald-600 hover:bg-emerald-700" disabled={busy} onClick={submit}>
          {busy && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
          {submitLabel}
        </Button>
      </div>
    </div>
  );
}

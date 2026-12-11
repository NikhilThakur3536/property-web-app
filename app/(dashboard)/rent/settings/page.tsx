'use client';

import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Loader2, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import type { AppDispatch, RootState } from '@/redux/store';
import { getRentSettings, updateRentSettings, type RentSettings } from '@/redux/actions/domain/rent';
import { Field, NativeSelect, PageHeader, useIsAdmin, useRun } from '@/components/rent-inventory/shared';

const TOGGLES: Array<[keyof RentSettings, string]> = [
  ['isEnabled', 'Rent module enabled'],
  ['allowPartialPayment', 'Allow partial payments'],
  ['allowOnlinePayment', 'Allow online (card) payments'],
  ['allowOfflineProof', 'Tenants can upload offline payment proof'],
  ['emailEnabled', 'Email notifications'],
  ['inAppEnabled', 'In-app notifications'],
];

export default function RentSettingsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const run = useRun();
  const isAdmin = useIsAdmin();
  const { settings, settingsLoading } = useSelector((s: RootState) => s.rent);
  const [form, setForm] = useState<RentSettings>({});
  const [offsets, setOffsets] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(getRentSettings());
  }, [dispatch]);
  useEffect(() => {
    if (settings) {
      setForm(settings);
      setOffsets((settings.reminderOffsets ?? []).join(', '));
    }
  }, [settings]);

  const set = <K extends keyof RentSettings>(k: K, v: RentSettings[K]) => setForm((f) => ({ ...f, [k]: v }));
  const num = (k: keyof RentSettings) => ({
    type: 'number',
    disabled: !isAdmin,
    value: (form[k] as number | undefined) ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(k, (e.target.value === '' ? undefined : Number(e.target.value)) as any),
  });
  const text = (k: keyof RentSettings) => ({
    disabled: !isAdmin,
    value: (form[k] as string | undefined) ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(k, e.target.value as any),
  });

  const save = async () => {
    setSaving(true);
    const reminderOffsets = offsets
      .split(',')
      .map((x) => x.trim())
      .filter(Boolean)
      .map(Number)
      .filter((n) => !Number.isNaN(n));
    const r = await run(updateRentSettings({ ...form, reminderOffsets }), 'Rent settings saved');
    setSaving(false);
    if (r.ok) dispatch(getRentSettings());
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Rent Settings"
        subtitle={isAdmin ? 'Defaults for new agreements, invoicing, reminders and late fees' : 'Read only. Ask your domain admin to change these.'}
        actions={
          isAdmin && (
            <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={save} disabled={saving || settingsLoading}>
              {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />} Save
            </Button>
          )
        }
      />
      {settingsLoading && !settings ? (
        <Skeleton className="h-96 w-full" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="border-0 shadow-sm">
            <CardHeader>
              <CardTitle className="text-base">Billing</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field label="Currency">
                <Input {...text('currencyCode')} placeholder="AED" />
              </Field>
              <Field label="Timezone">
                <Input {...text('timezone')} placeholder="Asia/Dubai" />
              </Field>
              <Field label="Default due day" hint="1–28">
                <Input {...num('defaultDueDay')} min={1} max={28} />
              </Field>
              <Field label="Grace days">
                <Input {...num('defaultGraceDays')} min={0} />
              </Field>
              <Field label="Invoice lead days" hint="Days before the period an invoice is issued">
                <Input {...num('invoiceLeadDays')} min={0} />
              </Field>
              <Field label="Invoice prefix">
                <Input {...text('invoicePrefix')} placeholder="INV" maxLength={16} />
              </Field>
              <Field label="Late fee type">
                <NativeSelect value={form.lateFeeType ?? 'NONE'} options={['NONE', 'FIXED', 'PERCENT']} disabled={!isAdmin} onChange={(v) => set('lateFeeType', v as any)} />
              </Field>
              <Field label={form.lateFeeType === 'PERCENT' ? 'Late fee %' : 'Late fee amount'}>
                <Input {...num('lateFeeValue')} min={0} step="0.01" disabled={!isAdmin || (form.lateFeeType ?? 'NONE') === 'NONE'} />
              </Field>
              <Field label="Reminder offsets (days)" hint="Negative = before due date, e.g. -3, 0, 3, 7" className="sm:col-span-2">
                <Input disabled={!isAdmin} value={offsets} onChange={(e) => setOffsets(e.target.value)} />
              </Field>
            </CardContent>
          </Card>
          <div className="space-y-6">
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Invoice header</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-4">
                <Field label="Company name">
                  <Input {...text('companyName')} />
                </Field>
                <Field label="Company address">
                  <Input {...text('companyAddress')} />
                </Field>
                <Field label="Tax registration number">
                  <Input {...text('taxRegistrationNumber')} />
                </Field>
              </CardContent>
            </Card>
            <Card className="border-0 shadow-sm">
              <CardHeader>
                <CardTitle className="text-base">Options</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {TOGGLES.map(([k, label]) => (
                  <label key={k} className="flex items-center gap-3 text-sm">
                    <input type="checkbox" className="h-4 w-4" disabled={!isAdmin} checked={!!form[k]} onChange={(e) => set(k, e.target.checked as any)} />
                    {label}
                  </label>
                ))}
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { accountingApi } from '@/lib/finance/api';
import type { AccountingSettings } from '@/lib/finance/types';
import { DemoNotice, Field, NativeSelect, PageHeader, Panel, useQuery } from '@/components/finance/ui';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function AccountingSettingsPage() {
  const { data, loading } = useQuery(() => accountingApi.getSettings());
  const { data: accounts } = useQuery(() => accountingApi.listAccounts());
  const [f, setF] = useState<AccountingSettings | null>(null);
  useEffect(() => {
    if (data) setF(data);
  }, [data]);

  if (loading || !f) return <div className="p-6"><Skeleton className="h-64 w-full" /></div>;

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Accounting settings"
        subtitle="One set per domain"
        actions={
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => toast.success('Settings saved')}>
            <Save className="h-4 w-4 mr-1" /> Save
          </Button>
        }
      />
      <DemoNotice />
      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="General">
          <div className="space-y-4">
            <Label className="flex items-center justify-between gap-4 rounded-lg border p-3">
              <span>
                <span className="block font-medium">Accounting enabled</span>
                <span className="block text-sm font-normal text-muted-foreground">Turning it on seeds the standard chart of accounts and a cost center for every building.</span>
              </span>
              <Switch checked={f.isEnabled} onCheckedChange={(c) => setF({ ...f, isEnabled: c })} />
            </Label>
            <Field label="Go-live date" hint="Nothing dated before this posts. Balances on this date are loaded once as opening balances.">
              <Input type="date" value={f.goLiveDate} onChange={(e) => setF({ ...f, goLiveDate: e.target.value })} />
            </Field>
            <Field label="Fiscal year starts in">
              <NativeSelect value={String(f.fiscalYearStartMonth)} onChange={(v) => setF({ ...f, fiscalYearStartMonth: Number(v) })} options={MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))} />
            </Field>
            <Field label="Base currency" hint="Single currency for now">
              <Input value={f.baseCurrencyCode} disabled />
            </Field>
          </div>
        </Panel>
        <Panel title="Income & year-end">
          <div className="space-y-4">
            <Field label="When is rent counted as income?">
              <NativeSelect
                value={f.revenueRecognition}
                onChange={(v) => setF({ ...f, revenueRecognition: v as AccountingSettings['revenueRecognition'] })}
                options={[
                  { value: 'ON_INVOICE', label: 'On the invoice date' },
                  { value: 'OVER_PERIOD', label: 'Spread over the period the invoice covers' },
                ]}
              />
            </Field>
            <p className="rounded-md bg-gray-50 p-3 text-sm text-muted-foreground">
              {f.revenueRecognition === 'ON_INVOICE'
                ? 'A quarterly rent invoice is counted as income in full on its invoice date.'
                : 'A quarterly invoice is first held as unearned rent; a monthly job on the 1st moves one third to rent income each month.'}
            </p>
            <Field label="Retained earnings account" hint="Year-end close moves the year's profit or loss here">
              <NativeSelect
                value={f.retainedEarningsAccountCode}
                onChange={(v) => setF({ ...f, retainedEarningsAccountCode: v })}
                options={(accounts ?? []).filter((a) => a.type === 'EQUITY' && a.isPostingAllowed).map((a) => ({ value: a.code, label: a.name }))}
              />
            </Field>
          </div>
        </Panel>
      </div>
    </div>
  );
}

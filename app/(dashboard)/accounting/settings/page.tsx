'use client';

import { useState } from 'react';
import { History, Power, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Skeleton } from '@/components/ui/skeleton';
import { accountingApi } from '@/lib/finance/api';
import type { AccountingSettings } from '@/lib/finance/types';
import type { CatchUpPart, CatchUpResult } from '@/lib/finance/reports';
import { ActionDialog, Field, KV, NativeSelect, PageHeader, Panel, attempt, fmtDate, useQuery } from '@/components/finance/ui';
import { usePermissions } from '@/components/finance/permissions';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function AccountingSettingsPage() {
  const { data, loading, reload } = useQuery(() => accountingApi.getSettings());
  const { data: accounts } = useQuery(() => accountingApi.listAccounts().catch(() => []));
  const { can, domainWide } = usePermissions();
  // local edits on top of the saved settings
  const [edits, setEdits] = useState<Partial<AccountingSettings>>({});
  const [enableOpen, setEnableOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  if (loading && !data) return <div className="p-6"><Skeleton className="h-64 w-full" /></div>;
  if (!data) return <div className="p-6 text-sm text-muted-foreground">Could not load the accounting settings.</div>;

  const f = { ...data, ...edits };
  const set = (p: Partial<AccountingSettings>) => setEdits((e) => ({ ...e, ...p }));
  const frozen = (k: string) => (data.frozen ?? []).includes(k);
  const canEdit = can('ACCOUNTING_SETTINGS', 'UPDATE') && domainWide;
  const retained = (accounts ?? []).find((a) => a.id === data.retainedEarningsAccountId);

  const save = async () => {
    setSaving(true);
    const ok = await attempt(
      () =>
        accountingApi.updateSettings({
          goLiveDate: f.goLiveDate || null,
          ...(frozen('fiscalYearStartMonth') ? {} : { fiscalYearStartMonth: f.fiscalYearStartMonth }),
          ...(frozen('baseCurrencyCode') ? {} : { baseCurrencyCode: f.baseCurrencyCode }),
          revenueRecognition: f.revenueRecognition,
          ...(f.requireSeparatePoster != null ? { requireSeparatePoster: f.requireSeparatePoster } : {}),
        }),
      'Settings saved'
    );
    setSaving(false);
    if (ok !== false) {
      setEdits({});
      reload();
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Accounting settings"
        subtitle="One set per domain"
        actions={
          canEdit && (
            <>
              {!data.isEnabled && (
                <Button variant="outline" onClick={() => setEnableOpen(true)}>
                  <Power className="h-4 w-4 mr-1" /> Turn on accounting
                </Button>
              )}
              <Button className="bg-emerald-600 hover:bg-emerald-700" disabled={saving || !Object.keys(edits).length} onClick={save}>
                <Save className="h-4 w-4 mr-1" /> Save
              </Button>
            </>
          )
        }
      />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="General">
          <div className="space-y-4">
            <KV
              rows={[
                ['Accounting', data.isEnabled ? `On since ${data.enabledAt ? fmtDate(data.enabledAt) : '—'}` : 'Off'],
                ['Retained earnings account', retained ? `${retained.code} · ${retained.name}` : '—'],
              ]}
            />
            <Field label="Go-live date" hint="Nothing dated before this posts. Balances on this date are loaded once as opening balances.">
              <Input type="date" disabled={!canEdit} value={f.goLiveDate ?? ''} onChange={(e) => set({ goLiveDate: e.target.value })} />
            </Field>
            <Field label="Fiscal year starts in" hint={frozen('fiscalYearStartMonth') ? 'Fixed once accounting is on' : undefined}>
              <NativeSelect
                value={String(f.fiscalYearStartMonth)}
                disabled={!canEdit || frozen('fiscalYearStartMonth')}
                onChange={(v) => set({ fiscalYearStartMonth: Number(v) })}
                options={MONTHS.map((m, i) => ({ value: String(i + 1), label: m }))}
              />
            </Field>
            <Field label="Base currency" hint={frozen('baseCurrencyCode') ? 'Fixed once accounting is on' : '3-letter code, e.g. AED'}>
              <Input value={f.baseCurrencyCode} maxLength={3} disabled={!canEdit || frozen('baseCurrencyCode')} onChange={(e) => set({ baseCurrencyCode: e.target.value.toUpperCase() })} />
            </Field>
          </div>
        </Panel>
        <Panel title="Income & posting">
          <div className="space-y-4">
            <Field label="When is rent counted as income?">
              <NativeSelect
                value={f.revenueRecognition}
                disabled={!canEdit}
                onChange={(v) => set({ revenueRecognition: v as AccountingSettings['revenueRecognition'] })}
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
            <Label className="flex items-center justify-between gap-4 rounded-lg border p-3">
              <span>
                <span className="block font-medium">Separate poster</span>
                <span className="block text-sm font-normal text-muted-foreground">Manual journals must be posted by someone other than the person who created them.</span>
              </span>
              <Switch checked={!!f.requireSeparatePoster} disabled={!canEdit} onCheckedChange={(c) => set({ requireSeparatePoster: c })} />
            </Label>
          </div>
        </Panel>
      </div>
      {data.isEnabled && can('JOURNAL', 'APPROVE') && domainWide && <RentCatchUp />}
      <ActionDialog
        open={enableOpen}
        onOpenChange={setEnableOpen}
        title="Turn on accounting"
        description="Seeds the standard chart of accounts, posting mappings and a cost center for every building. From the go-live date, bills, invoices and payments post journals automatically. This cannot be turned off."
        confirmLabel="Turn on"
        onConfirm={async () => {
          const ok = await attempt(() => accountingApi.enable(f.goLiveDate || undefined), 'Accounting is on');
          if (ok === false) return false;
          setEdits({});
          reload();
        }}
      />
    </div>
  );
}

const PARTS: [keyof Omit<CatchUpPart, 'errors'>, string][] = [
  ['scanned', 'Looked at'],
  ['enqueued', 'Queued to post'],
  ['baselined', 'Already in opening balances'],
  ['unchanged', 'Already posted'],
];

/** Posts rent invoices and payments that existed before postings were switched on. */
function RentCatchUp() {
  const [result, setResult] = useState<CatchUpResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const run = async (dryRun: boolean) => {
    setBusy(true);
    const r = await attempt(() => accountingApi.rentCatchUp(dryRun), dryRun ? undefined : 'Catch-up queued');
    setBusy(false);
    if (r !== false) setResult(r);
    return r !== false;
  };
  const part = (label: string, p?: CatchUpPart) => {
    if (!p) return null;
    const errors = Array.isArray(p.errors) ? p.errors : [];
    const errorCount = Array.isArray(p.errors) ? p.errors.length : Number(p.errors) || 0;
    return (
      <div className="rounded-md border p-3">
        <p className="mb-2 font-medium">{label}</p>
        <KV rows={[...PARTS.map(([k, l]) => [l, p[k] ?? 0] as [string, number]), ['Could not post', errorCount]]} />
        {errors.length > 0 && (
          <ul className="mt-2 space-y-0.5 text-xs text-red-700">
            {errors.slice(0, 20).map((e, i) => (
              <li key={i}>
                {(e.invoiceId ?? e.paymentId ?? '').slice(0, 8).toUpperCase()} {e.code ?? e.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };
  return (
    <Panel
      title="Rent postings catch-up"
      actions={
        <>
          <Button size="sm" variant="outline" disabled={busy} onClick={() => run(true)}>
            Check
          </Button>
          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" disabled={busy} onClick={() => setConfirm(true)}>
            <History className="h-4 w-4 mr-1" /> Run catch-up
          </Button>
        </>
      }
    >
      <p className="text-sm text-muted-foreground">
        Posts rent invoices and rent payments dated on or after the go-live date that have no journal yet. Invoices issued before go-live belong in the opening balances and are left out. Safe to run again; it also runs once a day on its own.
      </p>
      {result && (
        <div className="mt-4">
          <p className="mb-2 text-sm font-medium">{result.dryRun ? 'Check only, nothing was written:' : 'Done:'}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            {part('Rent invoices', result.invoices)}
            {part('Rent payments', result.payments)}
          </div>
        </div>
      )}
      <ActionDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Run the rent catch-up"
        description="Queues journals for rent invoices and payments that have none yet. Invoices that cannot be posted are listed and do not stop the others."
        confirmLabel="Run"
        onConfirm={async () => ((await run(false)) ? undefined : false)}
      />
    </Panel>
  );
}

'use client';

import { useState } from 'react';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { reportsApi } from '@/lib/finance/api';
import type { ExportFormat } from '@/lib/finance/reports';
import { attempt } from './ui';

type ReportKey = Parameters<typeof reportsApi.export>[0];

/** CSV and Excel downloads straight from the backend, with the filters on screen. */
export function ExportButtons({ report, body, disabled }: { report: ReportKey; body: object; disabled?: boolean }) {
  const [busy, setBusy] = useState<ExportFormat | null>(null);
  const run = async (f: ExportFormat) => {
    setBusy(f);
    await attempt(() => reportsApi.export(report, body, f));
    setBusy(null);
  };
  return (
    <div className="flex gap-1">
      <Button variant="outline" size="sm" disabled={disabled || !!busy} onClick={() => run('csv')}>
        <FileText className="h-4 w-4 mr-1" /> {busy === 'csv' ? 'Exporting…' : 'CSV'}
      </Button>
      <Button variant="outline" size="sm" disabled={disabled || !!busy} onClick={() => run('xlsx')}>
        <FileSpreadsheet className="h-4 w-4 mr-1" /> {busy === 'xlsx' ? 'Exporting…' : 'Excel'}
      </Button>
    </div>
  );
}

export function DateRange({ from, to, onChange }: { from: string; to: string; onChange: (from: string, to: string) => void }) {
  const invalid = !!from && !!to && from > to;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1">
        <Input type="date" value={from} max={to} onChange={(e) => onChange(e.target.value, to)} className="w-38" aria-label="From" aria-invalid={invalid} />
        <span className="text-muted-foreground">–</span>
        <Input type="date" value={to} min={from} onChange={(e) => onChange(from, e.target.value)} className="w-38" aria-label="To" aria-invalid={invalid} />
      </div>
      {invalid && (
        <p role="alert" className="text-xs text-red-600">
          The end date must be on or after the start date.
        </p>
      )}
    </div>
  );
}

/** Shown when a report came back but nothing could be read from it, so the figures are never hidden. */
export function RawFallback({ raw, empty }: { raw: unknown; empty: boolean }) {
  if (!empty || raw == null || (typeof raw === 'object' && !Object.keys(raw as object).length)) return null;
  return (
    <details className="mt-3 rounded-md border bg-gray-50 p-3 text-xs">
      <summary className="cursor-pointer text-muted-foreground">The report returned data in a layout this screen does not recognise. Show the reply</summary>
      <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap">{JSON.stringify(raw, null, 2)}</pre>
    </details>
  );
}

export const yearStart = (today: string) => `${today.slice(0, 4)}-01-01`;
export const monthStart = (today: string) => `${today.slice(0, 7)}-01`;

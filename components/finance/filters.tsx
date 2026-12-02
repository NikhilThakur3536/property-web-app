'use client';

import { useState } from 'react';
import { CalendarDays, Check, ChevronDown, ListFilter } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { TableHead } from '@/components/ui/table';
import { lookups } from '@/lib/finance/api';
import { cn } from '@/lib/utils';
import { fmtDate, humanize } from '@/components/rent-inventory/shared';

/* ------------------------------------------------------------------ */
/* Date range filter: presets + custom range                           */
/* ------------------------------------------------------------------ */

export type DatePreset = 'ALL' | 'TODAY' | 'THIS_WEEK' | 'LAST_7' | 'THIS_MONTH' | 'LAST_MONTH' | 'LAST_30' | 'THIS_QUARTER' | 'THIS_YEAR' | 'CUSTOM';
export type DateRange = { preset: DatePreset; from: string; to: string };

export const ALL_DATES: DateRange = { preset: 'ALL', from: '', to: '' };

const PRESETS: { value: Exclude<DatePreset, 'CUSTOM'>; label: string }[] = [
  { value: 'ALL', label: 'All dates' },
  { value: 'TODAY', label: 'Today' },
  { value: 'THIS_WEEK', label: 'This week' },
  { value: 'LAST_7', label: 'Last 7 days' },
  { value: 'THIS_MONTH', label: 'This month' },
  { value: 'LAST_MONTH', label: 'Last month' },
  { value: 'LAST_30', label: 'Last 30 days' },
  { value: 'THIS_QUARTER', label: 'This quarter' },
  { value: 'THIS_YEAR', label: 'This year' },
];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const shift = (d: Date, days: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days);

/** Resolve a preset to concrete dates. "Today" is the app's current date (demo date while on mock data). */
export function rangeFor(preset: DatePreset, todayStr = lookups.today): { from: string; to: string } {
  const t = parse(todayStr);
  switch (preset) {
    case 'TODAY':
      return { from: iso(t), to: iso(t) };
    case 'THIS_WEEK': {
      const monday = shift(t, -((t.getDay() + 6) % 7));
      return { from: iso(monday), to: iso(shift(monday, 6)) };
    }
    case 'LAST_7':
      return { from: iso(shift(t, -6)), to: iso(t) };
    case 'LAST_30':
      return { from: iso(shift(t, -29)), to: iso(t) };
    case 'THIS_MONTH':
      return { from: iso(new Date(t.getFullYear(), t.getMonth(), 1)), to: iso(new Date(t.getFullYear(), t.getMonth() + 1, 0)) };
    case 'LAST_MONTH':
      return { from: iso(new Date(t.getFullYear(), t.getMonth() - 1, 1)), to: iso(new Date(t.getFullYear(), t.getMonth(), 0)) };
    case 'THIS_QUARTER': {
      const q = Math.floor(t.getMonth() / 3) * 3;
      return { from: iso(new Date(t.getFullYear(), q, 1)), to: iso(new Date(t.getFullYear(), q + 3, 0)) };
    }
    case 'THIS_YEAR':
      return { from: `${t.getFullYear()}-01-01`, to: `${t.getFullYear()}-12-31` };
    default:
      return { from: '', to: '' };
  }
}

/** True when an ISO date (or datetime) falls inside the range. Empty bounds are open. */
export function inDateRange(date: string | null | undefined, r: DateRange) {
  if (r.preset === 'ALL' || (!r.from && !r.to)) return true;
  if (!date) return false;
  const d = date.slice(0, 10);
  return (!r.from || d >= r.from) && (!r.to || d <= r.to);
}

export function DateRangeFilter({ value, onChange, label = 'Date', className }: { value: DateRange; onChange: (r: DateRange) => void; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(value.from);
  const [to, setTo] = useState(value.to);
  const presetLabel = value.preset === 'CUSTOM' ? 'Custom' : PRESETS.find((p) => p.value === value.preset)?.label;
  const text = value.preset === 'ALL' ? `${label}: all` : `${presetLabel} · ${value.from ? fmtDate(value.from) : '…'} – ${value.to ? fmtDate(value.to) : '…'}`;

  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o);
        if (o) {
          setFrom(value.from);
          setTo(value.to);
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="outline" className={cn('justify-between font-normal', value.preset !== 'ALL' && 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100', className)}>
          <span className="flex items-center gap-2 truncate">
            <CalendarDays className="h-4 w-4 shrink-0" />
            <span className="truncate">{text}</span>
          </span>
          <ChevronDown className="h-4 w-4 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(92vw,30rem)] p-0">
        <div className="flex flex-col sm:flex-row">
          <div className="flex flex-col border-b p-2 sm:w-40 sm:border-b-0 sm:border-r">
            {PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                className={cn('flex items-center justify-between rounded-md px-2 py-1.5 text-left text-sm hover:bg-gray-100', value.preset === p.value && 'bg-emerald-50 font-medium text-emerald-800')}
                onClick={() => {
                  onChange({ preset: p.value, ...rangeFor(p.value) });
                  setOpen(false);
                }}
              >
                {p.label}
                {value.preset === p.value && <Check className="h-3.5 w-3.5" />}
              </button>
            ))}
          </div>
          <div className="flex-1 space-y-3 p-3">
            <p className="text-sm font-medium">Custom range</p>
            <label className="block space-y-1 text-xs text-muted-foreground">
              From
              <Input type="date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="block space-y-1 text-xs text-muted-foreground">
              To
              <Input type="date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
            </label>
            <div className="flex justify-end gap-2 pt-1">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  onChange(ALL_DATES);
                  setOpen(false);
                }}
              >
                Clear
              </Button>
              <Button
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={!from && !to}
                onClick={() => {
                  onChange({ preset: 'CUSTOM', from, to });
                  setOpen(false);
                }}
              >
                Apply
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}

/* ------------------------------------------------------------------ */
/* Column header with a filter dropdown (e.g. Status)                  */
/* ------------------------------------------------------------------ */

type Opt = string | { value: string; label: string };

export function FilterHead({ label, options, value, onChange, className }: { label: string; options: Opt[]; value: string[]; onChange: (v: string[]) => void; className?: string }) {
  const opts = options.map((o) => (typeof o === 'string' ? { value: o, label: humanize(o) } : o));
  const active = value.length > 0;
  return (
    <TableHead className={className}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className={cn('-mx-1 inline-flex items-center gap-1 rounded px-1 py-0.5 hover:bg-gray-200', active && 'text-emerald-700')}>
            {label}
            {active && <span className="rounded-full bg-emerald-600 px-1.5 text-[10px] leading-4 text-white">{value.length}</span>}
            <ListFilter className="h-3.5 w-3.5 opacity-70" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuLabel className="text-xs text-muted-foreground">Filter by {label.toLowerCase()}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {opts.map((o) => (
            <DropdownMenuCheckboxItem
              key={o.value}
              checked={value.includes(o.value)}
              onSelect={(e) => e.preventDefault()}
              onCheckedChange={(c) => onChange(c ? [...value, o.value] : value.filter((v) => v !== o.value))}
            >
              {o.label}
            </DropdownMenuCheckboxItem>
          ))}
          {active && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => onChange([])}>Clear filter</DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </TableHead>
  );
}

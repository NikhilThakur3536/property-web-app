/**
 * Accounting reports (/accounting/report/*), opening balances and the rent catch-up.
 *
 * The backend returns amounts as decimal strings and nests accounts in trees. The parsers below
 * accept the field names the API notes describe plus close variants, and keep the original reply
 * in `raw` so a screen can still show it if the shape differs.
 */
import { download, num, loc, post } from './http';
import { liveLookups } from './lookups';
import type { PartyType } from './types';

type Any = any; // eslint-disable-line @typescript-eslint/no-explicit-any

/* ------------------------------------------------------------------ helpers */

const first = (o: Any, ...keys: string[]) => {
  if (!o || typeof o !== 'object') return undefined;
  for (const k of keys) {
    const v = k.includes('.') ? k.split('.').reduce((a: Any, p) => (a == null ? a : a[p]), o) : o[k];
    if (v !== undefined && v !== null) return v;
  }
  return undefined;
};
const n = (o: Any, ...keys: string[]) => num(first(o, ...keys));
const arr = (o: Any, ...keys: string[]): Any[] => {
  if (Array.isArray(o)) return o;
  const v = first(o, ...keys);
  return Array.isArray(v) ? v : [];
};
const name = (o: Any) => loc(first(o, 'name', 'accountName', 'account.name', 'label', 'title')) || String(first(o, 'code', 'accountCode') ?? '');
const code = (o: Any) => String(first(o, 'code', 'accountCode', 'account.code') ?? '');
const CHILD_KEYS = ['children', 'accounts', 'items', 'nodes', 'categories', 'rows'];

export const partyLabel = (type: string | null | undefined, id: string | null | undefined, fallback?: string) => {
  if (fallback) return fallback;
  if (!id) return '—';
  return type === 'VENDOR' ? liveLookups.vendorName(id) : liveLookups.personName(id);
};

/* ------------------------------------------------------------------ columns + trees (P&L, balance sheet) */

export interface ReportColumn {
  key: string;
  label: string;
}
export interface TreeRow {
  key: string;
  code: string;
  name: string;
  depth: number;
  isGroup: boolean;
  values: Record<string, number>;
}
export interface TreeSection {
  title: string;
  rows: TreeRow[];
  total: Record<string, number>;
}

const TOTAL = 'TOTAL';
const colLabel = (k: string) => {
  if (k === TOTAL) return 'Total';
  if (k === 'UNALLOCATED') return 'Unallocated';
  const b = liveLookups.buildingName(k);
  return b && b !== '—' ? b : k;
};

function parseColumns(raw: Any): ReportColumn[] {
  const cols = arr(raw, 'columns', 'columnKeys');
  if (!cols.length) return [{ key: TOTAL, label: 'Total' }];
  return cols.map((c) => {
    if (typeof c === 'string') return { key: c, label: colLabel(c) };
    const key = String(first(c, 'key', 'buildingId', 'id', 'code') ?? TOTAL);
    return { key, label: loc(first(c, 'label', 'name', 'buildingName')) || colLabel(key) };
  });
}

/** one node's amounts by column key: object map, array aligned with the columns, or a single number */
function values(node: Any, cols: ReportColumn[], ...singleKeys: string[]): Record<string, number> {
  const v = first(node, 'amounts', 'values', 'byColumn', 'columns');
  if (Array.isArray(v)) {
    const out: Record<string, number> = {};
    v.forEach((x, i) => {
      if (x && typeof x === 'object') out[String(first(x, 'key', 'buildingId', 'column') ?? cols[i]?.key ?? i)] = n(x, 'amount', 'value', 'balance');
      else out[cols[i]?.key ?? String(i)] = num(x);
    });
    return out;
  }
  if (v && typeof v === 'object') return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, num(x)]));
  const single = first(node, ...singleKeys, 'amount', 'total', 'balance', 'closingBalance', 'net');
  if (single && typeof single === 'object') return values({ amounts: single }, cols);
  return { [cols.length === 1 ? cols[0].key : TOTAL]: num(single) };
}

function flatten(nodes: Any[], cols: ReportColumn[], depth = 0, out: TreeRow[] = []): TreeRow[] {
  nodes.forEach((nd, i) => {
    const kids = CHILD_KEYS.map((k) => nd?.[k]).find((x) => Array.isArray(x) && x.length) as Any[] | undefined;
    out.push({ key: String(first(nd, 'id', 'accountId', 'categoryId', 'code') ?? `${depth}-${i}`), code: code(nd), name: name(nd), depth, isGroup: !!kids, values: values(nd, cols) });
    if (kids) flatten(kids, cols, depth + 1, out);
  });
  return out;
}

function section(raw: Any, title: string, cols: ReportColumn[], ...keys: string[]): TreeSection {
  const s = first(raw, ...keys);
  const nodes = Array.isArray(s) ? s : arr(s, 'tree', 'rows', 'accounts', 'items', 'categories', 'children', 'nodes');
  const totalNode = Array.isArray(s) ? undefined : first(s, 'total', 'totals', 'subtotal', 'amounts');
  return { title, rows: flatten(nodes, cols), total: totalNode !== undefined ? values({ amounts: totalNode }, cols) : {} };
}

/* ------------------------------------------------------------------ report shapes */

export interface TbRow {
  key: string;
  code: string;
  name: string;
  type: string;
  depth: number;
  isGroup: boolean;
  openingDebit: number;
  openingCredit: number;
  periodDebit: number;
  periodCredit: number;
  closingDebit: number;
  closingCredit: number;
}
export interface TrialBalance {
  rows: TbRow[];
  totals: Omit<TbRow, 'key' | 'code' | 'name' | 'type' | 'depth' | 'isGroup'>;
  balanced: boolean;
  raw: Any;
}

const tbCols = (o: Any) => ({
  openingDebit: n(o, 'openingDebit', 'opening.debit'),
  openingCredit: n(o, 'openingCredit', 'opening.credit'),
  periodDebit: n(o, 'periodDebit', 'period.debit', 'debit'),
  periodCredit: n(o, 'periodCredit', 'period.credit', 'credit'),
  closingDebit: n(o, 'closingDebit', 'closing.debit'),
  closingCredit: n(o, 'closingCredit', 'closing.credit'),
});

function parseTrialBalance(raw: Any): TrialBalance {
  const rows = arr(raw, 'rows', 'accounts', 'lines', 'items').map((r, i) => ({
    key: String(first(r, 'accountId', 'id', 'code') ?? i),
    code: code(r),
    name: name(r),
    type: String(first(r, 'categoryType', 'type', 'accountType') ?? ''),
    depth: Math.max(0, n(r, 'depth', 'level') - (first(r, 'level') !== undefined ? 1 : 0)),
    isGroup: !!first(r, 'isRollup', 'isParent', 'isGroup') || first(r, 'isPostingAllowed') === false,
    ...tbCols(r),
  }));
  const t = first(raw, 'totals', 'total');
  const totals = t ? tbCols(t) : (['openingDebit', 'openingCredit', 'periodDebit', 'periodCredit', 'closingDebit', 'closingCredit'] as const).reduce(
    (a, k) => ({ ...a, [k]: rows.filter((r) => !r.isGroup).reduce((s, r) => s + r[k], 0) }),
    {} as TrialBalance['totals']
  );
  const balanced = first(raw, 'balanced', 'isBalanced') ?? Math.abs(totals.closingDebit - totals.closingCredit) < 0.005;
  return { rows, totals, balanced: !!balanced, raw };
}

export interface ProfitLoss {
  columns: ReportColumn[];
  revenue: TreeSection;
  expense: TreeSection;
  netProfit: Record<string, number>;
  raw: Any;
}
function parseProfitLoss(raw: Any): ProfitLoss {
  const columns = parseColumns(raw);
  const revenue = section(raw, 'Revenue', columns, 'revenue', 'income', 'revenues');
  const expense = section(raw, 'Expenses', columns, 'expense', 'expenses');
  const np = first(raw, 'netProfit', 'net', 'netIncome', 'totals.netProfit');
  const netProfit =
    np !== undefined
      ? values({ amounts: np }, columns)
      : Object.fromEntries(columns.map((c) => [c.key, (revenue.total[c.key] ?? 0) - (expense.total[c.key] ?? 0)]));
  return { columns, revenue, expense, netProfit, raw };
}

export interface BalanceSheet {
  assets: TreeSection;
  liabilities: TreeSection;
  equity: TreeSection;
  totalAssets: number;
  totalLiabilities: number;
  totalEquity: number;
  balanced: boolean;
  raw: Any;
}
function parseBalanceSheet(raw: Any): BalanceSheet {
  const cols = [{ key: TOTAL, label: 'Total' }];
  const assets = section(raw, 'Assets', cols, 'assets', 'asset');
  const liabilities = section(raw, 'Liabilities', cols, 'liabilities', 'liability');
  const equity = section(raw, 'Equity', cols, 'equity');
  const tot = (s: TreeSection, ...keys: string[]) => {
    const v = first(raw, ...keys);
    return v !== undefined ? num(v) : s.total[TOTAL] ?? s.rows.filter((r) => r.depth === 0).reduce((a, r) => a + (r.values[TOTAL] ?? 0), 0);
  };
  const totalAssets = tot(assets, 'totalAssets', 'totals.assets');
  const totalLiabilities = tot(liabilities, 'totalLiabilities', 'totals.liabilities');
  const totalEquity = tot(equity, 'totalEquity', 'totals.equity');
  return {
    assets,
    liabilities,
    equity,
    totalAssets,
    totalLiabilities,
    totalEquity,
    balanced: !!(first(raw, 'balanced', 'isBalanced') ?? Math.abs(totalAssets - totalLiabilities - totalEquity) < 0.005),
    raw,
  };
}

export interface LedgerLine {
  key: string;
  date: string;
  journalId?: string;
  voucherNo: string;
  voucherType: string;
  narration: string;
  partyType?: string;
  partyId?: string;
  partyName?: string;
  buildingId?: string;
  accountCode?: string;
  accountName?: string;
  debit: number;
  credit: number;
  runningBalance: number;
}
const parseLine = (l: Any, i: number): LedgerLine => ({
  key: String(first(l, 'id', 'ledgerEntryId') ?? i),
  date: String(first(l, 'postingDate', 'date', 'transactionDate') ?? '').slice(0, 10),
  journalId: first(l, 'journalEntryId', 'journalId', 'journal.id'),
  voucherNo: String(first(l, 'voucherNo', 'journal.voucherNo') ?? ''),
  voucherType: String(first(l, 'voucherType', 'journal.voucherType') ?? ''),
  narration: [first(l, 'narration', 'journal.narration'), first(l, 'description')].filter(Boolean).join(' · '),
  partyType: first(l, 'partyType'),
  partyId: first(l, 'partyId'),
  partyName: loc(first(l, 'partyName', 'party.name')) || undefined,
  buildingId: first(l, 'buildingId'),
  accountCode: first(l, 'accountCode', 'account.code'),
  accountName: loc(first(l, 'accountName', 'account.name')) || undefined,
  debit: n(l, 'debit'),
  credit: n(l, 'credit'),
  runningBalance: n(l, 'runningBalance', 'balance'),
});

export interface LedgerBlock {
  key: string;
  code: string;
  name: string;
  openingBalance: number;
  lines: LedgerLine[];
  totalDebit: number;
  totalCredit: number;
  closingBalance: number;
}
export interface GeneralLedger {
  blocks: LedgerBlock[];
  nextCursor: string | null;
  raw: Any;
}
function parseGeneralLedger(raw: Any): GeneralLedger {
  const blocks = arr(raw, 'accounts', 'blocks', 'rows', 'items').map((b, i) => ({
    key: String(first(b, 'accountId', 'account.id', 'code') ?? i),
    code: code(b),
    name: name(b.account ?? b),
    openingBalance: n(b, 'openingBalance', 'opening'),
    lines: arr(b, 'lines', 'entries', 'rows').map(parseLine),
    totalDebit: n(b, 'totalDebit', 'totals.debit'),
    totalCredit: n(b, 'totalCredit', 'totals.credit'),
    closingBalance: n(b, 'closingBalance', 'closing'),
  }));
  return { blocks, nextCursor: first(raw, 'nextCursor') ?? null, raw };
}

export interface PartyStatement {
  openingBalance: number;
  lines: LedgerLine[];
  byAccount: { key: string; code: string; name: string; debit: number; credit: number; balance: number }[];
  closingBalance: number;
  raw: Any;
}
function parsePartyStatement(raw: Any): PartyStatement {
  return {
    openingBalance: n(raw, 'openingBalance', 'opening'),
    lines: arr(raw, 'lines', 'entries', 'rows').map(parseLine),
    byAccount: arr(raw, 'byAccount', 'accounts').map((a, i) => ({
      key: String(first(a, 'accountId', 'code') ?? i),
      code: code(a),
      name: name(a),
      debit: n(a, 'debit', 'totalDebit'),
      credit: n(a, 'credit', 'totalCredit'),
      balance: n(a, 'balance', 'closingBalance', 'net'),
    })),
    closingBalance: n(raw, 'closingBalance', 'closing'),
    raw,
  };
}

export interface PartyBalanceRow {
  key: string;
  partyType: string;
  partyId: string;
  partyName: string;
  byAccount: Record<string, number>;
  total: number;
}
export interface PartyBalances {
  accounts: ReportColumn[];
  rows: PartyBalanceRow[];
  count: number;
  totals: Record<string, number>;
  grandTotal: number;
  raw: Any;
}
function parsePartyBalances(raw: Any): PartyBalances {
  const accounts = new Map<string, string>();
  arr(raw, 'accounts', 'columns').forEach((a) => {
    const k = typeof a === 'string' ? a : String(first(a, 'code', 'accountCode', 'accountId', 'key'));
    accounts.set(k, typeof a === 'string' ? a : name(a));
  });
  const rows = arr(raw, 'rows', 'parties', 'items').map((r, i) => {
    const byAccount: Record<string, number> = {};
    const b = first(r, 'balances', 'accounts', 'byAccount');
    if (Array.isArray(b))
      b.forEach((x) => {
        const k = String(first(x, 'code', 'accountCode', 'accountId', 'key'));
        if (!accounts.has(k)) accounts.set(k, name(x));
        byAccount[k] = n(x, 'balance', 'amount', 'net');
      });
    else if (b && typeof b === 'object')
      Object.entries(b).forEach(([k, v]) => {
        if (!accounts.has(k)) accounts.set(k, k);
        byAccount[k] = num(v);
      });
    const partyType = String(first(r, 'partyType') ?? '');
    const partyId = String(first(r, 'partyId', 'id') ?? '');
    return { key: `${partyType}-${partyId}-${i}`, partyType, partyId, partyName: partyLabel(partyType, partyId, loc(first(r, 'partyName', 'name', 'party.name'))), byAccount, total: n(r, 'total', 'balance', 'net') };
  });
  const t = first(raw, 'totals', 'total');
  const totals: Record<string, number> = {};
  if (t && typeof t === 'object') {
    const tb = first(t, 'balances', 'byAccount', 'accounts') ?? t;
    if (Array.isArray(tb)) tb.forEach((x) => (totals[String(first(x, 'code', 'accountCode', 'accountId', 'key'))] = n(x, 'balance', 'amount')));
    else Object.entries(tb).forEach(([k, v]) => typeof v !== 'object' && (totals[k] = num(v)));
  }
  return {
    accounts: [...accounts.entries()].map(([key, label]) => ({ key, label })),
    rows,
    count: n(raw, 'count', 'total') || rows.length,
    totals,
    grandTotal: t && typeof t === 'object' ? n(t, 'total', 'net', 'grandTotal') : num(t),
    raw,
  };
}

export interface AgingRow {
  key: string;
  partyId: string;
  partyName: string;
  buildingId?: string;
  buckets: number[];
  unappliedCredit: number;
  net: number;
}
export interface ArAging {
  labels: string[];
  rows: AgingRow[];
  totals: { buckets: number[]; unappliedCredit: number; net: number };
  reconciled: boolean | null;
  raw: Any;
}
const bucketLabels = (bounds: number[]) => [...bounds.map((b, i) => (i === 0 ? (b === 0 ? 'Current' : `≤ ${b} days`) : `${bounds[i - 1] + 1}–${b}`)), `${bounds[bounds.length - 1]}+`];
function bucketValues(o: Any, count: number): number[] {
  const b = first(o, 'buckets', 'aging', 'amounts');
  if (Array.isArray(b)) return b.map((x) => (x && typeof x === 'object' ? n(x, 'amount', 'value') : num(x)));
  if (b && typeof b === 'object') return Object.values(b).map(num);
  return Array.from({ length: count }, () => 0);
}
function parseArAging(raw: Any, bounds: number[]): ArAging {
  const labelsRaw = arr(raw, 'buckets', 'bucketLabels', 'labels').filter((x) => typeof x === 'string' || (x && typeof x === 'object' && first(x, 'label')));
  const labels = labelsRaw.length ? labelsRaw.map((x) => (typeof x === 'string' ? x : String(first(x, 'label')))) : bucketLabels(arr(raw, 'bounds').length ? arr(raw, 'bounds').map(num) : bounds);
  const rows = arr(raw, 'rows', 'parties', 'items').map((r, i) => {
    const partyId = String(first(r, 'partyId', 'tenantId', 'id') ?? '');
    return {
      key: `${partyId}-${first(r, 'buildingId') ?? ''}-${i}`,
      partyId,
      partyName: partyLabel('TENANT', partyId, loc(first(r, 'partyName', 'name', 'tenantName'))),
      buildingId: first(r, 'buildingId'),
      buckets: bucketValues(r, labels.length),
      unappliedCredit: n(r, 'unappliedCredit', 'credit'),
      net: n(r, 'net', 'total', 'balance'),
    };
  });
  const t = first(raw, 'totals', 'total') ?? {};
  return {
    labels,
    rows,
    totals: {
      buckets: first(t, 'buckets') ? bucketValues(t, labels.length) : labels.map((_, i) => rows.reduce((a, r) => a + (r.buckets[i] ?? 0), 0)),
      unappliedCredit: first(t, 'unappliedCredit') !== undefined ? n(t, 'unappliedCredit') : rows.reduce((a, r) => a + r.unappliedCredit, 0),
      net: first(t, 'net') !== undefined ? n(t, 'net') : rows.reduce((a, r) => a + r.net, 0),
    },
    reconciled: first(raw, 'reconciled') ?? null,
    raw,
  };
}

export interface IntegrityIssue {
  title: string;
  count: number;
  items: Any[];
}
export interface IntegrityCheck {
  ok: boolean;
  issues: IntegrityIssue[];
  trialBalance: { debit: number; credit: number; balanced: boolean } | null;
  raw: Any;
}
function parseIntegrity(raw: Any): IntegrityCheck {
  const issue = (title: string, key: string): IntegrityIssue => {
    const v = raw?.[key];
    const items = Array.isArray(v) ? v : arr(v, 'items', 'rows');
    return { title, count: Array.isArray(v) ? v.length : n(v, 'count') || items.length, items };
  };
  const tb = first(raw, 'trialBalance');
  return {
    ok: !!first(raw, 'ok'),
    issues: [issue('Unbalanced journals', 'unbalancedJournals'), issue('Account balances that differ from the ledger', 'balanceMismatches'), issue('Lines outside their period', 'linesOutsidePeriod')],
    trialBalance: tb ? { debit: n(tb, 'debit', 'totalDebit'), credit: n(tb, 'credit', 'totalCredit'), balanced: !!first(tb, 'balanced') } : null,
    raw,
  };
}

/* ------------------------------------------------------------------ API */

export type ExportFormat = 'csv' | 'xlsx';
const R = '/accounting/report';
const file = (base: string, f: ExportFormat) => `${base}-${new Date().toISOString().slice(0, 10)}.${f}`;

export interface TbFilter {
  dateFrom: string;
  dateTo: string;
  level?: 'leaf' | 'rollup';
  includeZero?: boolean;
}
export interface PlFilter {
  dateFrom: string;
  dateTo: string;
  columns?: 'total' | 'building';
  buildingIds?: string[];
}
export interface GlFilter {
  dateFrom: string;
  dateTo: string;
  accountIds?: string[];
  buildingId?: string;
  partyType?: PartyType;
  partyId?: string;
  sourceType?: string;
  cursor?: string | null;
  limit?: number;
}
export interface StatementFilter {
  partyType: PartyType;
  partyId: string;
  dateFrom: string;
  dateTo: string;
  buildingId?: string;
}
export interface PartyBalancesFilter {
  partyType: PartyType;
  asOfDate: string;
  nonZeroOnly?: boolean;
  buildingId?: string;
  limit?: number;
  offset?: number;
}
export interface AgingFilter {
  asOfDate: string;
  bounds?: number[];
  buildingId?: string;
  partyId?: string;
}

export const reportsApi = {
  trialBalance: async (f: TbFilter) => parseTrialBalance(await post<Any>(`${R}/trial-balance`, f)),
  profitLoss: async (f: PlFilter) => parseProfitLoss(await post<Any>(`${R}/profit-loss`, f)),
  balanceSheet: async (asOfDate: string) => parseBalanceSheet(await post<Any>(`${R}/balance-sheet`, { asOfDate })),
  generalLedger: async (f: GlFilter) => parseGeneralLedger(await post<Any>(`${R}/general-ledger`, { limit: 200, ...f, cursor: f.cursor ?? undefined })),
  partyStatement: async (f: StatementFilter) => parsePartyStatement(await post<Any>(`${R}/party-statement`, f)),
  partyBalances: async (f: PartyBalancesFilter) => parsePartyBalances(await post<Any>(`${R}/party-balances`, { nonZeroOnly: true, limit: 50, offset: 0, ...f })),
  arAging: async (f: AgingFilter) => {
    const bounds = f.bounds ?? [0, 30, 60, 90];
    return parseArAging(await post<Any>(`${R}/ar-aging`, { ...f, bounds }), bounds);
  },
  integrityCheck: async () => parseIntegrity(await post<Any>(`${R}/integrity-check`, {})),

  /** csv / xlsx download of any report, with the same filters as the screen */
  export: (report: 'trial-balance' | 'profit-loss' | 'balance-sheet' | 'general-ledger' | 'party-statement' | 'party-balances' | 'ar-aging' | 'integrity-check', body: object, format: ExportFormat) =>
    download(`${R}/${report}`, { ...body, format }, file(report, format)),
};

/* ------------------------------------------------------------------ opening balances + catch-up */

export interface OpeningLine {
  accountId: string;
  debit?: string | null;
  credit?: string | null;
  description?: string | null;
  partyType?: PartyType | null;
  partyId?: string | null;
  buildingId?: string | null;
}
export interface OpeningStream {
  section: string;
  buildingId: string | null;
  sourceType?: string;
  sourceId?: string;
  revision?: number;
  eventCode?: string;
  postStatus?: string;
  debitTotal?: string | number;
  creditTotal?: string | number;
  lineCount?: number;
}
export interface OpeningState {
  goLiveDate: string | null;
  streams: OpeningStream[];
  manualLines: OpeningLine[];
}
export type OpeningWarning = string | { code?: string; message?: string; [k: string]: unknown };
export interface OpeningPreview {
  goLiveDate: string | null;
  sections: Any[];
  changes: Any[];
  balancingEquity: Any;
  postedBalancingEquity?: Any;
  warnings: OpeningWarning[];
  booksCheck: Any[];
  lines?: Any[];
}
export interface OpeningPostResult {
  goLiveDate: string | null;
  posted: { section: string; buildingId: string | null; eventCode: string; revision: number; postStatus: string; voucherNo?: string }[];
  unchanged: Any[];
  warnings: OpeningWarning[];
  booksCheck: Any[];
}
export interface CatchUpPart {
  scanned: number;
  enqueued: number;
  baselined: number;
  unchanged: number;
  errors: { invoiceId?: string; paymentId?: string; code?: string; message?: string }[] | number;
}
export interface CatchUpResult {
  dryRun: boolean;
  invoices?: CatchUpPart;
  payments?: CatchUpPart;
}

export const warningCode = (w: OpeningWarning) => (typeof w === 'string' ? w : String(w.code ?? w.message ?? ''));

/* ------------------------------------------------------------------ building P&L (cash view, /finance/report) */

/**
 * One building (or one month of one building) in the cash P&L: money received against supplier payments,
 * by payment date. `figures` holds every amount the backend sent, flattened (e.g. `collected.rent` → `collected_rent`),
 * so new categories show up without a code change.
 */
export interface CashPnlRow {
  month: string | null;
  buildingId: string | null;
  buildingName: string;
  totalCollected: number;
  expensesPaid: number;
  netCash: number;
  /** building charges collected ÷ expenses paid, in percent; null when nothing was paid */
  recoveryPercent: number | null;
  heldForLandlords: number;
  figures: Record<string, number>;
  /** collected vs paid per expense category (building rows only) */
  categories: { id: string; name: string; collected: number; paid: number }[];
}

export interface CashPnl {
  rows: CashPnlRow[];
  buildings: CashPnlRow[];
  totals: CashPnlRow | null;
  fromMonth: string | null;
  toMonth: string | null;
  raw: unknown;
}

export interface CashPnlFilter {
  fromMonth?: string;
  toMonth?: string;
  buildingId?: string;
}

const PNL_SKIP = new Set(['month', 'period', 'buildingid', 'building', 'buildingname', 'name', 'id', 'recoverypercent', 'recoverypct', 'frommonth', 'tomonth']);
const snake = (k: string) => k.replace(/([a-z0-9])([A-Z])/g, '$1_$2').toLowerCase();

/** every numeric leaf, keyed by its path; arrays of {name/category, amount} become one key per entry */
function flattenAmounts(o: Any, prefix = '', out: Record<string, number> = {}) {
  if (!o || typeof o !== 'object') return out;
  if (Array.isArray(o)) {
    o.forEach((e, i) => {
      const label = first(e, 'code', 'category', 'categoryCode', 'key', 'type') ?? (loc(first(e, 'name', 'label')) || String(i));
      const amount = first(e, 'amount', 'total', 'value');
      const key = (prefix ? `${prefix}_` : '') + snake(String(label)).replace(/\s+/g, '_');
      if (amount !== undefined && (typeof amount === 'number' || (typeof amount === 'string' && amount.trim() !== '' && !isNaN(Number(amount))))) out[key] = (out[key] ?? 0) + num(amount);
      else flattenAmounts(e, key, out);
    });
    return out;
  }
  for (const [k, v] of Object.entries(o)) {
    const key = (prefix ? `${prefix}_` : '') + snake(k);
    if (!prefix && PNL_SKIP.has(k.toLowerCase())) continue;
    if (typeof v === 'number' || (typeof v === 'string' && v.trim() !== '' && !isNaN(Number(v)) && !/^\d{4}-\d{2}/.test(v))) out[key] = num(v);
    else if (v && typeof v === 'object' && !/building|period/i.test(k)) flattenAmounts(v, key, out);
  }
  return out;
}

function parseCashRow(o: Any): CashPnlRow {
  const buildingId = (first(o, 'buildingId', 'building.id') as string | undefined) ?? null;
  const rec = first(o, 'recoveryPercent', 'recoveryPct');
  return {
    month: (first(o, 'month', 'period') as string | undefined)?.slice(0, 7) ?? null,
    buildingId,
    buildingName: loc(first(o, 'buildingName', 'building.name', 'name')) || (buildingId ? liveLookups.buildingName(buildingId) : ''),
    totalCollected: n(o, 'totalCollected', 'collected.total', 'income.total'),
    expensesPaid: n(o, 'expensesPaid', 'expenses.total', 'totalExpenses'),
    netCash: n(o, 'netCash', 'net'),
    recoveryPercent: rec == null || rec === '' ? null : num(rec),
    heldForLandlords: n(o, 'heldForLandlords', 'heldForLandlord'),
    figures: flattenAmounts(o),
    categories: arr(o?.categories ?? [], 'rows').map((c) => ({
      id: String(c.expenseCategoryId ?? c.categoryCode ?? loc(c.categoryName)),
      name: loc(c.categoryName) || String(c.categoryCode ?? 'Uncategorised'),
      collected: n(c, 'collected'),
      paid: n(c, 'paid'),
    })),
  };
}

export function parseCashPnl(raw: Any): CashPnl {
  const totalsRaw = first(raw, 'totals', 'total', 'summary');
  return {
    rows: arr(raw, 'rows', 'months').map(parseCashRow),
    buildings: arr(raw, 'buildings', 'byBuilding').map(parseCashRow),
    totals: totalsRaw && typeof totalsRaw === 'object' ? parseCashRow(totalsRaw) : null,
    fromMonth: (first(raw, 'fromMonth', 'from') as string | undefined) ?? null,
    toMonth: (first(raw, 'toMonth', 'to') as string | undefined) ?? null,
    raw,
  };
}

/* ------------------------------------------------------------------ expense / collection reports (live) */

export interface ExpenseSummaryRow {
  month: string;
  buildingId: string;
  buildingName: string;
  categoryId: string;
  categoryName: string;
  buildingCost: number;
  taxAmount: number;
  unitCount: number;
  unitCost: number | null;
}
export interface CollectionMetrics {
  invoiceCount: number;
  billed: number;
  discounts: number;
  waived: number;
  collected: number;
  outstanding: number;
  overdue: number;
}
const metrics = (m: Any): CollectionMetrics => ({
  invoiceCount: num(m?.invoiceCount),
  billed: num(m?.billed),
  discounts: num(m?.discounts),
  waived: num(m?.waived),
  collected: num(m?.collected),
  outstanding: num(m?.outstanding),
  overdue: num(m?.overdue),
});
export interface SupplierOutstandingRow {
  vendorId: string;
  vendorName: string;
  billCount: number;
  outstanding: number;
  buckets: Record<string, number>;
}

export const financeReportsApi = {
  /** /expense/report/building-expense-summary: approved supplier cost per building and category for a month range */
  expenseSummary: async (f: { fromMonth: string; toMonth: string; buildingId?: string }) => {
    const r = await post<Any>('/expense/report/building-expense-summary', f);
    const rows: ExpenseSummaryRow[] = arr(r, 'rows').map((x) => ({
      month: String(x.month ?? ''),
      buildingId: x.buildingId,
      buildingName: loc(x.buildingName) || liveLookups.buildingName(x.buildingId),
      categoryId: x.expenseCategoryId,
      categoryName: loc(x.categoryName) || String(x.categoryCode ?? '—'),
      buildingCost: num(x.buildingCost),
      taxAmount: num(x.taxAmount),
      unitCount: num(x.unitCount),
      unitCost: x.unitCost == null ? null : num(x.unitCost),
    }));
    return { rows, totals: { buildingCost: num(r?.totals?.buildingCost), taxAmount: num(r?.totals?.taxAmount) } };
  },
  /** /collection/report/summary: billed / collected / outstanding for invoices issued in the range */
  collectionSummary: async (f: { fromDate: string; toDate: string; buildingId?: string; payerType?: string; invoiceType?: string }) => {
    const r = await post<Any>('/collection/report/summary', f);
    return {
      currencyCode: String(r?.currencyCode ?? 'AED'),
      totals: metrics(r?.totals),
      byPayerType: arr(r, 'byPayerType').map((x) => ({ payerType: String(x.payerType), ...metrics(x) })),
      byInvoiceType: arr(r, 'byInvoiceType').map((x) => ({ invoiceType: String(x.invoiceType), ...metrics(x) })),
      byCategory: arr(r, 'byCategory').map((x) => ({
        categoryId: x.categoryId as string | null,
        name: loc(x.categoryName) || String(x.categoryCode ?? 'Uncategorised'),
        lineCount: num(x.lineCount),
        amount: num(x.amount),
        taxAmount: num(x.taxAmount),
        total: num(x.total),
      })),
    };
  },
  /** /expense/report/supplier-outstanding: what is owed to each supplier at a date, with aging buckets */
  supplierOutstanding: async (f: { asOfDate?: string; buildingId?: string; vendorId?: string }) => {
    const r = await post<Any>('/expense/report/supplier-outstanding', f);
    const buckets: { key: string; label: string }[] = arr(r, 'buckets').map((b) => ({ key: String(b.key), label: String(b.label ?? b.key) }));
    const rows: SupplierOutstandingRow[] = arr(r, 'suppliers').map((x) => ({
      vendorId: x.vendorId,
      vendorName: String(x.vendorName ?? '—'),
      billCount: num(x.billCount),
      outstanding: num(x.outstanding),
      buckets: Object.fromEntries(Object.entries(x.buckets ?? {}).map(([k, v]) => [k, num(v)])),
    }));
    return { asOfDate: String(r?.asOfDate ?? ''), buckets, rows };
  },
  exportCollectionSummary: (f: { fromDate: string; toDate: string; buildingId?: string; payerType?: string; invoiceType?: string }) =>
    download('/collection/report/summary', { ...f, format: 'xlsx' }, `collection-summary-${f.fromDate}-${f.toDate}.xlsx`),
  exportSupplierOutstanding: (f: { asOfDate?: string; buildingId?: string; vendorId?: string }, format: 'csv' | 'xlsx') =>
    download('/expense/report/supplier-outstanding', { ...f, format }, `supplier-outstanding.${format}`),
  /** the open bills behind one supplier's balance */
  supplierOutstandingBills: async (f: { vendorId: string; asOfDate?: string; buildingId?: string }) => {
    const r = await post<Any>('/expense/report/supplier-outstanding/bills', { ...f, limit: 200, offset: 0 });
    return arr(r, 'rows').map((b) => ({
      billId: String(b.billId),
      billNumber: String(b.billNumber ?? ''),
      reference: String(b.vendorInvoiceNumber ?? ''),
      billDate: String(b.billDate ?? ''),
      dueDate: String(b.dueDate ?? ''),
      total: num(b.totalAmount),
      outstanding: num(b.outstanding),
      daysPastDue: num(b.daysPastDue),
    }));
  },
  buildingPnl: async (f: CashPnlFilter) => parseCashPnl(await post<Any>('/finance/report/building-pnl', f)),
};

/* ------------------------------------------------------------------ unit view + unit statement */

export type UnitRentStatus = 'NO_RENT' | 'PENDING' | 'COMPLETE';

export interface UnitMoney {
  rentBilled: number;
  rentPaid: number;
  rentOutstanding: number;
  chargesBilled: number;
  chargesPaid: number;
  chargesOutstanding: number;
  expense: number;
  net: number;
}

export interface UnitViewRow extends UnitMoney {
  propertyId: string;
  unit: string;
  building: string;
  tenant: string;
  rentStatus: string;
}

const unitMoney = (o: Any): UnitMoney => ({
  rentBilled: n(o, 'rentBilled', 'rent.billed'),
  rentPaid: n(o, 'rentPaid', 'rent.paid'),
  rentOutstanding: n(o, 'rentOutstanding', 'rent.outstanding'),
  chargesBilled: n(o, 'chargesBilled', 'chargeBilled', 'buildingChargesBilled', 'charges.billed', 'buildingCharges.billed'),
  chargesPaid: n(o, 'chargesPaid', 'chargePaid', 'buildingChargesPaid', 'charges.paid', 'buildingCharges.paid'),
  chargesOutstanding: n(o, 'chargesOutstanding', 'chargeOutstanding', 'buildingChargesOutstanding', 'charges.outstanding', 'buildingCharges.outstanding'),
  expense: n(o, 'expenseAllocated', 'allocatedExpense', 'expense', 'expenses'),
  net: n(o, 'net', 'netAmount'),
});

const person = (p: Any) => (typeof p === 'string' ? p : p ? [loc(p.firstName), loc(p.lastName)].filter(Boolean).join(' ') || loc(p.name) || p.email || '' : '');

const unitViewRow = (r: Any): UnitViewRow => {
  const propertyId = String(first(r, 'propertyId', 'property.id', 'unitId', 'id') ?? '');
  const buildingId = first(r, 'buildingId', 'building.id', 'property.buildingId');
  return {
    ...unitMoney(r),
    propertyId,
    unit: String(first(r, 'unit', 'unitNumber', 'property.unit') ?? '') || loc(first(r, 'unitName', 'propertyName', 'property.name')) || liveLookups.unitLabel(propertyId),
    building: loc(first(r, 'buildingName', 'building.name')) || (buildingId ? liveLookups.buildingName(buildingId) : '—'),
    tenant: loc(first(r, 'tenantName')) || person(first(r, 'tenant')) || '',
    rentStatus: String(first(r, 'rentStatus') ?? 'NO_RENT'),
  };
};

export interface UnitStatementLine {
  key: string;
  reference: string;
  description: string;
  date: string;
  status: string;
  billed: number;
  paid: number;
  outstanding: number;
}

const statementLine = (r: Any, i: number): UnitStatementLine => ({
  key: String(first(r, 'id', 'invoiceId', 'billId') ?? i) + `-${i}`,
  reference: String(first(r, 'invoiceNumber', 'billNumber', 'reference', 'invoice.invoiceNumber', 'bill.billNumber') ?? ''),
  description: loc(first(r, 'description', 'name', 'chargeName', 'categoryName', 'category.name', 'expenseCategory.name')) || String(first(r, 'invoiceType', 'chargeType') ?? ''),
  date: String(first(r, 'periodStart', 'date', 'billDate', 'month', 'dueDate', 'issueDate') ?? ''),
  status: String(first(r, 'invoiceStatus', 'billStatus', 'status') ?? ''),
  billed: n(r, 'billed', 'totalAmount', 'allocatedAmount', 'amount', 'total'),
  paid: n(r, 'paid', 'paidAmount'),
  outstanding: n(r, 'outstanding', 'balanceAmount', 'balance'),
});

export const unitReportsApi = {
  view: async (f: { fromMonth?: string; toMonth?: string; buildingId?: string; rentStatus?: string; search?: string; limit: number; offset: number }) => {
    const raw: Any = await post('/finance/report/unit-view', f);
    const rows = arr(raw, 'rows', 'units', 'data').map(unitViewRow);
    const totals = first(raw, 'totals', 'total');
    return { rows, count: num(first(raw, 'count', 'totalCount') ?? rows.length), totals: totals ? unitMoney(totals) : null, raw };
  },
  exportView: (f: object) => download('/finance/report/unit-view', { ...f, format: 'xlsx' }, 'unit-view.xlsx'),
  statement: async (propertyId: string, fromMonth: string, toMonth: string) => {
    const raw: Any = await post('/finance/report/unit-statement', { propertyId, fromMonth, toMonth, format: 'json' });
    const totals = first(raw, 'totals', 'total');
    return {
      rent: arr(raw, 'rentInvoices', 'rent.invoices', 'rent').map(statementLine),
      charges: arr(raw, 'chargeLines', 'buildingCharges', 'charges.lines', 'charges').map(statementLine),
      expenses: arr(raw, 'expenseAllocations', 'expenses', 'expense.allocations').map(statementLine),
      totals: totals ? unitMoney(totals) : null,
      raw,
    };
  },
  exportStatement: (propertyId: string, fromMonth: string, toMonth: string, format: 'xlsx' | 'pdf') =>
    download('/finance/report/unit-statement', { propertyId, fromMonth, toMonth, format }, `unit-statement.${format}`),
};

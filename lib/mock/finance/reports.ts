/**
 * MOCK REPORTS — computed in the browser from the mock data. On the backend these are
 * finance/* and accounting/report/* endpoints; the return shapes are what the pages expect.
 */
import type { AccountType, JournalEntry, PartyType } from '@/lib/finance/types';
import { BUILDINGS, DEMO_TODAY, PEOPLE, round2, unitsOf } from './common';
import { EXPENSE_BILLS, EXPENSE_CATEGORIES, EXPENSE_CONTRACTS, EXPENSE_VENDORS } from './expense';
import { COLLECTION_CATEGORIES, COLLECTION_INVOICES } from './collection';
import { ACCOUNTS, DEPOSIT_AGREEMENTS, DEPOSIT_TXNS, JOURNALS, accountType } from './accounting';

const posted = () => JOURNALS.filter((j) => j.journalStatus !== 'DRAFT');
const glLines = (filter?: (j: JournalEntry) => boolean) =>
  posted()
    .filter((j) => !filter || filter(j))
    .flatMap((j) => j.lines.map((l) => ({ ...l, journal: j, date: j.postingDate })));

const NORMAL_DEBIT: Record<AccountType, boolean> = { ASSET: true, EXPENSE: true, LIABILITY: false, EQUITY: false, REVENUE: false };

/* ---------------- finance ---------------- */

export interface ExpenseSummaryRow {
  buildingId: string;
  categoryId: string;
  vendorId: string;
  totalCost: number; // whole supplier bill (all buildings)
  buildingCost: number;
  units: number;
  unitCost: number;
}

/** Client sheet: Property | Expenses | Provider | Total cost/month | Building cost/month | Unit cost/building/month */
export function buildingExpenseSummary(month: string, buildingId?: string): ExpenseSummaryRow[] {
  const rows: ExpenseSummaryRow[] = [];
  const bills = EXPENSE_BILLS.filter((b) => b.billStatus !== 'CANCELLED' && b.billStatus !== 'DRAFT' && (b.periodStart ?? b.billDate).startsWith(month));
  for (const bill of bills) {
    for (const l of bill.lines) {
      if (buildingId && l.buildingId !== buildingId) continue;
      const key = rows.find((r) => r.buildingId === l.buildingId && r.categoryId === l.expenseCategoryId && r.vendorId === bill.vendorId);
      const units = unitsOf(l.buildingId).length;
      if (key) {
        key.totalCost += bill.subtotal;
        key.buildingCost += l.amount;
        key.unitCost = round2(key.buildingCost / units);
      } else
        rows.push({ buildingId: l.buildingId, categoryId: l.expenseCategoryId, vendorId: bill.vendorId, totalCost: bill.subtotal, buildingCost: l.amount, units, unitCost: round2(l.amount / units) });
    }
  }
  return rows.sort((a, b) => a.buildingId.localeCompare(b.buildingId) || a.categoryId.localeCompare(b.categoryId));
}

export interface CollectionSummaryRow {
  categoryId: string;
  payerType: 'TENANT' | 'LANDLORD';
  invoices: number;
  billed: number;
  collected: number;
  outstanding: number;
}

export function collectionSummary(month: string, buildingId?: string): CollectionSummaryRow[] {
  const map = new Map<string, CollectionSummaryRow>();
  for (const inv of COLLECTION_INVOICES) {
    if (!inv.periodStart.startsWith(month) || (buildingId && inv.buildingId !== buildingId) || inv.invoiceStatus === 'CANCELLED') continue;
    const ratio = inv.totalAmount ? inv.paidAmount / inv.totalAmount : 0;
    const seen = new Set<string>();
    for (const it of inv.items) {
      const k = `${it.collectionCategoryId}|${inv.payerType}`;
      const r = map.get(k) ?? { categoryId: it.collectionCategoryId ?? '', payerType: inv.payerType, invoices: 0, billed: 0, collected: 0, outstanding: 0 };
      const gross = it.amount + it.taxAmount;
      r.billed = round2(r.billed + gross);
      r.collected = round2(r.collected + gross * ratio);
      r.outstanding = round2(r.billed - r.collected);
      if (!seen.has(k)) {
        r.invoices++;
        seen.add(k);
      }
      map.set(k, r);
    }
  }
  return [...map.values()];
}

export interface PnlRow {
  buildingId: string;
  rentIncome: number;
  chargeIncome: number;
  otherIncome: number;
  totalIncome: number;
  expenses: number;
  net: number;
  recoverableCost: number;
  recovered: number;
  recoveryPct: number | null;
  margin: number | null;
}

export function buildingPnl(from: string, to: string): PnlRow[] {
  const lines = glLines((j) => j.postingDate >= from && j.postingDate <= to);
  return BUILDINGS.map((b) => {
    const bl = lines.filter((l) => l.buildingId === b.id);
    const sum = (codes: string[] | ((c: string) => boolean)) =>
      round2(bl.filter((l) => (typeof codes === 'function' ? codes(l.accountCode) : codes.includes(l.accountCode))).reduce((a, l) => a + l.credit - l.debit, 0));
    const rentIncome = sum(['RENT_INCOME', 'RENT_DISCOUNT', 'RENT_WAIVER']);
    const chargeIncome = sum(['SERVICE_CHARGE_INCOME', 'PARKING_INCOME', 'COST_RECOVERY_INCOME', 'UTILITY_RECOVERY_INCOME']);
    const otherIncome = sum((c) => accountType(c) === 'REVENUE' && !['RENT_INCOME', 'RENT_DISCOUNT', 'RENT_WAIVER', 'SERVICE_CHARGE_INCOME', 'PARKING_INCOME', 'COST_RECOVERY_INCOME', 'UTILITY_RECOVERY_INCOME'].includes(c));
    const expenses = -sum((c) => accountType(c) === 'EXPENSE');
    const recoverableCost = round2(
      EXPENSE_BILLS.filter((x) => x.approvedAt && x.billDate >= from && x.billDate <= to)
        .flatMap((x) => x.lines)
        .filter((l) => l.buildingId === b.id && l.isRecoverable)
        .reduce((a, l) => a + l.amount, 0)
    );
    const recovered = sum(['SERVICE_CHARGE_INCOME', 'COST_RECOVERY_INCOME']);
    const totalIncome = round2(rentIncome + chargeIncome + otherIncome);
    return {
      buildingId: b.id,
      rentIncome,
      chargeIncome,
      otherIncome,
      totalIncome,
      expenses: round2(expenses),
      net: round2(totalIncome - expenses),
      recoverableCost,
      recovered,
      recoveryPct: recoverableCost ? Math.round((recovered / recoverableCost) * 100) : null,
      margin: totalIncome ? Math.round(((totalIncome - expenses) / totalIncome) * 100) : null,
    };
  });
}

export interface VendorOutstandingRow {
  vendorId: string;
  bills: number;
  billed: number;
  paid: number;
  outstanding: number;
  overdue: number;
  current: number;
  d30: number;
  d60: number;
  d90: number;
}

const daysBetween = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 86400000);

export function vendorOutstanding(asOf = DEMO_TODAY): VendorOutstandingRow[] {
  return EXPENSE_VENDORS.map((v) => {
    const bills = EXPENSE_BILLS.filter((b) => b.vendorId === v.id && b.approvedAt);
    const r: VendorOutstandingRow = { vendorId: v.id, bills: bills.length, billed: 0, paid: 0, outstanding: 0, overdue: 0, current: 0, d30: 0, d60: 0, d90: 0 };
    for (const b of bills) {
      r.billed += b.totalAmount;
      r.paid += b.paidAmount;
      r.outstanding += b.balanceAmount;
      if (!b.balanceAmount) continue;
      const late = daysBetween(b.dueDate, asOf);
      if (late > 0) r.overdue += b.balanceAmount;
      if (late <= 0) r.current += b.balanceAmount;
      else if (late <= 30) r.d30 += b.balanceAmount;
      else if (late <= 60) r.d60 += b.balanceAmount;
      else r.d90 += b.balanceAmount;
    }
    return r;
  }).filter((r) => r.bills > 0);
}

/* ---------------- accounting ---------------- */

export interface TbRow {
  code: string;
  name: string;
  type: AccountType;
  debit: number;
  credit: number;
}

export function trialBalance(from: string, to: string, buildingId?: string): TbRow[] {
  const lines = glLines((j) => j.postingDate >= from && j.postingDate <= to).filter((l) => !buildingId || l.buildingId === buildingId);
  return ACCOUNTS.filter((a) => a.isPostingAllowed)
    .map((a) => {
      const net = round2(lines.filter((l) => l.accountCode === a.code).reduce((s, l) => s + l.debit - l.credit, 0));
      return { code: a.code, name: a.name, type: a.type, debit: net > 0 ? net : 0, credit: net < 0 ? -net : 0 };
    })
    .filter((r) => r.debit || r.credit);
}

export interface GlRow {
  date: string;
  voucherNo: string;
  journalId: string;
  narration: string;
  buildingId: string | null;
  partyId: string | null;
  debit: number;
  credit: number;
  balance: number;
}

export function generalLedger(accountCode: string, from: string, to: string, filter?: { buildingId?: string; partyId?: string }): { opening: number; rows: GlRow[]; closing: number } {
  const normalDebit = NORMAL_DEBIT[accountType(accountCode)];
  const sign = (d: number, c: number) => (normalDebit ? d - c : c - d);
  const all = glLines()
    .filter((l) => l.accountCode === accountCode)
    .filter((l) => !filter?.buildingId || l.buildingId === filter.buildingId)
    .filter((l) => !filter?.partyId || l.partyId === filter.partyId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.journal.voucherNo.localeCompare(b.journal.voucherNo));
  const opening = round2(all.filter((l) => l.date < from).reduce((a, l) => a + sign(l.debit, l.credit), 0));
  let bal = opening;
  const rows = all
    .filter((l) => l.date >= from && l.date <= to)
    .map((l) => {
      bal = round2(bal + sign(l.debit, l.credit));
      return { date: l.date, voucherNo: l.journal.voucherNo, journalId: l.journal.id, narration: l.description || l.journal.narration, buildingId: l.buildingId, partyId: l.partyId, debit: l.debit, credit: l.credit, balance: bal };
    });
  return { opening, rows, closing: bal };
}

export interface StatementSection {
  code: string;
  name: string;
  amount: number;
}

export function profitLoss(from: string, to: string, buildingId?: string) {
  const tb = trialBalance(from, to, buildingId);
  const revenue: StatementSection[] = tb.filter((r) => r.type === 'REVENUE').map((r) => ({ code: r.code, name: r.name, amount: round2(r.credit - r.debit) }));
  const expenses: StatementSection[] = tb.filter((r) => r.type === 'EXPENSE').map((r) => ({ code: r.code, name: r.name, amount: round2(r.debit - r.credit) }));
  const totalRevenue = round2(revenue.reduce((a, r) => a + r.amount, 0));
  const totalExpenses = round2(expenses.reduce((a, r) => a + r.amount, 0));
  return { revenue, expenses, totalRevenue, totalExpenses, net: round2(totalRevenue - totalExpenses) };
}

export function balanceSheet(asOf: string) {
  const tb = trialBalance('1900-01-01', asOf);
  const pick = (t: AccountType, debitNormal: boolean) =>
    tb.filter((r) => r.type === t).map<StatementSection>((r) => ({ code: r.code, name: r.name, amount: round2(debitNormal ? r.debit - r.credit : r.credit - r.debit) }));
  const assets = pick('ASSET', true);
  const liabilities = pick('LIABILITY', false);
  const equity = pick('EQUITY', false);
  const pl = profitLoss(`${asOf.slice(0, 4)}-01-01`, asOf);
  equity.push({ code: 'CURRENT_YEAR_EARNINGS', name: 'Current year earnings (unclosed)', amount: pl.net });
  const total = (s: StatementSection[]) => round2(s.reduce((a, r) => a + r.amount, 0));
  return { assets, liabilities, equity, totalAssets: total(assets), totalLiabilities: total(liabilities), totalEquity: total(equity) };
}

export interface StatementRow {
  date: string;
  voucherNo: string;
  journalId: string;
  description: string;
  accountCode: string;
  debit: number;
  credit: number;
  balance: number;
}

/** Party statement across the control accounts (AR, landlord payable, vendor payable, deposits). */
export function partyStatement(partyType: PartyType, partyId: string, from: string, to: string) {
  const lines = glLines()
    .filter((l) => l.partyId === partyId && (l.partyType === partyType || partyType === 'OTHER'))
    .sort((a, b) => a.date.localeCompare(b.date));
  // positive balance = party owes us
  const eff = (l: { debit: number; credit: number }) => l.debit - l.credit;
  const opening = round2(lines.filter((l) => l.date < from).reduce((a, l) => a + eff(l), 0));
  let bal = opening;
  const rows: StatementRow[] = lines
    .filter((l) => l.date >= from && l.date <= to)
    .map((l) => {
      bal = round2(bal + eff(l));
      return { date: l.date, voucherNo: l.journal.voucherNo, journalId: l.journal.id, description: l.description || l.journal.narration, accountCode: l.accountCode, debit: l.debit, credit: l.credit, balance: bal };
    });
  return { opening, rows, closing: bal };
}

export interface AgingRow {
  partyId: string;
  partyType: PartyType;
  current: number;
  d30: number;
  d60: number;
  d90: number;
  over90: number;
  total: number;
}

/** AR aging: FIFO-match receipts against charges on TENANT_RECEIVABLE per party. */
export function arAging(asOf = DEMO_TODAY, buildingId?: string): AgingRow[] {
  const lines = glLines((j) => j.postingDate <= asOf).filter((l) => l.accountCode === 'TENANT_RECEIVABLE' && l.partyId && (!buildingId || l.buildingId === buildingId));
  const byParty = new Map<string, typeof lines>();
  lines.forEach((l) => byParty.set(l.partyId!, [...(byParty.get(l.partyId!) ?? []), l]));
  const out: AgingRow[] = [];
  for (const [partyId, ls] of byParty) {
    const charges = ls.filter((l) => l.debit > 0).sort((a, b) => a.date.localeCompare(b.date)).map((l) => ({ date: l.date, left: l.debit }));
    let credit = ls.reduce((a, l) => a + l.credit, 0);
    for (const c of charges) {
      const use = Math.min(c.left, credit);
      c.left = round2(c.left - use);
      credit -= use;
    }
    const r: AgingRow = { partyId, partyType: ls[0].partyType ?? 'TENANT', current: 0, d30: 0, d60: 0, d90: 0, over90: 0, total: 0 };
    for (const c of charges.filter((x) => x.left > 0)) {
      const age = daysBetween(c.date, asOf);
      if (age <= 15) r.current += c.left;
      else if (age <= 45) r.d30 += c.left;
      else if (age <= 75) r.d60 += c.left;
      else if (age <= 105) r.d90 += c.left;
      else r.over90 += c.left;
      r.total += c.left;
    }
    (['current', 'd30', 'd60', 'd90', 'over90', 'total'] as const).forEach((k) => (r[k] = round2(r[k])));
    if (r.total > 0) out.push(r);
  }
  return out.sort((a, b) => b.total - a.total);
}

/** Ledger AR vs. open invoice balances per building (shows the gap left by failed postings). */
export function arReconciliation(asOf = DEMO_TODAY) {
  return BUILDINGS.map((b) => {
    const ledger = round2(arAging(asOf, b.id).reduce((a, r) => a + r.total, 0));
    const pendingGap = b.id === 'b2' ? 1250 : 0; // RCPT-5061 failed to post (see posting queue)
    const invoices = round2(ledger - pendingGap);
    return { buildingId: b.id, ledger, invoices, difference: round2(ledger - invoices), note: pendingGap ? 'Receipt RCPT-5061 recorded but its journal failed to post' : '' };
  });
}

export function depositRegister() {
  return DEPOSIT_AGREEMENTS.map((a) => {
    const txns = DEPOSIT_TXNS.filter((t) => t.agreementRef === a.agreementRef);
    const sum = (t: string) => round2(txns.filter((x) => x.txnType === t).reduce((s, x) => s + x.amount, 0));
    const collected = sum('COLLECT');
    const refunded = sum('REFUND');
    const damages = sum('APPLY_DAMAGES');
    const applied = sum('APPLY_INVOICE');
    const forfeited = sum('FORFEIT');
    const held = round2(collected - refunded - damages - applied - forfeited);
    const depositStatus = held === 0 ? (forfeited ? 'FORFEITED' : 'SETTLED') : held < a.securityDeposit ? 'PARTIALLY_HELD' : 'HELD';
    return { ...a, collected, refunded, damages, applied, forfeited, held, depositStatus };
  });
}

export const partyOptions = (type: PartyType) =>
  type === 'VENDOR' ? EXPENSE_VENDORS.map((v) => ({ value: v.id, label: v.name })) : PEOPLE.filter((p) => p.type === type).map((p) => ({ value: p.id, label: p.name }));

export const contractsForVendor = (vendorId: string) => EXPENSE_CONTRACTS.filter((c) => c.vendorId === vendorId);
export const collectionCategoryName = (id: string | null | undefined) => COLLECTION_CATEGORIES.find((c) => c.id === id)?.name ?? '—';

/** Usage per collection category: active charges and what was billed / collected (excl. rent, which lives in the Rent module). */
export function collectionCategoryUsage() {
  return COLLECTION_CATEGORIES.map((c) => {
    let billed = 0;
    let collected = 0;
    for (const inv of COLLECTION_INVOICES) {
      if (inv.invoiceStatus === 'CANCELLED') continue;
      const ratio = inv.totalAmount ? inv.paidAmount / inv.totalAmount : 0;
      for (const it of inv.items) {
        if (it.collectionCategoryId !== c.id) continue;
        const gross = it.amount + it.taxAmount;
        billed += gross;
        collected += gross * ratio;
      }
      if (c.code === 'LATE_FEE') {
        billed += inv.lateFeeAmount;
        collected += inv.lateFeeAmount * ratio;
      }
    }
    return { categoryId: c.id, billed: round2(billed), collected: round2(collected) };
  });
}

export const categoryName = (id: string | null | undefined) => EXPENSE_CATEGORIES.find((c) => c.id === id)?.name ?? '—';

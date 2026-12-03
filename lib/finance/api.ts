/**
 * Data layer for the Expense / Collection / Finance / Accounting pages.
 *
 * Every function here returns MOCK data today (see lib/mock/finance/*). When the backend
 * ships, replace each body with the real call, e.g.
 *
 *   listBills: (f) => axiosInstance.post('/expense/bill/list', f).then((r) => r.data.data)
 *
 * The comment above each group names the endpoint from the design doc (§6). Pages only
 * import from this file, so nothing else needs to change.
 */
import * as common from '@/lib/mock/finance/common';
import * as exp from '@/lib/mock/finance/expense';
import * as col from '@/lib/mock/finance/collection';
import * as acc from '@/lib/mock/finance/accounting';
import * as rep from '@/lib/mock/finance/reports';
import type { PartyType } from './types';

const LATENCY = 250;
const respond = <T>(v: T): Promise<T> => new Promise((r) => setTimeout(() => r(structuredClone(v)), LATENCY));

export const IS_MOCK = true;
export const CURRENCY = common.CURRENCY;

/* ---------- lookups (existing APIs: building/list, property/list, landlord/list, tenant/list) ---------- */
export const lookups = {
  buildings: common.BUILDINGS,
  units: common.UNITS,
  landlords: common.LANDLORDS,
  tenants: common.TENANTS,
  buildingName: common.buildingName,
  unitLabel: common.unitLabel,
  unitById: common.unitById,
  unitsOf: common.unitsOf,
  personName: common.personName,
  personById: common.personById,
  categoryName: rep.categoryName,
  collectionCategoryName: rep.collectionCategoryName,
  vendorName: (id: string | null | undefined) => exp.EXPENSE_VENDORS.find((v) => v.id === id)?.name ?? '—',
  accountName: acc.accountName,
  partyName: (type: PartyType | null | undefined, id: string | null | undefined) =>
    !id ? '—' : type === 'VENDOR' ? exp.EXPENSE_VENDORS.find((v) => v.id === id)?.name ?? id : common.personName(id),
  partyOptions: rep.partyOptions,
  today: common.DEMO_TODAY,
};

/* ---------- Expense: /domain/expense/* ---------- */
export const expenseApi = {
  listCategories: () => respond(exp.EXPENSE_CATEGORIES),
  listVendors: () => respond(exp.EXPENSE_VENDORS),
  listContracts: () => respond(exp.EXPENSE_CONTRACTS),
  getContract: (id: string) => respond(exp.EXPENSE_CONTRACTS.find((c) => c.id === id) ?? null),
  listBills: () => respond(exp.EXPENSE_BILLS),
  getBill: (id: string) => respond(exp.EXPENSE_BILLS.find((b) => b.id === id) ?? null),
  listPayments: () => respond(exp.EXPENSE_PAYMENTS),
  /** preview of expenseUnitAllocations for a bill line (server writes them on approve) */
  allocateLine: exp.allocateLine,
  contractBuildingAmounts: exp.contractBuildingAmounts,
};

/* ---------- Collection: /domain/collection/* ---------- */
export const collectionApi = {
  listCategories: () => respond(col.COLLECTION_CATEGORIES),
  categoryUsage: () => respond(rep.collectionCategoryUsage()),
  listCharges: () => respond(col.BUILDING_CHARGES),
  listOverrides: () => respond(col.CHARGE_OVERRIDES),
  chargeAmountForUnit: col.chargeAmountForUnit,
  /** collection invoices plus rent invoices, so every income category can be followed in one list */
  listInvoices: () => respond([...col.COLLECTION_INVOICES, ...acc.RENT_INVOICES].sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.invoiceNumber.localeCompare(a.invoiceNumber))),
  getInvoice: (id: string) => respond([...col.COLLECTION_INVOICES, ...acc.RENT_INVOICES].find((i) => i.id === id) ?? null),
  /** every incoming payment: rent receipts, collection invoice receipts and direct (no-invoice) payments */
  listPayments: () => respond([...col.COLLECTION_PAYMENTS, ...acc.RENT_PAYMENTS, ...col.DIRECT_PAYMENTS].sort((a, b) => b.paymentDate.localeCompare(a.paymentDate) || b.receiptNumber.localeCompare(a.receiptNumber))),
  listReminders: (invoiceId: string) => respond(col.REMINDER_LOGS.filter((r) => r.collectionInvoiceId === invoiceId)),
};

/* ---------- Finance reports: /domain/finance/* ---------- */
export const financeApi = {
  buildingExpenseSummary: (month: string, buildingId?: string) => respond(rep.buildingExpenseSummary(month, buildingId)),
  collectionSummary: (month: string, buildingId?: string) => respond(rep.collectionSummary(month, buildingId)),
  buildingPnl: (from: string, to: string) => respond(rep.buildingPnl(from, to)),
  vendorOutstanding: (asOf?: string) => respond(rep.vendorOutstanding(asOf)),
  payerStatement: (type: PartyType, id: string, from: string, to: string) => respond(rep.partyStatement(type, id, from, to)),
};

/* ---------- Accounting: /domain/accounting/* ---------- */
export const accountingApi = {
  getSettings: () => respond(acc.ACCOUNTING_SETTINGS),
  listAccounts: () => respond(acc.ACCOUNTS),
  listMappings: () => respond(acc.POSTING_MAPPINGS),
  listCostCenters: () => respond(acc.COST_CENTERS),
  listFiscalYears: () => respond(acc.FISCAL_YEARS),
  listJournals: () => respond(acc.JOURNALS),
  getJournal: (id: string) => respond(acc.JOURNALS.find((j) => j.id === id) ?? null),
  listEvents: () => respond(acc.ACCOUNTING_EVENTS),
  listDepositTxns: () => respond(acc.DEPOSIT_TXNS),
  depositRegister: () => respond(rep.depositRegister()),
  listLandlordPayouts: () => respond(acc.LANDLORD_PAYOUTS),
  trialBalance: (from: string, to: string, buildingId?: string) => respond(rep.trialBalance(from, to, buildingId)),
  generalLedger: (code: string, from: string, to: string, f?: { buildingId?: string; partyId?: string }) => respond(rep.generalLedger(code, from, to, f)),
  profitLoss: (from: string, to: string, buildingId?: string) => respond(rep.profitLoss(from, to, buildingId)),
  balanceSheet: (asOf: string) => respond(rep.balanceSheet(asOf)),
  partyStatement: (type: PartyType, id: string, from: string, to: string) => respond(rep.partyStatement(type, id, from, to)),
  arAging: (asOf?: string, buildingId?: string) => respond(rep.arAging(asOf, buildingId)),
  arReconciliation: (asOf?: string) => respond(rep.arReconciliation(asOf)),
  /** landlord payable balance per landlord (ledger) */
  landlordBalances: () =>
    respond(
      common.LANDLORDS.map((l) => {
        const gl = rep.generalLedger('LANDLORD_PAYABLE', '1900-01-01', '2999-12-31', { partyId: l.id });
        const credited = gl.rows.reduce((a, r) => a + r.credit, 0);
        const paid = gl.rows.reduce((a, r) => a + r.debit, 0);
        return { landlordId: l.id, collected: Math.round(credited * 100) / 100, paidOut: Math.round(paid * 100) / 100, payable: gl.closing };
      })
    ),
};

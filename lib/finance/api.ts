/**
 * Data layer for the Expense / Collection / Accounting / Roles pages.
 *
 * expenseApi, collectionApi, accountingApi and rbacApi call the backend
 * (/api/v1/{domain|buildingManager}/{expense|collection|accounting|rbac}/*, see the backend's postman
 * collection) and map rows into the shapes in ./types.
 *
 * reportsApi (./reports) calls /accounting/report/*.
 *
 * sampleApi still serves sample data for screens whose backend is not built yet
 * (deposits, landlord payouts, finance dashboard, event queue, period close).
 */
import * as common from '@/lib/mock/finance/common';
import * as exp from '@/lib/mock/finance/expense';
import * as col from '@/lib/mock/finance/collection';
import * as acc from '@/lib/mock/finance/accounting';
import * as rep from '@/lib/mock/finance/reports';
import { rentRequest } from '@/redux/actions/domain/rent';
import type {
  Account,
  AccountingSettings,
  BuildingCharge,
  ChargeOverride,
  CollectionInvoice,
  CollectionPayment,
  CostCenter,
  ExpenseBill,
  ExpenseCategory,
  ExpenseContract,
  ExpensePayment,
  ExpenseVendor,
  FiscalYear,
  JournalEntry,
  PartyType,
  PostingMapping,
  ReminderLog,
  UnitAllocation,
} from './types';
import { dateOnly, fullName, get, listAll, loc, num, post } from './http';
import type { CatchUpResult, OpeningLine, OpeningPostResult, OpeningPreview, OpeningState } from './reports';
import {
  RENT_CATEGORY_ID,
  accountCodeById,
  accountIdByCode,
  liveLookups,
  rememberAccount,
  rememberBuilding,
  rememberCategory,
  rememberPerson,
  rememberUnit,
  rememberVendor,
} from './lookups';

export const CURRENCY = common.CURRENCY;
export { loadLookups, reloadLookups, RENT_CATEGORY_ID } from './lookups';
export { FinanceApiError, uploadMedia } from './http';
export { reportsApi, financeReportsApi } from './reports';

/** Name lookups backed by the real buildings, units, people, suppliers, categories and accounts. */
export const lookups = liveLookups;

/* ======================================================================= expense */

const mapCategory = (c: any): ExpenseCategory => {
  rememberCategory(c.id, c.name);
  return {
    id: c.id,
    code: c.code,
    name: loc(c.name),
    description: c.description ?? '',
    defaultPayerType: c.defaultPayerType ?? 'DOMAIN',
    isSystem: !!c.isSystem,
    status: c.status ?? 'ACTIVE',
  };
};

const mapVendor = (v: any): ExpenseVendor => {
  rememberVendor(v.id, v.name);
  return {
    id: v.id,
    name: loc(v.name),
    contactPerson: v.contactPerson ?? '',
    email: v.email ?? '',
    phone: v.phone ?? '',
    address: v.address ?? '',
    taxRegistrationNumber: v.taxRegistrationNumber ?? '',
    paymentTermsDays: Number(v.paymentTermsDays ?? 30),
    bankDetails: v.bankDetails ?? null,
    status: v.status ?? 'ACTIVE',
    notes: v.notes ?? '',
  };
};

const mapContract = (c: any): ExpenseContract => {
  if (c.vendor) rememberVendor(c.vendor.id, c.vendor.name);
  if (c.category) rememberCategory(c.category.id, c.category.name);
  for (const b of c.buildings ?? []) if (b.building) rememberBuilding(b.building);
  return {
    id: c.id,
    contractNumber: c.contractNumber,
    vendorId: c.vendorId,
    expenseCategoryId: c.expenseCategoryId,
    title: c.title,
    startDate: dateOnly(c.startDate),
    endDate: c.endDate ? dateOnly(c.endDate) : null,
    billingCycle: c.billingCycle,
    amountPerCycle: num(c.amountPerCycle),
    taxPercent: num(c.taxPercent),
    isTaxInclusive: !!c.isTaxInclusive,
    autoDraftBills: !!c.autoDraftBills,
    contractStatus: c.contractStatus,
    notes: c.notes ?? '',
    buildings: (c.buildings ?? []).map((b: any) => ({
      buildingId: b.buildingId,
      allocationType: b.allocationType,
      amount: b.amount == null ? null : num(b.amount),
      percent: b.percent == null ? null : num(b.percent),
      unitAllocationMethod: b.unitAllocationMethod,
      isRecoverable: !!b.isRecoverable,
    })),
  };
};

const mapBill = (b: any): ExpenseBill => {
  if (b.vendor) rememberVendor(b.vendor.id, b.vendor.name);
  return {
    id: b.id,
    billNumber: b.billNumber,
    vendorInvoiceNumber: b.vendorInvoiceNumber ?? null,
    vendorId: b.vendorId,
    vendorName: b.vendor ? loc(b.vendor.name) : undefined,
    expenseContractId: b.expenseContractId ?? null,
    billDate: dateOnly(b.billDate),
    dueDate: dateOnly(b.dueDate),
    periodStart: b.periodStart ? dateOnly(b.periodStart) : null,
    periodEnd: b.periodEnd ? dateOnly(b.periodEnd) : null,
    subtotal: num(b.subtotal),
    taxAmount: num(b.taxAmount),
    totalAmount: num(b.totalAmount),
    paidAmount: num(b.paidAmount),
    balanceAmount: num(b.balanceAmount),
    billStatus: b.billStatus,
    attachmentMediaId: b.attachmentMediaId ?? null,
    approvedAt: b.approvedAt ?? null,
    cancelReason: b.cancelReason ?? undefined,
    notes: b.notes ?? '',
    lines: (b.lines ?? []).map((l: any) => {
      if (l.building) rememberBuilding(l.building);
      if (l.category) rememberCategory(l.category.id, l.category.name);
      return {
        id: l.id,
        expenseCategoryId: l.expenseCategoryId,
        buildingId: l.buildingId,
        description: l.description ?? '',
        amount: num(l.amount),
        taxAmount: num(l.taxAmount),
        totalAmount: num(l.totalAmount),
        unitAllocationMethod: l.unitAllocationMethod,
        isRecoverable: !!l.isRecoverable,
      };
    }),
  };
};

const mapExpensePayment = (p: any): ExpensePayment => {
  if (p.vendor) rememberVendor(p.vendor.id, p.vendor.name);
  return {
    id: p.id,
    paymentNumber: p.paymentNumber,
    vendorId: p.vendorId,
    paymentDate: dateOnly(p.paymentDate),
    amount: num(p.amount),
    paymentMethod: p.paymentMethod,
    transactionReference: p.transactionReference ?? undefined,
    chequeNumber: p.chequeNumber ?? undefined,
    chequeDate: p.chequeDate ?? null,
    proofMediaId: p.proofMediaId ?? null,
    notes: p.notes ?? undefined,
    allocations: (p.allocations ?? []).map((a: any) => ({ expenseBillId: a.expenseBillId, amount: num(a.amount) })),
  };
};

export type NameInput = { en: string; ar?: string };
export interface UnitCostRow {
  id: string;
  expenseBillId: string;
  expenseCategoryId: string;
  buildingId: string;
  propertyId: string;
  periodStart: string;
  periodEnd: string;
  basisValue: number;
  amount: number;
  isRecharged: boolean;
}
export type CategoryWrite = { id?: string; code?: string; name?: NameInput; description?: string | null; defaultPayerType?: string; sortOrder?: number; status?: 'ACTIVE' | 'INACTIVE' };
export type VendorWrite = {
  id?: string;
  name?: string;
  contactPerson?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: string | null;
  taxRegistrationNumber?: string | null;
  paymentTermsDays?: number;
  bankDetails?: { bankName?: string | null; iban?: string | null; accountName?: string | null; swift?: string | null } | null;
  serviceProviderId?: string | null;
  notes?: string | null;
  status?: 'ACTIVE' | 'INACTIVE';
};
export type ContractWrite = {
  id?: string;
  vendorId: string;
  expenseCategoryId: string;
  title: string;
  startDate: string;
  endDate?: string | null;
  billingCycle?: string;
  amountPerCycle: number;
  taxPercent?: number;
  isTaxInclusive?: boolean;
  autoDraftBills?: boolean;
  notes?: string | null;
  buildings: { buildingId: string; allocationType?: string; amount?: number | null; percent?: number | null; unitAllocationMethod?: string; isRecoverable?: boolean }[];
};
export type BillLineWrite = { expenseCategoryId: string; buildingId: string; description?: string; amount: number; taxAmount?: number | null; taxPercent?: number | null; unitAllocationMethod?: string; isRecoverable?: boolean };
export type BillWrite = {
  vendorId: string;
  expenseContractId?: string | null;
  vendorInvoiceNumber?: string | null;
  billDate: string;
  dueDate?: string;
  periodStart?: string | null;
  periodEnd?: string | null;
  attachmentMediaId?: string | null;
  notes?: string | null;
  lines?: BillLineWrite[];
};

/* Expense: /expense/* */
export const expenseApi = {
  listCategories: async () => (await listAll<any>('/expense/category/list')).map(mapCategory),
  saveCategory: async (c: CategoryWrite) => mapCategory(await post(c.id ? '/expense/category/update' : '/expense/category/create', c)),
  deleteCategory: (id: string) => post('/expense/category/delete', { id }),

  listVendors: async () => (await listAll<any>('/expense/vendor/list')).map(mapVendor),
  saveVendor: async (v: VendorWrite) => mapVendor(await post(v.id ? '/expense/vendor/update' : '/expense/vendor/create', v)),
  deleteVendor: (id: string) => post('/expense/vendor/delete', { id }),

  listContracts: async () => (await listAll<any>('/expense/contract/list')).map(mapContract),
  getContract: async (id: string) => mapContract(await get(`/expense/contract/${id}`)),
  saveContract: async (c: ContractWrite | (Partial<ContractWrite> & { id: string })) => mapContract(await post(c.id ? '/expense/contract/update' : '/expense/contract/create', c)),
  activateContract: async (id: string) => mapContract(await post('/expense/contract/activate', { id })),
  terminateContract: async (id: string, reason?: string, endDate?: string) => mapContract(await post('/expense/contract/terminate', { id, reason, endDate })),

  listBills: async (f: Record<string, unknown> = {}) => (await listAll<any>('/expense/bill/list', f)).map(mapBill),
  getBill: async (id: string) => mapBill(await get(`/expense/bill/${id}`)),
  createBill: async (b: BillWrite) => mapBill(await post('/expense/bill/create', b)),
  updateBill: async (id: string, b: Partial<BillWrite>) => mapBill(await post('/expense/bill/update', { id, ...b })),
  approveBill: async (id: string) => mapBill(await post('/expense/bill/approve', { id })),
  cancelBill: async (id: string, reason: string) => mapBill(await post('/expense/bill/cancel', { id, reason })),
  attachToBill: (id: string, mediaId: string) => post('/expense/bill/upload-attachment', { id, mediaId }),
  billAllocations: async (id: string): Promise<UnitAllocation[]> => {
    const r = await get<{ rows: any[] }>(`/expense/bill/${id}/allocations`);
    return (r.rows ?? []).map((a) => {
      if (a.property) rememberUnit(a.property, a.buildingId);
      return { lineId: a.expenseBillLineId, buildingId: a.buildingId, propertyId: a.propertyId, basisValue: num(a.basisValue), amount: num(a.amount) };
    });
  },

  /** per-unit cost rows across approved bills (filters: buildingId, propertyId, expenseCategoryId, fromDate, toDate) */
  listUnitCosts: async (f: { buildingId?: string; propertyId?: string; expenseCategoryId?: string; fromDate?: string; toDate?: string } = {}): Promise<UnitCostRow[]> =>
    (await listAll<any>('/expense/allocation/list', f)).map((a) => {
      if (a.property) rememberUnit(a.property, a.buildingId);
      if (a.line?.category) rememberCategory(a.line.category.id, a.line.category.name);
      return {
        id: a.id,
        expenseBillId: a.line?.expenseBillId ?? '',
        expenseCategoryId: a.line?.expenseCategoryId ?? '',
        buildingId: a.buildingId,
        propertyId: a.propertyId,
        periodStart: dateOnly(a.periodStart),
        periodEnd: dateOnly(a.periodEnd),
        basisValue: num(a.basisValue),
        amount: num(a.amount),
        isRecharged: !!a.isRecharged,
      };
    }),

  getCategory: async (id: string) => mapCategory(await get(`/expense/category/${id}`)),
  getVendor: async (id: string) => mapVendor(await get(`/expense/vendor/${id}`)),
  /** payment with the bills it settled */
  getPayment: async (id: string) => mapExpensePayment(await get(`/expense/payment/${id}`)),
  listPayments: async (f: Record<string, unknown> = {}) => (await listAll<any>('/expense/payment/list', f)).map(mapExpensePayment),
  recordPayment: async (p: {
    vendorId: string;
    paymentDate: string;
    amount: number;
    paymentMethod?: string;
    transactionReference?: string;
    chequeNumber?: string;
    chequeDate?: string | null;
    notes?: string;
    allocations: { expenseBillId: string; amount: number }[];
  }) => mapExpensePayment(await post('/expense/payment/record', p)),

  /** building cost and unit cost per month (YYYY-MM range) */
  buildingExpenseSummary: (f: { fromMonth?: string; toMonth?: string; buildingId?: string; expenseCategoryId?: string }) =>
    post<{ fromMonth: string; toMonth: string; rows: any[]; totals: { buildingCost: number; taxAmount: number } }>('/expense/report/building-expense-summary', f),

  /* client-side previews (the server recomputes on save) */
  allocateLine: exp.allocateLine,
  contractBuildingAmounts: exp.contractBuildingAmounts,
};

/* ======================================================================= collection */

const mapCharge = (c: any): BuildingCharge => {
  if (c.building) rememberBuilding(c.building);
  if (c.category) rememberCategory(c.category.id, c.category.name);
  if (c.thirdPartyVendor) rememberVendor(c.thirdPartyVendor.id, c.thirdPartyVendor.name);
  return {
    id: c.id,
    buildingId: c.buildingId,
    collectionCategoryId: c.expenseCategoryId,
    expenseCategoryId: c.expenseCategoryId,
    chargeType: c.chargeType,
    name: loc(c.name),
    calcType: c.calcType,
    rate: num(c.rate),
    percent: c.percent == null ? null : num(c.percent),
    markupPercent: c.markupPercent == null ? null : num(c.markupPercent),
    billingMode: c.billingMode,
    payerType: c.payerType,
    vacantPayerType: c.vacantPayerType,
    billingCycle: c.billingCycle,
    isTaxable: !!c.isTaxable,
    taxPercent: num(c.taxPercent),
    thirdPartyVendorId: c.thirdPartyVendorId ?? null,
    effectiveFrom: dateOnly(c.effectiveFrom),
    effectiveTo: c.effectiveTo ? dateOnly(c.effectiveTo) : null,
    status: c.status ?? 'ACTIVE',
    notes: c.notes ?? '',
  };
};

const mapOverride = (o: any): ChargeOverride => ({
  id: o.id,
  buildingChargeId: o.buildingChargeId,
  propertyId: o.propertyId,
  isExempt: !!o.isExempt,
  rate: o.rate == null ? null : num(o.rate),
  fixedAmount: o.fixedAmount == null ? null : num(o.fixedAmount),
  payerType: o.payerType ?? null,
  note: o.notes ?? undefined,
});

const mapInvoice = (i: any): CollectionInvoice => {
  if (i.building) rememberBuilding(i.building);
  if (i.payer) rememberPerson(i.payer, i.payerType === 'LANDLORD' ? 'LANDLORD' : 'TENANT');
  const items = (i.items ?? []).map((it: any) => {
    if (it.property) rememberUnit(it.property, i.buildingId);
    if (it.category) rememberCategory(it.category.id, it.category.name);
    return {
      id: it.id,
      buildingChargeId: it.buildingChargeId ?? null,
      collectionCategoryId: it.expenseCategoryId ?? null,
      expenseCategoryId: it.expenseCategoryId ?? null,
      propertyId: it.propertyId,
      name: loc(it.name),
      calcType: it.calcType,
      quantity: num(it.quantity),
      unitAmount: num(it.unitAmount),
      amount: num(it.amount),
      taxPercent: num(it.taxPercent),
      taxAmount: num(it.taxAmount),
    };
  });
  return {
    id: i.id,
    invoiceNumber: i.invoiceNumber,
    buildingId: i.buildingId,
    payerType: i.payerType,
    payerUserId: i.payerUserId,
    payerName: i.payer ? fullName(i.payer) : undefined,
    invoiceType: i.invoiceType,
    periodStart: dateOnly(i.periodStart),
    periodEnd: dateOnly(i.periodEnd),
    issueDate: dateOnly(i.issueDate),
    dueDate: dateOnly(i.dueDate),
    subtotal: num(i.subtotal),
    taxAmount: num(i.taxAmount),
    discountAmount: num(i.discountAmount),
    lateFeeAmount: num(i.lateFeeAmount),
    totalAmount: num(i.totalAmount),
    paidAmount: num(i.paidAmount),
    balanceAmount: num(i.balanceAmount),
    invoiceStatus: i.invoiceStatus,
    lastReminderAt: i.lastReminderAt ?? null,
    cancelReason: i.cancelReason ?? null,
    notes: i.notes ?? null,
    items,
    unitLabels: items.length ? [...new Set<string>(items.map((x: any) => liveLookups.unitLabel(x.propertyId)))] : undefined,
  };
};

/** Rent invoices shown next to collection invoices (Rent category). They open on the rent invoice page. */
const mapRentInvoice = (r: any): CollectionInvoice => {
  if (r.building) rememberBuilding(r.building);
  if (r.tenant) rememberPerson(r.tenant, 'TENANT');
  if (r.property) rememberUnit(r.property, r.buildingId);
  const status = r.invoiceStatus ?? r.status;
  return {
    id: r.id,
    invoiceNumber: r.invoiceNumber ?? r.id.slice(0, 8),
    buildingId: r.buildingId,
    payerType: r.payerType === 'LANDLORD' ? 'LANDLORD' : 'TENANT',
    payerUserId: r.tenantId,
    payerName: r.tenant ? fullName(r.tenant) : undefined,
    invoiceType: 'RENT',
    periodStart: dateOnly(r.periodStart),
    periodEnd: dateOnly(r.periodEnd),
    issueDate: dateOnly(r.issueDate ?? r.periodStart),
    dueDate: dateOnly(r.dueDate),
    subtotal: num(r.subtotal),
    taxAmount: num(r.taxAmount),
    discountAmount: num(r.discountAmount),
    lateFeeAmount: num(r.lateFeeAmount),
    totalAmount: num(r.totalAmount),
    paidAmount: num(r.paidAmount ?? r.amountPaid),
    balanceAmount: num(r.balanceAmount ?? r.balanceDue),
    invoiceStatus: (['UPCOMING', 'DUE', 'PARTIALLY_PAID', 'PAID', 'OVERDUE', 'CANCELLED', 'WAIVED'].includes(status) ? status : 'DUE') as CollectionInvoice['invoiceStatus'],
    lastReminderAt: r.lastReminderAt ?? null,
    items: [
      {
        id: `${r.id}-rent`,
        buildingChargeId: null,
        collectionCategoryId: RENT_CATEGORY_ID,
        expenseCategoryId: null,
        propertyId: r.propertyId,
        name: 'Rent',
        calcType: 'FIXED_PER_UNIT',
        quantity: 1,
        unitAmount: num(r.subtotal),
        amount: num(r.subtotal),
        taxPercent: 0,
        taxAmount: num(r.taxAmount),
      },
    ],
    unitLabels: r.property ? [r.property.unit || loc(r.property.name)] : [liveLookups.unitLabel(r.propertyId)],
    href: `/rent/invoices/${r.id}`,
  };
};

const METHODS = ['STRIPE', 'BANK_TRANSFER', 'CHEQUE', 'CASH', 'OTHER', 'CARD'];
const mapIncomingPayment = (p: any, source: 'COLLECTION' | 'RENT'): CollectionPayment => {
  const allocations = (p.allocations ?? []).map((a: any) => ({ collectionInvoiceId: a.collectionInvoiceId ?? a.rentInvoiceId ?? a.invoice?.id, amount: num(a.amount) }));
  if (p.payer) rememberPerson(p.payer);
  return {
    id: p.id,
    receiptNumber: p.receiptNumber || p.invoiceNumber || p.id.slice(0, 8).toUpperCase(),
    payerUserId: p.userId,
    payerType: 'TENANT',
    payerName: p.payer ? fullName(p.payer) : undefined,
    buildingId: p.buildingId,
    paymentDate: dateOnly(p.paymentDate ?? p.createdAt),
    amount: num(p.amount),
    method: (METHODS.includes(p.paymentMethod) ? p.paymentMethod : p.stripeSessionId ? 'STRIPE' : 'OTHER') as CollectionPayment['method'],
    paymentStatus: p.paymentStatus,
    recordedByType: p.recordedByType ?? (p.stripeSessionId ? 'PAYER' : 'DOMAIN'),
    proofName: p.proofMediaId ? 'Proof uploaded' : null,
    proofMediaId: p.proofMediaId ?? null,
    reference: p.transactionReference ?? undefined,
    notes: p.notes ?? null,
    allocations: allocations.length ? allocations : p.refNumber ? [{ collectionInvoiceId: p.refNumber, amount: num(p.amount) }] : [],
    source,
    rentInvoiceRef: source === 'RENT' ? p.invoiceNumber ?? null : null,
    propertyId: p.propertyId ?? null,
  };
};

export type GenerateResult = {
  period: { periodStart: string; periodEnd: string; dueDate: string };
  dryRun: boolean;
  created: { id: string; invoiceNumber: string; payerType: string; payerUserId: string; totalAmount: number }[];
  existing: { invoiceId: string; invoiceNumber: string; payerUserId: string }[];
  skipped: { buildingChargeId: string; propertyId: string; reason: string }[];
  preview?: { payerType: string; payerUserId: string; lines: { propertyId: string }[]; subtotal: number; taxAmount: number; totalAmount: number }[];
};

export type ChargeWrite = Partial<Omit<BuildingCharge, 'name' | 'collectionCategoryId'>> & { name?: NameInput };

/* Collection: /collection/* (+ rent invoices / payments from /rent/* for the Rent category) */
export const collectionApi = {
  /** "Categories" for building charges are the expense categories; Rent is added for invoices and payments. */
  listCategories: async () => {
    const cats = await expenseApi.listCategories();
    return [{ id: RENT_CATEGORY_ID, code: 'RENT', name: 'Rent', status: 'ACTIVE' as const }, ...cats.map((c) => ({ id: c.id, code: c.code, name: c.name, status: c.status }))];
  },

  listCharges: async (f: Record<string, unknown> = {}) => (await listAll<any>('/collection/charge/list', f)).map(mapCharge),
  saveCharge: async (c: ChargeWrite) => mapCharge(await post(c.id ? '/collection/charge/update' : '/collection/charge/create', stripChargeForWrite(c))),
  getCharge: async (id: string) => mapCharge(await get(`/collection/charge/${id}`)),
  deleteCharge: (id: string) => post('/collection/charge/delete', { id }),
  previewCharge: (id: string, onDate?: string) =>
    post<{
      chargeInForce: boolean;
      unitCount: number;
      totalPerCycle: number;
      rows: { propertyId: string; unit: string; name: unknown; area: number; isOccupied: boolean; payer: string; isExempt: boolean; overridden: boolean; amount: number | null; percent: number | null }[];
    }>(
      '/collection/charge/preview',
      { id, onDate }
    ),
  applyToRent: (buildingId: string, effectiveFrom?: string) => post<Record<string, unknown>>('/collection/charge/apply-to-rent', { buildingId, effectiveFrom }),
  listOverrides: async (chargeIds: string[]) => (await Promise.all(chargeIds.map((id) => listAll<any>('/collection/charge/override/list', { buildingChargeId: id })))).flat().map(mapOverride),
  upsertOverride: (o: { buildingChargeId: string; propertyId: string; remove?: boolean; isExempt?: boolean; rate?: number | null; fixedAmount?: number | null; payerType?: string | null; notes?: string }) =>
    post('/collection/charge/override/upsert', o),

  /** Collection invoices plus rent invoices (Rent category), newest period first. */
  listInvoices: async (f: Record<string, unknown> = {}, opts: { includeRent?: boolean } = { includeRent: true }) => {
    const [colRows, rentRows] = await Promise.all([
      listAll<any>('/collection/invoice/list', f),
      opts.includeRent ? listAll<any>('/rent/invoice/list', f.buildingId ? { buildingId: f.buildingId } : {}).catch(() => []) : Promise.resolve([]),
    ]);
    return [...colRows.map(mapInvoice), ...rentRows.map(mapRentInvoice)].sort((a, b) => b.periodStart.localeCompare(a.periodStart) || b.invoiceNumber.localeCompare(a.invoiceNumber));
  },
  getInvoice: async (id: string) => mapInvoice(await get(`/collection/invoice/${id}`)),
  generateInvoices: (buildingId: string, periodDate: string, dryRun: boolean, billingCycle = 'MONTHLY') =>
    post<GenerateResult>('/collection/invoice/generate', { buildingId, periodDate, dryRun, billingCycle }),
  regenerateInvoice: async (id: string) => mapInvoice(await post('/collection/invoice/regenerate', { id })),
  adjustInvoice: async (id: string, discountAmount: number, notes?: string) => mapInvoice(await post('/collection/invoice/adjust', { id, discountAmount, notes })),
  cancelInvoice: async (id: string, reason: string) => mapInvoice(await post('/collection/invoice/cancel', { id, reason })),
  waiveInvoice: async (id: string, reason: string) => mapInvoice(await post('/collection/invoice/waive', { id, reason })),
  sendReminders: (ids: string[], message?: string) => post('/collection/invoice/reminder/send', { collectionInvoiceIds: ids, message }),
  listReminders: async (invoiceId: string): Promise<ReminderLog[]> =>
    ((await post<any[]>('/collection/invoice/reminder/log', { collectionInvoiceId: invoiceId })) ?? []).map((r) => ({
      id: r.id,
      collectionInvoiceId: r.collectionInvoiceId,
      reminderType: r.reminderType,
      channel: r.channel,
      recipient: r.recipient ?? '',
      deliveryStatus: r.deliveryStatus,
      sentAt: r.sentAt ?? r.createdAt,
    })),

  /** Collection payments plus rent payments. */
  listPayments: async (f: Record<string, unknown> = {}, opts: { includeRent?: boolean } = { includeRent: true }) => {
    const [c, r] = await Promise.all([
      listAll<any>('/collection/payment/list', f),
      opts.includeRent ? listAll<any>('/rent/payment/list', f.buildingId ? { buildingId: f.buildingId } : {}).catch(() => []) : Promise.resolve([]),
    ]);
    return [...c.map((p) => mapIncomingPayment(p, 'COLLECTION')), ...r.map((p) => ({ ...mapIncomingPayment(p, 'RENT'), categoryIds: [RENT_CATEGORY_ID] }))].sort((a, b) =>
      b.paymentDate.localeCompare(a.paymentDate)
    );
  },
  getPayment: async (id: string) => mapIncomingPayment(await get(`/collection/payment/${id}`), 'COLLECTION'),
  recordPayment: async (p: { collectionInvoiceIds: string[]; amount: number; paymentMethod: string; transactionReference?: string; paymentDate?: string; proofMediaId?: string; notes?: string }) =>
    mapIncomingPayment(((r: any) => r?.payment ?? r)(await post<any>('/collection/payment/record', p)), 'COLLECTION'),
  /** approve / reject an uploaded proof; rent proofs go to the rent API */
  verifyPayment: (p: CollectionPayment, approve: boolean, reason?: string) =>
    p.source === 'RENT' ? rentRequest('post', '/rent/payment/verify', { paymentId: p.id, approve, reason }) : post('/collection/payment/verify', { paymentId: p.id, approve, reason }),
  refundPayment: (p: CollectionPayment, reason?: string) =>
    p.source === 'RENT' ? rentRequest('post', '/rent/payment/refund', { paymentId: p.id, reason }) : post('/collection/payment/refund', { paymentId: p.id, reason }),
};

function stripChargeForWrite(c: ChargeWrite) {
  const { buildingId, expenseCategoryId, billingMode, payerType, effectiveFrom, id, status, ...rest } = c;
  const fields = {
    chargeType: rest.chargeType,
    name: rest.name,
    calcType: rest.calcType,
    rate: rest.rate,
    percent: rest.percent,
    markupPercent: rest.markupPercent,
    vacantPayerType: rest.vacantPayerType,
    billingCycle: rest.billingCycle,
    isTaxable: rest.isTaxable,
    taxPercent: rest.taxPercent,
    thirdPartyVendorId: rest.thirdPartyVendorId,
    effectiveTo: rest.effectiveTo,
    notes: rest.notes,
  };
  return id ? { id, expenseCategoryId, billingMode, payerType, effectiveFrom, status, ...fields } : { buildingId, expenseCategoryId, billingMode, payerType, effectiveFrom, ...fields };
}

/* ======================================================================= accounting */

const mapAccount = (a: any): Account => {
  rememberAccount(a);
  return {
    id: a.id,
    code: a.code,
    name: loc(a.name),
    type: a.categoryType,
    categoryId: a.accountCategoryId,
    parentId: a.parentId ?? null,
    parentCode: a.parentId ? accountCodeById(a.parentId) || null : null,
    level: a.level,
    description: a.description ?? null,
    isPostingAllowed: !!a.isPostingAllowed,
    isSystem: !!a.isSystem,
    isCashOrBank: !!a.isCashOrBank,
    isActive: a.isActive !== false,
  };
};

const mapJournal = (j: any): JournalEntry => ({
  id: j.id,
  version: j.version,
  voucherNo: j.voucherNo ?? '',
  voucherType: j.voucherType,
  transactionDate: dateOnly(j.transactionDate),
  postingDate: dateOnly(j.postingDate),
  narration: j.narration ?? '',
  referenceNo: j.referenceNo ?? undefined,
  totalDebit: num(j.totalDebit),
  totalCredit: num(j.totalCredit),
  journalStatus: j.journalStatus,
  entryType: j.entryType,
  sourceType: j.sourceType ?? undefined,
  sourceId: j.sourceId ?? undefined,
  buildingId: j.buildingId ?? null,
  reversalOfId: j.reversalOfId ?? null,
  reversedById: j.reversedById ?? null,
  createdAt: j.createdAt ?? null,
  lines: (j.lines ?? []).map((l: any) => {
    if (l.account) rememberAccount(l.account);
    return {
      lineNo: l.lineNo,
      accountId: l.accountId,
      accountCode: l.account?.code ?? accountCodeById(l.accountId),
      debit: num(l.debit),
      credit: num(l.credit),
      costCenterId: l.costCenterId ?? null,
      buildingId: l.buildingId ?? null,
      propertyId: l.propertyId ?? null,
      partyType: l.partyType ?? null,
      partyId: l.partyId ?? null,
      partyName: l.partyName ?? null,
      description: l.description ?? undefined,
    };
  }),
});

export type JournalWrite = {
  voucherType?: 'JOURNAL' | 'CONTRA';
  transactionDate: string;
  narration?: string;
  referenceNo?: string;
  buildingId?: string | null;
  lines: { accountCode: string; debit?: number; credit?: number; buildingId?: string | null; propertyId?: string | null; partyType?: PartyType | null; partyId?: string | null; description?: string }[];
};

const journalBody = (j: JournalWrite) => ({
  voucherType: j.voucherType,
  transactionDate: j.transactionDate,
  narration: j.narration || null,
  referenceNo: j.referenceNo || null,
  buildingId: j.buildingId || null,
  lines: j.lines.map((l) => {
    const accountId = accountIdByCode(l.accountCode);
    if (!accountId) throw new Error(`Unknown account ${l.accountCode}`);
    return {
      accountId,
      debit: l.debit ? l.debit.toFixed(2) : null,
      credit: l.credit ? l.credit.toFixed(2) : null,
      buildingId: l.buildingId || null,
      propertyId: l.propertyId || null,
      partyType: l.partyType || null,
      partyId: l.partyId || null,
      description: l.description || null,
    };
  }),
});

/* Accounting: /accounting/* */
export interface PostingEventRow {
  id: string;
  eventCode: string;
  sourceType: string;
  sourceId: string;
  revision: number;
  eventDate: string;
  postStatus: string;
  attempts: number;
  maxAttempts: number;
  reason: string | null;
  hint: string | null;
  lastError: string | null;
  nextAttemptAt: string | null;
  canRetry: boolean;
}

export const accountingApi = {
  getSettings: async (): Promise<AccountingSettings> => {
    const s = await get<any>('/accounting/settings');
    return {
      isEnabled: !!s.isEnabled,
      enabledAt: s.enabledAt ?? null,
      goLiveDate: s.goLiveDate ?? '',
      fiscalYearStartMonth: s.fiscalYearStartMonth ?? 1,
      baseCurrencyCode: s.baseCurrencyCode ?? 'AED',
      revenueRecognition: s.revenueRecognition ?? 'ON_INVOICE',
      requireSeparatePoster: s.requireSeparatePoster ?? null,
      frozen: s.frozen ?? [],
      retainedEarningsAccountId: s.retainedEarningsAccountId ?? null,
    };
  },
  updateSettings: (s: { goLiveDate?: string | null; fiscalYearStartMonth?: number; baseCurrencyCode?: string; revenueRecognition?: string; requireSeparatePoster?: boolean }) =>
    post('/accounting/settings/update', s),
  enable: (goLiveDate?: string) => post('/accounting/settings/enable', { goLiveDate }),

  listAccounts: async () => {
    const rows = await listAll<any>('/accounting/account/list');
    rows.forEach(rememberAccount); // register all first so parent codes resolve
    return rows.map(mapAccount);
  },
  listAccountCategories: async () =>
    (await listAll<any>('/accounting/category/list')).map((c) => ({
      id: c.id as string,
      code: c.code as string,
      name: loc(c.name),
      type: c.categoryType as string,
      parentId: (c.parentId ?? null) as string | null,
      level: c.level as number,
      accountsCount: num(c.accountsCount),
      isSystem: !!c.isSystem,
    })),
  createAccount: async (a: { code: string; name: NameInput; accountCategoryId: string; parentId?: string | null; isPostingAllowed?: boolean; isCashOrBank?: boolean; description?: string }) =>
    mapAccount(await post('/accounting/account/create', a)),
  updateAccount: async (id: string, a: { name?: NameInput; description?: string | null; isActive?: boolean; isCashOrBank?: boolean }) => mapAccount(await post('/accounting/account/update', { id, ...a })),
  getAccount: async (id: string) => mapAccount(await get(`/accounting/account/${id}`)),
  /** accounts ordered by path; parents are not postable */
  accountTree: async (f: { accountCategoryId?: string; includeInactive?: boolean } = {}) => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => [k, String(v)])).toString();
    const r = await get<any>(`/accounting/account/tree${q ? `?${q}` : ''}`);
    const rows: any[] = Array.isArray(r) ? r : r?.rows ?? [];
    rows.forEach(rememberAccount);
    return rows.map(mapAccount);
  },
  /** change the parent and/or category of an account (the type cannot change) */
  moveAccount: async (id: string, to: { parentId?: string | null; accountCategoryId?: string }) => mapAccount(await post('/accounting/account/move', { id, ...to })),
  deleteAccount: (id: string) => post('/accounting/account/delete', { id }),
  createAccountCategory: (c: { code: string; name: NameInput; parentId: string; sortOrder?: number }) => post('/accounting/category/create', c),
  updateAccountCategory: (id: string, c: { name?: NameInput; sortOrder?: number }) => post('/accounting/category/update', { id, ...c }),
  deleteAccountCategory: (id: string) => post('/accounting/category/delete', { id }),
  addStandardAccounts: () => post<Record<string, unknown>>('/accounting/chart/add-standard', {}),
  deleteCostCenter: (id: string) => post('/accounting/cost-center/delete', { id }),
  saveCostCenter: (c: { id?: string; code?: string; name: NameInput }) => post(c.id ? '/accounting/cost-center/update' : '/accounting/cost-center/create', c),

  /** Posting roles with their domain-level account. */
  listMappings: async (): Promise<PostingMapping[]> => {
    const roles = await get<any[]>('/accounting/posting-role/list');
    return (roles ?? []).map((r) => {
      if (r.mapping?.account) rememberAccount(r.mapping.account);
      return {
        id: r.mapping?.id,
        roleKey: r.key,
        name: loc(r.name),
        categoryType: r.categoryType,
        requiresCashOrBank: !!r.requiresCashOrBank,
        overrideCount: r.overrideCount ?? 0,
        buildingOverride: r.buildingOverride !== false,
        subjectType: r.subjectType ?? null,
        accountCode: r.mapping?.account?.code ?? '',
        buildingId: r.mapping?.buildingId ?? null,
        autoCreated: !!r.mapping?.isAutoCreated,
      };
    });
  },
  setMapping: (roleKey: string, accountCode: string, buildingId?: string | null) => {
    const accountId = accountIdByCode(accountCode);
    if (!accountId) throw new Error(`Unknown account ${accountCode}`);
    return post('/accounting/posting-mapping/set', { roleKey, accountId, buildingId: buildingId ?? null });
  },

  listCostCenters: async (): Promise<CostCenter[]> =>
    (await listAll<any>('/accounting/cost-center/list')).map((c) => ({ id: c.id, code: c.code, name: loc(c.name), buildingId: c.buildingId ?? null, isSystem: !!c.isSystem })),

  listFiscalYears: async (): Promise<FiscalYear[]> => {
    const years = (await post<any>('/accounting/fiscal-year/list', { limit: 100 })) ?? [];
    const list: any[] = Array.isArray(years) ? years : years.rows ?? [];
    const full = await Promise.all(list.map((y) => (y.periods ? y : get<any>(`/accounting/fiscal-year/${y.id}`))));
    return full.map((y) => ({
      id: y.id,
      name: y.name,
      startDate: dateOnly(y.startDate),
      endDate: dateOnly(y.endDate),
      isClosed: !!y.isClosed,
      periods: (y.periods ?? []).map((p: any) => ({ id: p.id, periodNo: p.periodNo, name: p.name, startDate: dateOnly(p.startDate), endDate: dateOnly(p.endDate), isClosed: !!p.isClosed, closedAt: p.closedAt ?? null })),
    }));
  },
  createFiscalYear: (direction: 'NEXT' | 'PREVIOUS' = 'NEXT') => post('/accounting/fiscal-year/create', { direction }),

  listJournals: async (f: Record<string, unknown> = {}) => {
    await accountingApi.ensureAccounts();
    return (await listAll<any>('/accounting/journal/list', f)).map(mapJournal);
  },
  getJournal: async (id: string) => {
    await accountingApi.ensureAccounts();
    return mapJournal(await get(`/accounting/journal/${id}`));
  },
  createJournal: async (j: JournalWrite, postNow: boolean) => {
    await accountingApi.ensureAccounts();
    return mapJournal(await post('/accounting/journal/create', { ...journalBody(j), post: postNow || undefined, requestKey: crypto.randomUUID?.() }));
  },
  updateJournal: async (id: string, version: number, j: JournalWrite) => mapJournal(await post('/accounting/journal/update', { id, version, ...journalBody(j) })),
  postJournal: async (id: string) => mapJournal(await post('/accounting/journal/post', { id })),
  reverseJournal: async (id: string, date: string, reason: string) => mapJournal(await post('/accounting/journal/reverse', { id, date, reason })),
  deleteJournal: (id: string) => post('/accounting/journal/delete', { id }),
  bulkPost: (ids: string[]) => post<{ okCount: number; failedCount: number; results: { id: string; ok: boolean; message?: string }[] }>('/accounting/journal/bulk-post', { ids }),
  bulkDelete: (ids: string[]) => post<{ okCount: number; failedCount: number; results: { id: string; ok: boolean; message?: string }[] }>('/accounting/journal/bulk-delete', { ids }),
  bulkReverse: (ids: string[], date: string, reason: string) =>
    post<{ okCount: number; failedCount: number; results: { id: string; ok: boolean; message?: string }[] }>('/accounting/journal/bulk-reverse', { ids, date, reason }),

  /** queue postings for rent invoices and payments made before postings were switched on */
  /* posting queue: events that failed or are stuck (/accounting/posting-event/*) */
  listPostingEvents: async (status: 'FAILED' | 'STUCK'): Promise<PostingEventRow[]> =>
    (await listAll<any>('/accounting/posting-event/list', { status })).map((e) => ({
      id: e.id,
      eventCode: e.eventCode ?? '',
      sourceType: e.sourceType ?? '',
      sourceId: e.sourceId ?? '',
      revision: Number(e.revision ?? 1),
      eventDate: dateOnly(e.eventDate),
      postStatus: e.postStatus,
      attempts: Number(e.attempts ?? 0),
      maxAttempts: Number(e.maxAttempts ?? 0),
      reason: e.reason ?? null,
      hint: e.hint ?? null,
      lastError: e.lastError ?? null,
      nextAttemptAt: e.nextAttemptAt ?? null,
      canRetry: !!e.canRetry,
    })),
  postingEventSummary: () =>
    get<{ failed: { total: number }; needsAttention: number; stuck: number }>('/accounting/posting-event/summary'),
  retryPostingEvent: (id: string) => post<{ outcome: 'POSTED' | 'SKIPPED' | 'FAILED' | 'NOT_DUE' | 'ALREADY_DONE' }>('/accounting/posting-event/retry', { id }),
  retryPostingBatch: () => post<{ matched: number; attempted: number; posted: number; skipped: number; failed: number; remaining: number }>('/accounting/posting-event/retry-batch', {}),

  rentCatchUp: (dryRun: boolean) => post<CatchUpResult>('/accounting/rent/catch-up', { dryRun }),

  /* opening balances at the go-live date */
  getOpening: () => post<OpeningState>('/accounting/opening/get', {}),
  previewOpening: (manualLines?: OpeningLine[], opts: { refreshDeposits?: boolean } = {}) =>
    post<OpeningPreview>('/accounting/opening/preview', { manualLines, includeLines: true, refreshDeposits: opts.refreshDeposits || undefined }),
  postOpening: (manualLines: OpeningLine[], opts: { refreshDeposits?: boolean } = {}) =>
    post<OpeningPostResult>('/accounting/opening/post', { manualLines, confirm: true, refreshDeposits: opts.refreshDeposits || undefined }),

  ledger: (accountCode: string, dateFrom: string, dateTo: string, f: { buildingId?: string; partyType?: PartyType; partyId?: string } = {}) =>
    post<any>('/accounting/ledger/list', { accountId: accountIdByCode(accountCode), dateFrom, dateTo, ...f, limit: 500, offset: 0 }),

  /** loads the chart once so account codes resolve to ids (journal lines, mappings) */
  ensureAccounts: (() => {
    let p: Promise<unknown> | null = null;
    return () => (p ??= accountingApi.listAccounts().catch((e) => ((p = null), Promise.reject(e))));
  })(),
};

/* ======================================================================= RBAC */

export type RbacAction = 'CREATE' | 'READ' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'REJECT' | 'CLOSE' | 'REVERSE';
export type DataScope = 'DOMAIN' | 'ASSIGNED_BUILDINGS' | 'SELF';
export interface RoleSummary {
  id: string;
  code: string;
  name: string;
  domainId: string | null;
  persona: 'TENANT' | 'LANDLORD' | 'STAFF' | null;
  dataScope: DataScope | null;
  level: number | null;
  isSystem: boolean;
  status: string;
}
export interface EffectiveModule {
  code: string;
  name: { en: string; ar?: string };
  permissions: RbacAction[];
  explicitPermissions: RbacAction[];
  inheritedPermissions: RbacAction[];
  permissionReasons?: Partial<Record<RbacAction, { type: string; fromModule?: string; via?: string[] }[]>>;
}
export interface RoleDetail extends RoleSummary {
  description: string | null;
  usersCount: number;
  explicit: { module: string; actions: RbacAction[] }[];
  effective: EffectiveModule[];
}
export interface RbacCatalog {
  actions: RbacAction[];
  modules: { code: string; name: { en: string; ar?: string }; actions: RbacAction[] }[];
  dependencies: { from: string; to: string; actions: RbacAction[] }[];
  defaultReads: string[];
}
export interface MyPermissions {
  role: RoleSummary | null;
  dataScope: DataScope | null;
  modules: { code: string; name: { en: string; ar?: string }; permissions: RbacAction[] }[];
}

/* Roles: /rbac/* and /auth/me/permissions (staff only) */
export const rbacApi = {
  catalog: () => get<RbacCatalog>('/rbac/catalog'),
  listRoles: (f: { search?: string; includeSystem?: boolean; status?: string } = {}) => listAll<RoleSummary>('/rbac/role/list', { includeSystem: true, ...f }),
  getRole: (id: string) => get<RoleDetail>(`/rbac/role/${id}`),
  createRole: (r: { name: string; code?: string; description?: string | null; dataScope: Exclude<DataScope, 'SELF'>; level: number; status?: string }) => post<RoleSummary>('/rbac/role/create', r),
  updateRole: (roleId: string, r: Partial<{ name: string; code: string; description: string | null; dataScope: Exclude<DataScope, 'SELF'>; level: number; status: string }>) =>
    post<RoleSummary>('/rbac/role/update', { roleId, ...r }),
  deleteRole: (roleId: string) => post('/rbac/role/delete', { roleId }),
  setPermissions: (roleId: string, items: { module: string; actions: RbacAction[] }[]) => post<RoleDetail>('/rbac/role/permissions', { roleId, items }),
  assign: (roleId: string, userIds: string[]) => post('/rbac/role/assign', { roleId, userIds }),
  myPermissions: () => get<MyPermissions>('/auth/me/permissions'),
  /** staff users (building-manager accounts) that roles can be assigned to */
  listStaff: () =>
    listAll<any>('/buildingManager/list', {}, 100).then((rows) =>
      rows.map((u) => ({ id: u.id as string, name: fullName(u) || u.email, email: (u.email ?? '') as string, roleId: (u.roleId ?? null) as string | null, roleName: loc(u.role?.name) || (u.role?.code ?? '') }))
    ),
};

/* ======================================================================= security deposits (/rent/deposit/*) */

export interface DepositRegisterRow {
  agreementId: string;
  agreementRef: string;
  agreementStatus: string;
  tenantName: string;
  unitLabel: string;
  buildingName: string;
  buildingId: string;
  securityDeposit: number;
  heldBy: 'DOMAIN' | 'LANDLORD';
  depositStatus: string;
  collected: number;
  refunded: number;
  damages: number;
  applied: number;
  forfeited: number;
  transferred: number;
  held: number;
}
export interface DepositTxnRow {
  id: string;
  txnNo: string;
  agreementId: string;
  txnType: string;
  isReversal: boolean;
  amount: number;
  txnDate: string;
  paymentMethod?: string;
  notes?: string;
}

const personLabel = (u: any) => [loc(u?.firstName), loc(u?.lastName)].filter(Boolean).join(' ').trim() || u?.email || '—';

export const depositApi = {
  /** every deposit transaction (newest first) */
  listTxns: async (): Promise<DepositTxnRow[]> =>
    (await listAll<any>('/rent/deposit/list')).map((t) => ({
      id: t.id,
      txnNo: t.txnNo ?? '',
      agreementId: t.rentAgreementId,
      txnType: t.txnType,
      isReversal: !!t.reversesTxnId,
      amount: num(t.amount),
      txnDate: dateOnly(t.txnDate),
      paymentMethod: t.paymentMethod ?? undefined,
      notes: t.notes ?? t.reason ?? undefined,
    })),
  /** the register: one row per agreement with a deposit, totals worked out from its transactions (reversals subtract) */
  register: async (): Promise<{ rows: DepositRegisterRow[]; txns: DepositTxnRow[] }> => {
    const [agreements, txns] = await Promise.all([listAll<any>('/rent/agreement/list'), depositApi.listTxns()]);
    const byAgreement = new Map<string, DepositTxnRow[]>();
    for (const t of txns) byAgreement.set(t.agreementId, [...(byAgreement.get(t.agreementId) ?? []), t]);
    const rows = agreements
      .filter((a) => num(a.securityDeposit) > 0 || byAgreement.has(a.id))
      .map<DepositRegisterRow>((a) => {
        const sum = (...types: string[]) =>
          Math.round((byAgreement.get(a.id) ?? []).filter((t) => types.includes(t.txnType)).reduce((acc, t) => acc + (t.isReversal ? -t.amount : t.amount), 0) * 100) / 100;
        const collected = sum('COLLECT', 'LEGACY_BALANCE');
        const refunded = sum('REFUND');
        const damages = sum('APPLY_DAMAGES');
        const applied = sum('APPLY_INVOICE');
        const forfeited = sum('FORFEIT');
        const transferred = sum('TRANSFER_TO_LANDLORD');
        return {
          agreementId: a.id,
          agreementRef: a.agreementNumber ?? a.id.slice(0, 8),
          agreementStatus: a.agreementStatus ?? '',
          tenantName: personLabel(a.tenant),
          unitLabel: [loc(a.property?.name), a.property?.unit].filter(Boolean).join(' · ') || '—',
          buildingName: loc(a.building?.name) || '—',
          buildingId: a.buildingId,
          securityDeposit: num(a.securityDeposit),
          heldBy: a.depositHolder === 'LANDLORD' ? 'LANDLORD' : 'DOMAIN',
          depositStatus: a.depositStatus ?? 'NONE',
          collected,
          refunded,
          damages,
          applied,
          forfeited,
          transferred,
          held: Math.round((collected - refunded - damages - applied - forfeited - transferred) * 100) / 100,
        };
      });
    return { rows, txns };
  },
  /** open rent invoices of an agreement, for "apply deposit to invoice" */
  openInvoices: async (agreementId: string) =>
    (await listAll<any>('/rent/invoice/list', { rentAgreementId: agreementId }))
      .filter((i) => ['UPCOMING', 'DUE', 'PARTIALLY_PAID', 'OVERDUE'].includes(i.invoiceStatus) && num(i.balanceAmount) > 0)
      .map((i) => ({ id: i.id as string, number: (i.invoiceNumber ?? '') as string, balance: num(i.balanceAmount), dueDate: dateOnly(i.dueDate) })),
  collect: (b: { agreementId: string; amount: number; paymentMethod: string; txnDate?: string; notes?: string }) => post('/rent/deposit/collect', b),
  refund: (b: { agreementId: string; amount: number; paymentMethod: string; reason: string; txnDate?: string; notes?: string }) => post('/rent/deposit/refund', b),
  forfeit: (b: { agreementId: string; amount: number; reason: string; txnDate?: string; notes?: string }) => post('/rent/deposit/forfeit', b),
  applyInvoice: (b: { agreementId: string; rentInvoiceId: string; amount: number; txnDate?: string; notes?: string }) => post('/rent/deposit/apply-invoice', b),
  /** move-out settlement: damages, then whatever is left is refunded (or forfeited) so the deposit balances exactly */
  settle: (b: { agreementId: string; damagesAmount?: number; refund?: { amount: number; paymentMethod: string }; forfeitAmount?: number; reason: string; txnDate?: string; notes?: string }) =>
    post('/rent/deposit/settle', b),
};

/* ======================================================================= landlord payouts (/landlord/*) */

export interface LandlordBalanceRow {
  landlordId: string;
  landlordName: string;
  payable: number;
  reserved: number;
  uncollectedAgencyRent: number;
  available: number;
}
export interface LandlordPayoutRow {
  id: string;
  payoutNo: string;
  landlordId: string;
  periodFrom: string;
  periodTo: string;
  payoutDate: string;
  paymentMethod: string;
  reference: string;
  amount: number;
  isAdvance: boolean;
  status: 'DRAFT' | 'APPROVED' | 'PAID' | 'VOIDED';
  voidReason: string;
}

const mapPayout = (p: any): LandlordPayoutRow => ({
  id: p.id,
  payoutNo: p.payoutNo ?? '',
  landlordId: p.landlordId,
  periodFrom: dateOnly(p.periodFrom),
  periodTo: dateOnly(p.periodTo),
  payoutDate: dateOnly(p.payoutDate),
  paymentMethod: p.paymentMethod ?? '',
  reference: p.reference ?? '',
  amount: num(p.amount),
  isAdvance: !!p.isAdvance,
  status: p.payoutStatus,
  voidReason: p.voidReason ?? '',
});

export const landlordPayoutApi = {
  balances: async (): Promise<LandlordBalanceRow[]> =>
    (await listAll<any>('/landlord/payable/summary')).map((r) => ({
      landlordId: r.landlordId,
      landlordName: r.landlordName ?? '—',
      payable: num(r.payable),
      reserved: num(r.reservedByApprovedPayouts),
      uncollectedAgencyRent: num(r.uncollectedAgencyRent),
      available: num(r.available),
    })),
  list: async (): Promise<LandlordPayoutRow[]> => (await listAll<any>('/landlord/payout/list')).map(mapPayout),
  /** creates a DRAFT payout; amount is optional (empty = everything available) */
  prepare: async (b: { landlordId: string; periodFrom: string; periodTo: string; amount?: string }) => mapPayout(await post('/landlord/payout/prepare', b)),
  approve: async (payoutId: string) => mapPayout(await post('/landlord/payout/approve', { payoutId })),
  markPaid: async (b: { payoutId: string; payoutDate: string; paymentMethod: string; reference?: string }) => mapPayout(await post('/landlord/payout/mark-paid', b)),
  void: async (payoutId: string, reason: string) => mapPayout(await post('/landlord/payout/void', { payoutId, reason })),
};

/* ======================================================================= sample data (no backend yet) */

/** Lookups over the sample tables, for the screens that still run on sample data. */
export const sampleLookups = {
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
  get today() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  },
};

const LATENCY = 250;
const respond = <T>(v: T): Promise<T> => new Promise((r) => setTimeout(() => r(structuredClone(v)), LATENCY));

export const sampleApi = {
  /* finance dashboard */
  buildingExpenseSummary: (month: string, buildingId?: string) => respond(rep.buildingExpenseSummary(month, buildingId)),
  collectionSummary: (month: string, buildingId?: string) => respond(rep.collectionSummary(month, buildingId)),
  buildingPnl: (from: string, to: string) => respond(rep.buildingPnl(from, to)),
  vendorOutstanding: (asOf?: string) => respond(rep.vendorOutstanding(asOf)),
  payerStatement: (type: PartyType, id: string, from: string, to: string) => respond(rep.partyStatement(type, id, from, to)),
  /* accounting */
  listAccounts: () => respond(acc.ACCOUNTS),
  listJournals: () => respond(acc.JOURNALS),
  listEvents: () => respond(acc.ACCOUNTING_EVENTS),
  listFiscalYears: () => respond(acc.FISCAL_YEARS),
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

/** collection-category usage on sample data (kept for the sample finance dashboard) */
export const sampleCollection = { categoryUsage: () => respond(rep.collectionCategoryUsage()), listCategories: () => respond(col.COLLECTION_CATEGORIES) };

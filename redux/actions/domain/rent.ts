import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';

/**
 * Rent Management (Postman: "Rent - Domain Admin" / "Rent - Building Manager").
 * URLs are relative: axiosInstance adds /domain or /buildingManager from the role.
 */

export type Bilingual = { en: string; ar?: string };

export type AgreementStatus = 'DRAFT' | 'ACTIVE' | 'ON_HOLD' | 'TERMINATED' | 'ENDED';
export type InvoiceStatus = 'UPCOMING' | 'DUE' | 'OVERDUE' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED' | 'WAIVED';
export type PaymentStatus = 'PENDING' | 'PENDING_VERIFICATION' | 'COMPLETED' | 'FAILED' | 'REJECTED' | 'REFUNDED';
export type PaymentMethod = 'CASH' | 'CHEQUE' | 'BANK_TRANSFER' | 'UPI' | 'CARD' | 'OTHER';
export type ChargeType = 'BASE_RENT' | 'PARKING' | 'AMENITY' | 'SERVICE_CHARGE' | 'UTILITY' | 'TAX' | 'DAMAGE' | 'OTHER';

export interface RentCharge {
  id?: string;
  chargeType: ChargeType;
  name: Bilingual;
  calcType?: 'FIXED' | 'PERCENT';
  amount?: number;
  percent?: number;
  percentBase?: 'TAXABLE_SUBTOTAL' | 'SUBTOTAL' | 'BASE_RENT';
  isTaxable?: boolean;
  effectiveFrom?: string | null;
  effectiveTo?: string | null;
  remove?: boolean;
}

export interface RentSettings {
  isEnabled?: boolean;
  timezone?: string;
  currencyCode?: string;
  defaultDueDay?: number;
  defaultGraceDays?: number;
  invoiceLeadDays?: number;
  reminderOffsets?: number[];
  lateFeeType?: 'NONE' | 'FIXED' | 'PERCENT';
  lateFeeValue?: number;
  invoicePrefix?: string;
  companyName?: string;
  companyAddress?: string;
  taxRegistrationNumber?: string;
  allowPartialPayment?: boolean;
  allowOnlinePayment?: boolean;
  allowOfflineProof?: boolean;
  emailEnabled?: boolean;
  inAppEnabled?: boolean;
}

export interface RentAgreement {
  id: string;
  agreementNumber?: string;
  status: AgreementStatus;
  propertyId: string;
  tenantId?: string | null;
  landlordId?: string | null;
  payerType?: 'TENANT' | 'LANDLORD';
  payeeType?: 'DOMAIN' | 'LANDLORD';
  startDate: string;
  endDate?: string | null;
  billingCycle?: string;
  dueDay?: number;
  graceDays?: number;
  firstPeriodMode?: 'PRORATED' | 'FULL';
  securityDeposit?: number;
  currencyCode?: string;
  notes?: string | null;
  charges?: RentCharge[];
  invoices?: RentInvoice[];
  property?: any;
  tenant?: any;
  landlord?: any;
  [key: string]: any;
}

export interface RentInvoice {
  id: string;
  invoiceNumber?: string;
  status: InvoiceStatus;
  invoiceType?: string;
  rentAgreementId?: string;
  periodStart?: string;
  periodEnd?: string;
  dueDate?: string;
  totalAmount?: number;
  amountPaid?: number;
  balanceDue?: number;
  discountAmount?: number;
  taxAmount?: number;
  lateFeeAmount?: number;
  currencyCode?: string;
  items?: any[];
  allocations?: any[];
  payments?: RentPayment[];
  agreement?: RentAgreement;
  property?: any;
  tenant?: any;
  [key: string]: any;
}

export interface RentPayment {
  id: string;
  amount: number;
  paymentMethod?: string;
  paymentStatus?: PaymentStatus;
  status?: PaymentStatus;
  transactionReference?: string | null;
  paymentDate?: string;
  createdAt?: string;
  rentInvoiceId?: string;
  proofMedia?: { url?: string } | null;
  [key: string]: any;
}

export interface RentSummary {
  expected?: number;
  collected?: number;
  collectionRate?: number;
  outstanding?: number;
  overdueCount?: number;
  overdueAmount?: number;
  perBuilding?: any[];
  [key: string]: any;
}

export interface ListResponse<T> {
  count: number;
  rows: T[];
}

interface ApiResponse<T> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface ListParams {
  limit?: number;
  offset?: number;
  searchKey?: string;
  buildingId?: string;
  propertyId?: string;
  tenantId?: string;
  landlordId?: string;
}

/** POST/GET helper: unwraps { success, data } and turns failures into a message. */
export async function rentRequest<T>(method: 'get' | 'post', url: string, body?: unknown): Promise<T> {
  try {
    const res = method === 'get' ? await api.get<ApiResponse<T>>(url) : await api.post<ApiResponse<T>>(url, body ?? {});
    if (res.data && res.data.success === false) {
      throw new Error(res.data.message || res.data.error || 'Request failed');
    }
    return (res.data?.data ?? (res.data as unknown)) as T;
  } catch (error: any) {
    const msg = error.response?.data?.message || error.response?.data?.error || error.message || 'Network error';
    const err = new Error(msg) as Error & { code?: string };
    err.code = error.response?.data?.code || error.response?.data?.errorCode;
    throw err;
  }
}

const clean = (o: Record<string, any>) =>
  Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== '' && v !== null));

function thunk<R, A>(type: string, fn: (arg: A) => Promise<R>) {
  return createAsyncThunk<R, A, { rejectValue: string }>(type, async (arg, { rejectWithValue }) => {
    try {
      return await fn(arg);
    } catch (e: any) {
      return rejectWithValue(e.message || 'Request failed');
    }
  });
}

/* ---------------- Settings ---------------- */

export const getRentSettings = thunk<RentSettings, void>('rent/settings', () => rentRequest('get', '/rent/settings'));
/** Domain admin only. */
export const updateRentSettings = thunk<RentSettings, RentSettings>('rent/settings/update', (body) =>
  rentRequest('post', '/rent/settings/update', body)
);

/* ---------------- Summary ---------------- */

export const getRentSummary = thunk<RentSummary, { month?: string; buildingId?: string }>('rent/summary', (p) =>
  rentRequest('post', '/rent/summary', clean(p))
);

/* ---------------- Agreements ---------------- */

export const listRentAgreements = thunk<ListResponse<RentAgreement>, ListParams & { status?: AgreementStatus | '' }>(
  'rent/agreement/list',
  (p) => rentRequest('post', '/rent/agreement/list', clean({ limit: 10, offset: 0, ...p }))
);

export const getRentAgreement = thunk<RentAgreement, string>('rent/agreement/get', (id) =>
  rentRequest('get', `/rent/agreement/${encodeURIComponent(id)}`)
);

export interface AgreementInput {
  propertyId: string;
  tenantId?: string;
  landlordId?: string;
  payerType: 'TENANT' | 'LANDLORD';
  payeeType: 'DOMAIN' | 'LANDLORD';
  startDate: string;
  endDate?: string | null;
  billingCycle: string;
  dueDay: number;
  graceDays?: number;
  firstPeriodMode?: 'PRORATED' | 'FULL';
  securityDeposit?: number;
  notes?: string;
  charges: RentCharge[];
  /** add the building's included-in-rent charges as extra lines (backend default: true) */
  includeBuildingCharges?: boolean;
}

export const addRentAgreement = thunk<RentAgreement, AgreementInput>('rent/agreement/add', (body) =>
  rentRequest('post', '/rent/agreement/add', body)
);

export const editRentAgreement = thunk<RentAgreement, Partial<AgreementInput> & { rentAgreementId: string }>(
  'rent/agreement/edit',
  (body) => rentRequest('post', '/rent/agreement/edit', body)
);

export const activateRentAgreement = thunk<unknown, { rentAgreementId: string; generateFirstInvoice: boolean; includeBuildingCharges?: boolean }>(
  'rent/agreement/activate',
  (body) => rentRequest('post', '/rent/agreement/activate', body)
);
export const holdRentAgreement = thunk<unknown, { rentAgreementId: string; reason?: string }>('rent/agreement/hold', (body) =>
  rentRequest('post', '/rent/agreement/hold', body)
);
export const resumeRentAgreement = thunk<unknown, { rentAgreementId: string }>('rent/agreement/resume', (body) =>
  rentRequest('post', '/rent/agreement/resume', body)
);
export const terminateRentAgreement = thunk<unknown, { rentAgreementId: string; endDate: string; reason?: string }>(
  'rent/agreement/terminate',
  (body) => rentRequest('post', '/rent/agreement/terminate', body)
);

/* ---------------- Invoices ---------------- */

/** The API names these invoiceStatus / paidAmount / balanceAmount (its `status` is the record flag, always ACTIVE). */
export const normalizeInvoice = <T extends Record<string, any>>(i: T): T =>
  i && typeof i === 'object'
    ? {
        ...i,
        status: i.invoiceStatus ?? i.status,
        amountPaid: i.paidAmount ?? i.amountPaid,
        balanceDue: i.balanceAmount ?? i.balanceDue,
      }
    : i;

export const listRentInvoices = thunk<
  ListResponse<RentInvoice>,
  ListParams & { status?: InvoiceStatus | ''; invoiceType?: string; dueFrom?: string; dueTo?: string; rentAgreementId?: string }
>('rent/invoice/list', async (p) => {
  const r = await rentRequest<ListResponse<RentInvoice>>('post', '/rent/invoice/list', clean({ limit: 10, offset: 0, ...p }));
  return { ...r, rows: (r.rows ?? []).map(normalizeInvoice) };
});

export const getRentInvoice = thunk<RentInvoice, string>('rent/invoice/get', async (id) =>
  normalizeInvoice(await rentRequest<RentInvoice>('get', `/rent/invoice/${encodeURIComponent(id)}`))
);

/** Idempotent: `created:false` when the period already has an invoice. */
export const generateRentInvoice = thunk<any, { rentAgreementId: string; periodStart: string }>('rent/invoice/generate', (body) =>
  rentRequest('post', '/rent/invoice/generate', body)
);

export interface InvoiceLine {
  name: Bilingual;
  amount: number;
  chargeType?: ChargeType;
}

export const createOneOffInvoice = thunk<RentInvoice, { rentAgreementId: string; items: InvoiceLine[]; dueDate: string }>(
  'rent/invoice/oneOff',
  (body) => rentRequest('post', '/rent/invoice/one-off', { ...body, invoiceType: 'ONE_OFF' })
);

export const adjustRentInvoice = thunk<
  RentInvoice,
  { rentInvoiceId: string; discountAmount?: number; addItems?: InvoiceLine[]; removeItemIds?: string[] }
>('rent/invoice/adjust', (body) => rentRequest('post', '/rent/invoice/adjust', body));

export const cancelRentInvoice = thunk<unknown, { rentInvoiceId: string; reason?: string }>('rent/invoice/cancel', (body) =>
  rentRequest('post', '/rent/invoice/cancel', body)
);
export const waiveRentInvoice = thunk<unknown, { rentInvoiceId: string; reason?: string }>('rent/invoice/waive', (body) =>
  rentRequest('post', '/rent/invoice/waive', body)
);

/* ---------------- Payments ---------------- */

export const listRentPayments = thunk<ListResponse<RentPayment>, ListParams & { paymentStatus?: PaymentStatus | ''; rentInvoiceId?: string }>(
  'rent/payment/list',
  (p) => rentRequest('post', '/rent/payment/list', clean({ limit: 10, offset: 0, ...p }))
);

export const recordRentPayment = thunk<
  any,
  {
    rentInvoiceId?: string;
    rentInvoiceIds?: string[];
    amount: number;
    paymentMethod: PaymentMethod;
    transactionReference?: string;
    paymentDate?: string;
    proofMediaId?: string;
    bankName?: string;
    bankAccountRef?: string;
    chequeNumber?: string;
    chequeDate?: string;
    notes?: string;
    /** cash or bank account that received the money (default: the method's default account) */
    depositAccountId?: string | null;
    /** LANDLORD = the landlord collected it himself (agency invoices of one landlord only) */
    collectedBy?: 'DOMAIN' | 'LANDLORD';
  }
>('rent/payment/record', (body) => rentRequest('post', '/rent/payment/record', clean(body)));

/** PENDING_VERIFICATION -> COMPLETED (approve) or REJECTED. */
export const verifyRentPayment = thunk<unknown, { paymentId: string; approve: boolean; reason?: string }>(
  'rent/payment/verify',
  (body) => rentRequest('post', '/rent/payment/verify', body)
);
/** Flags REFUNDED; the Stripe refund itself is done in the Stripe dashboard. */
export const refundRentPayment = thunk<unknown, { paymentId: string; reason?: string; refundDate?: string }>('rent/payment/refund', (body) =>
  rentRequest('post', '/rent/payment/refund', body)
);

/* ---------------- Reminders ---------------- */

export const sendRentReminder = thunk<unknown, { rentInvoiceIds: string[]; message?: string }>('rent/reminder/send', (body) =>
  rentRequest('post', '/rent/reminder/send', clean(body))
);
export const getRentReminderLog = thunk<any, string>('rent/reminder/log', (rentInvoiceId) =>
  rentRequest('post', '/rent/reminder/log', { rentInvoiceId })
);

/* ---------------- Documents (not stored in redux) ---------------- */

/** Opens printable HTML (invoice / receipt) in a new tab. */
export async function openRentDocument(path: string) {
  const win = window.open('', '_blank');
  try {
    const data: any = await rentRequest('get', path);
    const html = typeof data === 'string' ? data : data?.html || data?.content || JSON.stringify(data, null, 2);
    if (win) {
      win.document.open();
      win.document.write(html);
      win.document.close();
    }
  } catch (e) {
    win?.close();
    throw e;
  }
}
export const openInvoiceDocument = (id: string) => openRentDocument(`/rent/invoice/${encodeURIComponent(id)}/pdf`);

/** Downloads the invoices .xlsx export. */
export async function exportRentInvoices(filters: Record<string, any>) {
  try {
    const res = await api.post('/rent/export', clean(filters), { responseType: 'blob' });
    const url = URL.createObjectURL(res.data as Blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rent-invoices-${new Date().toISOString().slice(0, 10)}.xlsx`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  } catch (error: any) {
    throw new Error(error.response?.data?.message || error.message || 'Export failed');
  }
}

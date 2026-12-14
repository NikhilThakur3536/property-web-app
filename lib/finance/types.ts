/**
 * Types for the Expense, Collection and Accounting modules.
 * Field names follow the backend design (2026-12-01 expense-collection design, §4)
 * as returned by the backend (see lib/finance/api.ts).
 */

import type { PaymentInfo } from './payment-info';

export type PayerType = 'TENANT' | 'LANDLORD';
export type BillingCycle = 'MONTHLY' | 'QUARTERLY' | 'HALF_YEARLY' | 'YEARLY';
export type UnitAllocationMethod = 'EQUAL' | 'AREA' | 'OCCUPIED_EQUAL' | 'NONE';
export type AllocationType = 'FIXED' | 'PERCENT' | 'EQUAL';
export type PartyType = 'TENANT' | 'LANDLORD' | 'VENDOR' | 'OTHER';

/* ---------- shared ---------- */

export interface Building {
  id: string;
  name: string;
  code: string;
}

export interface Unit {
  id: string;
  buildingId: string;
  name: string;
  area: number; // sq ft
  ownerId: string; // landlord
  tenantId: string | null; // active agreement tenant
  monthlyRent: number;
}

export interface Person {
  id: string;
  name: string;
  email: string;
  phone: string;
  type: PartyType;
}

/* ---------- expense ---------- */

export interface ExpenseCategory {
  id: string;
  code: string;
  name: string;
  description?: string;
  defaultPayerType: 'TENANT' | 'LANDLORD' | 'DOMAIN';
  isSystem: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  accountCode?: string;
}

/** Income-side categories used on building charges and collection invoices (Rent, Maintenance, Utilities…). */
export type CollectionCategoryGroup = 'RENT' | 'SERVICE_CHARGE' | 'UTILITY' | 'TAX' | 'PARKING' | 'AMENITY' | 'COST_RECOVERY' | 'FEE' | 'OTHER';

export interface CollectionCategory {
  id: string;
  code: string;
  name: string;
  description?: string;
  group: CollectionCategoryGroup;
  defaultPayerType: 'TENANT' | 'LANDLORD';
  /** Income account the invoice line posts to. */
  incomeAccountCode: string;
  /** Optional expense category this recovers (for building P&L matching). */
  linkedExpenseCategoryId: string | null;
  /** True when billed by another module (Rent) and not through building charges. */
  billedElsewhere?: boolean;
  isSystem: boolean;
  status: 'ACTIVE' | 'INACTIVE';
}

export interface ExpenseVendor {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address?: string;
  taxRegistrationNumber?: string;
  paymentTermsDays: number;
  bankDetails?: { bankName?: string; iban?: string; accountName?: string; swift?: string } | null;
  /** not stored by the backend */
  categoryIds?: string[];
  status: 'ACTIVE' | 'INACTIVE';
  notes?: string;
}

export interface ContractBuilding {
  buildingId: string;
  allocationType: AllocationType;
  amount: number | null;
  percent: number | null;
  unitAllocationMethod: UnitAllocationMethod;
  isRecoverable: boolean;
}

export type ContractStatus = 'DRAFT' | 'ACTIVE' | 'ENDED' | 'TERMINATED';

export interface ExpenseContract {
  id: string;
  contractNumber: string;
  vendorId: string;
  expenseCategoryId: string;
  title: string;
  startDate: string;
  endDate: string | null;
  billingCycle: BillingCycle;
  amountPerCycle: number;
  taxPercent: number;
  isTaxInclusive: boolean;
  autoDraftBills: boolean;
  contractStatus: ContractStatus;
  buildings: ContractBuilding[];
  notes?: string;
}

export type BillStatus = 'DRAFT' | 'APPROVED' | 'PARTIALLY_PAID' | 'PAID' | 'CANCELLED';

export interface ExpenseBillLine {
  id: string;
  expenseCategoryId: string;
  buildingId: string;
  description: string;
  amount: number;
  taxAmount: number;
  totalAmount: number;
  unitAllocationMethod: UnitAllocationMethod;
  isRecoverable: boolean;
}

export interface ExpenseBill {
  id: string;
  billNumber: string;
  vendorInvoiceNumber: string | null;
  vendorId: string;
  expenseContractId: string | null;
  billDate: string;
  dueDate: string;
  periodStart: string | null;
  periodEnd: string | null;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  billStatus: BillStatus;
  attachmentMediaId?: string | null;
  /** not returned by the backend */
  attachmentName?: string | null;
  vendorName?: string;
  approvedAt: string | null;
  cancelReason?: string;
  notes?: string;
  lines: ExpenseBillLine[];
}

export interface UnitAllocation {
  lineId: string;
  buildingId: string;
  propertyId: string;
  basisValue: number;
  amount: number;
}

export type PaymentMethod = 'BANK_TRANSFER' | 'CHEQUE' | 'CASH' | 'UPI' | 'CARD' | 'OTHER';

export interface ExpensePayment extends PaymentInfo {
  id: string;
  paymentNumber: string;
  vendorId: string;
  paymentDate: string;
  amount: number;
  paymentMethod: PaymentMethod;
  transactionReference?: string;
  /** not returned by the backend */
  paidFromAccountCode?: string;
  notes?: string;
  voided?: boolean;
  voidReason?: string;
  allocations: { expenseBillId: string; amount: number }[];
}

/* ---------- collection ---------- */

export type BillingMode = 'INCLUDED_IN_RENT' | 'SEPARATE_INVOICE' | 'THIRD_PARTY';
export type CalcType = 'FIXED_PER_UNIT' | 'PER_AREA' | 'PERCENT_OF_RENT' | 'COST_RECOVERY';
export type ChargeType = 'TAX' | 'AMENITY' | 'SERVICE_CHARGE' | 'PARKING' | 'UTILITY' | 'OTHER';

export interface BuildingCharge {
  id: string;
  buildingId: string;
  collectionCategoryId: string;
  /** Linked expense category, used to match the charge against costs. */
  expenseCategoryId: string;
  chargeType: ChargeType;
  name: string;
  calcType: CalcType;
  rate: number;
  percent: number | null;
  markupPercent: number | null;
  billingMode: BillingMode;
  payerType: PayerType;
  vacantPayerType: 'LANDLORD' | 'DOMAIN' | 'NONE';
  billingCycle: BillingCycle;
  isTaxable: boolean;
  taxPercent: number;
  thirdPartyVendorId: string | null;
  effectiveFrom: string;
  effectiveTo: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  notes?: string;
}

export interface ChargeOverride {
  id: string;
  buildingChargeId: string;
  propertyId: string;
  isExempt: boolean;
  rate: number | null;
  fixedAmount: number | null;
  payerType: PayerType | null;
  note?: string;
}

export type CollectionInvoiceStatus = 'UPCOMING' | 'DUE' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'CANCELLED' | 'WAIVED';
export type CollectionInvoiceType = 'RECURRING' | 'ONE_OFF' | 'COST_RECOVERY' | 'RENT';

export interface CollectionInvoiceItem {
  id: string;
  buildingChargeId: string | null;
  collectionCategoryId: string | null;
  expenseCategoryId: string | null;
  propertyId: string;
  name: string;
  calcType: CalcType;
  quantity: number;
  unitAmount: number;
  amount: number;
  taxPercent: number;
  taxAmount: number;
}

export interface CollectionInvoice {
  id: string;
  invoiceNumber: string;
  buildingId: string;
  payerType: PayerType;
  payerUserId: string;
  invoiceType: CollectionInvoiceType;
  periodStart: string;
  periodEnd: string;
  issueDate: string;
  dueDate: string;
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  lateFeeAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceAmount: number;
  invoiceStatus: CollectionInvoiceStatus;
  lastReminderAt: string | null;
  items: CollectionInvoiceItem[];
  /** payer / unit names embedded by the API (list rows have no items) */
  payerName?: string;
  payerContact?: string;
  billingCycle?: string;
  unitLabels?: string[];
  cancelReason?: string | null;
  notes?: string | null;
  /** RENT rows come from the rent module; link there instead of the collection invoice page */
  href?: string;
}

export type IncomingPaymentStatus = 'PENDING' | 'PENDING_VERIFICATION' | 'COMPLETED' | 'FAILED' | 'REJECTED' | 'REFUNDED';
export type IncomingMethod = 'STRIPE' | 'BANK_TRANSFER' | 'CHEQUE' | 'CASH' | 'UPI' | 'OTHER' | 'CARD';

export interface CollectionPayment extends PaymentInfo {
  id: string;
  receiptNumber: string;
  payerUserId: string;
  payerType: PayerType;
  buildingId: string;
  paymentDate: string;
  amount: number;
  method: IncomingMethod;
  paymentStatus: IncomingPaymentStatus;
  recordedByType: string;
  proofName: string | null;
  notes?: string | null;
  payerName?: string;
  reference?: string;
  allocations: { collectionInvoiceId: string; amount: number }[];
  /** RENT = rent invoice receipt, COLLECTION = collection invoice receipt, DIRECT = paid without an invoice (fees, bookings, top-ups) */
  source?: 'RENT' | 'COLLECTION' | 'DIRECT';
  /** collection categories this payment covers (from the invoice lines, or set directly) */
  categoryIds?: string[];
  /** rent invoice reference when source is RENT */
  rentInvoiceRef?: string | null;
  propertyId?: string | null;
  description?: string | null;
}

export interface ReminderLog {
  id: string;
  collectionInvoiceId: string;
  reminderType: 'INVOICE_ISSUED' | 'UPCOMING' | 'DUE_TODAY' | 'OVERDUE' | 'PAYMENT_RECEIVED' | 'PROOF_REJECTED' | 'MANUAL';
  channel: 'EMAIL' | 'IN_APP';
  recipient: string;
  deliveryStatus: 'SENT' | 'FAILED' | 'SKIPPED';
  sentAt: string;
}

/* ---------- accounting ---------- */

export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';

export interface Account {
  id: string;
  /** account group from the backend chart (account category) */
  categoryId?: string;
  parentId?: string | null;
  level?: number;
  description?: string | null;
  code: string;
  name: string;
  type: AccountType;
  parentCode: string | null;
  isPostingAllowed: boolean;
  isSystem: boolean;
  isCashOrBank: boolean;
  isContra?: boolean;
  isActive: boolean;
}

export interface PostingMapping {
  id?: string;
  name?: string;
  categoryType?: string;
  requiresCashOrBank?: boolean;
  overrideCount?: number;
  /** role can have a per-building account */
  buildingOverride?: boolean;
  /** family roles (one account per supplier / tenant ...) are mapped per party, not here */
  subjectType?: string | null;
  roleKey: string;
  accountCode: string;
  buildingId: string | null;
  autoCreated: boolean;
}

export interface CostCenter {
  id: string;
  code: string;
  name: string;
  buildingId: string | null;
  isSystem: boolean;
}

export interface AccountingPeriod {
  id: string;
  periodNo: number;
  name: string;
  startDate: string;
  endDate: string;
  isClosed: boolean;
  closedAt: string | null;
}

export interface FiscalYear {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isClosed: boolean;
  periods: AccountingPeriod[];
}

export type JournalStatus = 'DRAFT' | 'POSTED' | 'REVERSED';

export interface JournalLine {
  lineNo: number;
  accountCode: string;
  accountId?: string;
  costCenterId?: string | null;
  partyName?: string | null;
  debit: number;
  credit: number;
  buildingId: string | null;
  propertyId: string | null;
  partyType: PartyType | null;
  partyId: string | null;
  description?: string;
}

export interface JournalEntry {
  id: string;
  version?: number;
  createdAt?: string | null;
  voucherNo: string;
  voucherType: string;
  transactionDate: string;
  postingDate: string;
  narration: string;
  referenceNo?: string;
  totalDebit: number;
  totalCredit: number;
  journalStatus: JournalStatus;
  entryType: 'SYSTEM' | 'MANUAL';
  eventCode?: string;
  sourceType?: string;
  sourceId?: string;
  buildingId: string | null;
  reversalOfId?: string | null;
  reversedById?: string | null;
  isOpening?: boolean;
  lines: JournalLine[];
}

export type PostStatus = 'PENDING' | 'POSTED' | 'FAILED' | 'SKIPPED';

export interface AccountingEvent {
  id: string;
  eventCode: string;
  sourceType: string;
  sourceRef: string;
  revision: number;
  eventDate: string;
  postStatus: PostStatus;
  attempts: number;
  lastError: string | null;
  journalVoucherNo: string | null;
}

export type DepositTxnType = 'COLLECT' | 'REFUND' | 'APPLY_DAMAGES' | 'APPLY_INVOICE' | 'FORFEIT';

export interface DepositTxn {
  id: string;
  agreementRef: string;
  tenantId: string;
  propertyId: string;
  buildingId: string;
  txnType: DepositTxnType;
  amount: number;
  txnDate: string;
  paymentMethod?: string;
  notes?: string;
}

export interface DepositAgreement {
  agreementRef: string;
  tenantId: string;
  propertyId: string;
  buildingId: string;
  securityDeposit: number;
  heldBy: 'DOMAIN' | 'LANDLORD';
  agreementStatus: 'ACTIVE' | 'ENDED' | 'TERMINATED';
}

export interface LandlordPayout {
  id: string;
  payoutNumber: string;
  landlordId: string;
  payoutDate: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  notes?: string;
}

export interface AccountingSettings {
  isEnabled: boolean;
  enabledAt?: string | null;
  requireSeparatePoster?: boolean | null;
  frozen?: string[];
  goLiveDate: string;
  fiscalYearStartMonth: number;
  baseCurrencyCode: string;
  revenueRecognition: 'ON_INVOICE' | 'OVER_PERIOD';
  retainedEarningsAccountCode?: string;
  retainedEarningsAccountId?: string | null;
}

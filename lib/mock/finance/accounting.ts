/**
 * MOCK DATA — Accounting module. The journals below are generated from the mock
 * expense, collection and rent data with the posting rules in the design (§5.E),
 * so trial balance, P&L, balance sheet and statements all agree with each other.
 */
import type {
  CollectionInvoice,
  CollectionPayment,
  Account,
  AccountType,
  AccountingEvent,
  AccountingSettings,
  CostCenter,
  DepositAgreement,
  DepositTxn,
  FiscalYear,
  JournalEntry,
  JournalLine,
  LandlordPayout,
  PartyType,
  PostingMapping,
} from '@/lib/finance/types';
import { BUILDINGS, DEMO_TODAY, MONTHS, UNITS, addDays, monthEnd, monthStart, round2 } from './common';
import { EXPENSE_BILLS, EXPENSE_CATEGORIES, EXPENSE_PAYMENTS } from './expense';
import { BUILDING_CHARGES, COLLECTION_CATEGORIES, COLLECTION_INVOICES, COLLECTION_PAYMENTS, DIRECT_PAYMENTS } from './collection';

export const ACCOUNTING_SETTINGS: AccountingSettings = {
  isEnabled: true,
  goLiveDate: '2026-09-01',
  fiscalYearStartMonth: 1,
  baseCurrencyCode: 'AED',
  revenueRecognition: 'ON_INVOICE',
  retainedEarningsAccountCode: 'RETAINED_EARNINGS',
};

/* ---------------- chart of accounts ---------------- */

const NAMES: Record<string, string> = {
  ASSETS: 'Assets', LIABILITIES: 'Liabilities', EQUITY: 'Equity', REVENUE: 'Revenue', EXPENSES: 'Expenses',
  CASH_IN_HAND: 'Cash in Hand', BANK_ACCOUNT: 'Bank Account - ENBD Operating', STRIPE_CLEARING: 'Stripe Clearing', TENANT_RECEIVABLE: 'Tenant Receivable',
  VAT_INPUT_RECOVERABLE: 'VAT Input Recoverable', PREPAID_EXPENSES: 'Prepaid Expenses',
  LANDLORD_PAYABLE: 'Landlord Payable', VENDOR_PAYABLE: 'Vendor Payable', SECURITY_DEPOSIT_LIABILITY: 'Security Deposit Liability',
  CUSTOMER_ADVANCE: 'Customer Advance', UNEARNED_RENT: 'Unearned Rent', VAT_OUTPUT_PAYABLE: 'VAT Output Payable', SERVICE_PROVIDER_PAYABLE: 'Service Provider Payable',
  OWNER_CAPITAL: 'Owner Capital', RETAINED_EARNINGS: 'Retained Earnings', OPENING_BALANCE_EQUITY: 'Opening Balance Equity',
  RENT_INCOME: 'Rent Income', SERVICE_CHARGE_INCOME: 'Service Charge Income', PARKING_INCOME: 'Parking Income', AMENITY_INCOME: 'Amenity Income',
  UTILITY_RECOVERY_INCOME: 'Utility Recovery Income', LATE_FEE_INCOME: 'Late Fee Income', DAMAGE_RECOVERY_INCOME: 'Damage Recovery Income',
  DEPOSIT_FORFEITURE_INCOME: 'Deposit Forfeiture Income', HOME_SERVICE_INCOME: 'Home Service Income', COST_RECOVERY_INCOME: 'Cost Recovery Income',
  MANAGEMENT_FEE_INCOME: 'Management Fee Income', OTHER_OPERATING_INCOME: 'Other Operating Income', RENT_DISCOUNT: 'Rent Discount (contra)', RENT_WAIVER: 'Rent Waiver (contra)',
  PAYMENT_GATEWAY_FEES: 'Payment Gateway Fees', BAD_DEBT_EXPENSE: 'Bad Debt Expense', HOME_SERVICE_COST: 'Home Service Cost', ROUNDING_DIFF: 'Rounding Difference',
};

const GROUPS: [AccountType, string, string[]][] = [
  ['ASSET', 'ASSETS', ['CASH_IN_HAND', 'BANK_ACCOUNT', 'STRIPE_CLEARING', 'TENANT_RECEIVABLE', 'VAT_INPUT_RECOVERABLE', 'PREPAID_EXPENSES']],
  ['LIABILITY', 'LIABILITIES', ['LANDLORD_PAYABLE', 'VENDOR_PAYABLE', 'SECURITY_DEPOSIT_LIABILITY', 'CUSTOMER_ADVANCE', 'UNEARNED_RENT', 'VAT_OUTPUT_PAYABLE', 'SERVICE_PROVIDER_PAYABLE']],
  ['EQUITY', 'EQUITY', ['OWNER_CAPITAL', 'RETAINED_EARNINGS', 'OPENING_BALANCE_EQUITY']],
  ['REVENUE', 'REVENUE', ['RENT_INCOME', 'SERVICE_CHARGE_INCOME', 'PARKING_INCOME', 'AMENITY_INCOME', 'UTILITY_RECOVERY_INCOME', 'LATE_FEE_INCOME', 'DAMAGE_RECOVERY_INCOME', 'DEPOSIT_FORFEITURE_INCOME', 'HOME_SERVICE_INCOME', 'COST_RECOVERY_INCOME', 'MANAGEMENT_FEE_INCOME', 'OTHER_OPERATING_INCOME', 'RENT_DISCOUNT', 'RENT_WAIVER']],
  ['EXPENSE', 'EXPENSES', [...EXPENSE_CATEGORIES.map((c) => `EXP_${c.code}`), 'PAYMENT_GATEWAY_FEES', 'BAD_DEBT_EXPENSE', 'HOME_SERVICE_COST', 'ROUNDING_DIFF']],
];

export const ACCOUNTS: Account[] = GROUPS.flatMap(([type, head, codes]) => [
  { id: head, code: head, name: NAMES[head], type, parentCode: null, isPostingAllowed: false, isSystem: true, isCashOrBank: false, isActive: true },
  ...codes.map<Account>((code) => ({
    id: code,
    code,
    name: NAMES[code] ?? `${EXPENSE_CATEGORIES.find((c) => `EXP_${c.code}` === code)?.name ?? code} Expense`,
    type,
    parentCode: head,
    isPostingAllowed: true,
    isSystem: true,
    isCashOrBank: ['CASH_IN_HAND', 'BANK_ACCOUNT', 'STRIPE_CLEARING'].includes(code),
    isContra: code === 'RENT_DISCOUNT' || code === 'RENT_WAIVER',
    isActive: true,
  })),
]);
// a domain-created bank sub account
ACCOUNTS.splice(ACCOUNTS.findIndex((a) => a.code === 'STRIPE_CLEARING'), 0, {
  id: 'BANK_ADCB_DEPOSITS', code: 'BANK_ADCB_DEPOSITS', name: 'Bank Account - ADCB Deposits', type: 'ASSET', parentCode: 'ASSETS',
  isPostingAllowed: true, isSystem: false, isCashOrBank: true, isActive: true,
});

export const accountName = (code: string) => ACCOUNTS.find((a) => a.code === code)?.name ?? code;
export const accountType = (code: string) => ACCOUNTS.find((a) => a.code === code)?.type ?? 'ASSET';

export const POSTING_MAPPINGS: PostingMapping[] = [
  ...ACCOUNTS.filter((a) => a.isPostingAllowed && a.isSystem).map<PostingMapping>((a) => ({
    roleKey: a.code,
    accountCode: a.code,
    buildingId: null,
    autoCreated: ['HOME_SERVICE_COST', 'ROUNDING_DIFF', 'MANAGEMENT_FEE_INCOME'].includes(a.code),
  })),
  { roleKey: 'BANK_ACCOUNT', accountCode: 'BANK_ADCB_DEPOSITS', buildingId: 'b3', autoCreated: false },
];

export const COST_CENTERS: CostCenter[] = [
  ...BUILDINGS.map<CostCenter>((b) => ({ id: `cc-${b.id}`, code: `CC-${b.code}`, name: b.name, buildingId: b.id, isSystem: true })),
  { id: 'cc-ho', code: 'CC-HO', name: 'Head Office', buildingId: null, isSystem: false },
];

/* ---------------- periods ---------------- */

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function fy(year: number, closedThrough: number, yearClosed: boolean): FiscalYear {
  return {
    id: `fy${year}`,
    name: `FY ${year}`,
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`,
    isClosed: yearClosed,
    periods: MONTH_NAMES.map((n, i) => {
      const m = `${year}-${String(i + 1).padStart(2, '0')}`;
      return {
        id: `fy${year}-p${i + 1}`,
        periodNo: i + 1,
        name: `${n} ${year}`,
        startDate: monthStart(m),
        endDate: monthEnd(m),
        isClosed: i + 1 <= closedThrough,
        closedAt: i + 1 <= closedThrough ? `${addDays(monthEnd(m), 5)}T12:00:00Z` : null,
      };
    }),
  };
}

export const FISCAL_YEARS: FiscalYear[] = [fy(2027, 0, false), fy(2026, 10, false)];

/* ---------------- journals ---------------- */

type Draft = Omit<JournalEntry, 'id' | 'voucherNo' | 'totalDebit' | 'totalCredit' | 'postingDate' | 'lines'> & {
  lines: Omit<JournalLine, 'lineNo'>[];
};

const L = (
  accountCode: string,
  debit: number,
  credit: number,
  opts: { b?: string | null; p?: string | null; pt?: PartyType | null; pid?: string | null; d?: string } = {}
): Omit<JournalLine, 'lineNo'> => ({
  accountCode,
  debit: round2(debit),
  credit: round2(credit),
  buildingId: opts.b ?? null,
  propertyId: opts.p ?? null,
  partyType: opts.pt ?? null,
  partyId: opts.pid ?? null,
  description: opts.d,
});

const drafts: Draft[] = [];
const sys = (d: Omit<Draft, 'entryType' | 'journalStatus'> & Partial<Pick<Draft, 'journalStatus'>>) =>
  drafts.push({ entryType: 'SYSTEM', journalStatus: 'POSTED', ...d });

/** Landlord-payee leases: units owned by Priya Menon (ll4) are run on the agency model. */
const isAgency = (unitId: string) => UNITS.find((u) => u.id === unitId)?.ownerId === 'll4';

const occupied = UNITS.filter((u) => u.tenantId);
const SECURITY_RATE: Record<string, number> = Object.fromEntries(BUILDING_CHARGES.filter((c) => c.expenseCategoryId === 'cat-sec').map((c) => [c.buildingId, c.rate]));

// G1 opening balances at go-live
{
  const arOpen = occupied.slice(0, 5).map((u) => ({ u, amt: u.monthlyRent }));
  const depositsDomain = occupied.filter((u) => !isAgency(u.id));
  const depTotal = depositsDomain.reduce((a, u) => a + u.monthlyRent, 0);
  const bank = 850000;
  const arTotal = arOpen.reduce((a, x) => a + x.amt, 0);
  sys({
    voucherType: 'OPENING', transactionDate: '2026-09-01', narration: 'Opening balances at accounting go-live', eventCode: 'OPENING_BALANCES',
    sourceType: 'OPENING', sourceId: 'go-live', buildingId: null, isOpening: true,
    lines: [
      L('BANK_ACCOUNT', bank, 0, { d: 'Bank balance per statement 31 Aug' }),
      ...arOpen.map((x) => L('TENANT_RECEIVABLE', x.amt, 0, { b: x.u.buildingId, p: x.u.id, pt: 'TENANT', pid: x.u.tenantId, d: 'Open rent invoice (Aug)' })),
      ...depositsDomain.map((u) => L('SECURITY_DEPOSIT_LIABILITY', 0, u.monthlyRent, { b: u.buildingId, p: u.id, pt: 'TENANT', pid: u.tenantId, d: 'Deposit held' })),
      L('OPENING_BALANCE_EQUITY', 0, bank + arTotal - depTotal),
    ],
  });
}

/** Individual rent receipts (one per tenant per month). The building-level receipt journals below sum these. */
export const RENT_PAYMENTS: CollectionPayment[] = [];
/** Rent invoices (one per tenant per month), mirrored into the Collection invoice list under the Rent category. */
export const RENT_INVOICES: CollectionInvoice[] = [];
const RENT_METHODS = ['BANK_TRANSFER', 'STRIPE', 'CHEQUE', 'BANK_TRANSFER', 'CASH'] as const;

// A1 / C1 rent invoices, B1 / C3 rent receipts — one journal per building per month
for (const m of MONTHS) {
  for (const b of BUILDINGS) {
    const units = occupied.filter((u) => u.buildingId === b.id);
    if (!units.length) continue;
    const lines: Omit<JournalLine, 'lineNo'>[] = [];
    let rent = 0;
    let sec = 0;
    let vat = 0;
    for (const u of units) {
      const s = isAgency(u.id) ? 0 : SECURITY_RATE[b.id] ?? 0;
      const v = round2(s * 0.05);
      lines.push(L('TENANT_RECEIVABLE', u.monthlyRent + s + v, 0, { b: b.id, p: u.id, pt: 'TENANT', pid: u.tenantId, d: `Rent ${m}` }));
      if (isAgency(u.id)) lines.push(L('LANDLORD_PAYABLE', 0, u.monthlyRent, { b: b.id, p: u.id, pt: 'LANDLORD', pid: u.ownerId, d: 'Landlord-payee lease' }));
      else rent += u.monthlyRent;
      sec += s;
      vat += v;
    }
    if (rent) lines.push(L('RENT_INCOME', 0, rent, { b: b.id }));
    if (sec) lines.push(L('SERVICE_CHARGE_INCOME', 0, sec, { b: b.id, d: 'Security (included in rent)' }));
    if (vat) lines.push(L('VAT_OUTPUT_PAYABLE', 0, vat, { b: b.id }));
    sys({
      voucherType: 'SALES_INVOICE', transactionDate: monthStart(m), narration: `Rent invoices · ${b.name} · ${m} (${units.length} invoices)`,
      eventCode: 'RENT_INVOICE_ISSUED', sourceType: 'RENT_INVOICE', sourceId: `${b.id}-${m}`, buildingId: b.id, referenceNo: `RENT-${b.code}-${m}`, lines,
    });

    // receipts: Sep/Oct fully paid, Nov all but 2 per building, Dec 3 tenants paid early
    const payers = m === '2026-12' ? units.slice(0, 3) : m === '2026-11' ? units.slice(2) : units;
    if (!payers.length) continue;
    const date = m === '2026-12' ? '2026-12-01' : addDays(monthStart(m), 5);
    const amount = (u: (typeof units)[number]) => {
      const s = isAgency(u.id) ? 0 : SECURITY_RATE[b.id] ?? 0;
      return u.monthlyRent + s + round2(s * 0.05);
    };
    const total = payers.reduce((a, u) => a + amount(u), 0);
    const stripePart = round2(total * 0.3);
    const rentRef = (u: (typeof units)[number]) => `RENT-${b.code}-${m.replace('-', '')}-${u.name.split('-').pop()}`;
    const rentInvId = (u: (typeof units)[number]) => `ri-${u.id}-${m}`;
    for (const u of units) {
      const s = isAgency(u.id) ? 0 : SECURITY_RATE[b.id] ?? 0;
      const v = round2(s * 0.05);
      const total = round2(u.monthlyRent + s + v);
      const paid = payers.includes(u);
      const dueDate = addDays(monthStart(m), 14);
      const status = paid ? 'PAID' : dueDate < DEMO_TODAY ? 'OVERDUE' : 'DUE';
      RENT_INVOICES.push({
        id: rentInvId(u),
        invoiceNumber: rentRef(u),
        buildingId: b.id,
        payerType: 'TENANT',
        payerUserId: u.tenantId!,
        invoiceType: 'RENT',
        periodStart: monthStart(m),
        periodEnd: monthEnd(m),
        issueDate: monthStart(m),
        dueDate,
        subtotal: round2(u.monthlyRent + s),
        taxAmount: v,
        discountAmount: 0,
        lateFeeAmount: 0,
        totalAmount: total,
        paidAmount: paid ? total : 0,
        balanceAmount: paid ? 0 : total,
        invoiceStatus: status,
        lastReminderAt: status === 'OVERDUE' ? `${addDays(dueDate, 3)}T06:00:00Z` : null,
        items: [
          { id: `${rentInvId(u)}-rent`, buildingChargeId: null, collectionCategoryId: 'ccat-rent', expenseCategoryId: null, propertyId: u.id, name: isAgency(u.id) ? 'Monthly rent (landlord-payee lease)' : 'Monthly rent', calcType: 'FIXED_PER_UNIT', quantity: 1, unitAmount: u.monthlyRent, amount: u.monthlyRent, taxPercent: 0, taxAmount: 0 },
          ...(s ? [{ id: `${rentInvId(u)}-sec`, buildingChargeId: `${b.id}-sec`, collectionCategoryId: 'ccat-sec', expenseCategoryId: 'cat-sec', propertyId: u.id, name: 'Security (included in rent)', calcType: 'FIXED_PER_UNIT' as const, quantity: 1, unitAmount: s, amount: s, taxPercent: 5, taxAmount: v }] : []),
        ],
      });
    }
    payers.forEach((u, i) => {
      const method = RENT_METHODS[(RENT_PAYMENTS.length + i) % RENT_METHODS.length];
      const s = isAgency(u.id) ? 0 : SECURITY_RATE[b.id] ?? 0;
      RENT_PAYMENTS.push({
        id: `rp-${u.id}-${m}`,
        receiptNumber: `RCPT-R${String(1000 + RENT_PAYMENTS.length + 1)}`,
        payerUserId: u.tenantId!,
        payerType: 'TENANT',
        buildingId: b.id,
        paymentDate: m === '2026-12' ? date : addDays(date, i % 4),
        amount: round2(amount(u)),
        method,
        paymentStatus: 'COMPLETED',
        recordedByType: method === 'STRIPE' ? 'PAYER' : i % 2 ? 'DOMAIN' : 'BUILDING_MANAGER',
        proofName: method === 'BANK_TRANSFER' ? `rent-transfer-${u.name}-${m}.pdf` : null,
        reference: method === 'STRIPE' ? `pi_3R${((RENT_PAYMENTS.length + 11) * 7907).toString(36)}` : method === 'CHEQUE' ? `CHQ-${200100 + RENT_PAYMENTS.length}` : `REF${9100 + RENT_PAYMENTS.length}`,
        allocations: [{ collectionInvoiceId: rentInvId(u), amount: round2(amount(u)) }],
        source: 'RENT',
        categoryIds: s ? ['ccat-rent', 'ccat-sec'] : ['ccat-rent'],
        rentInvoiceRef: rentRef(u),
        propertyId: u.id,
        description: `Rent ${m}${s ? ' incl. security' : ''}`,
      });
    });
    // Dec: two more tenants per building uploaded transfer proofs (not posted until approved)
    if (m === '2026-12')
      units.slice(3, 5).forEach((u, i) =>
        RENT_PAYMENTS.push({
          id: `rp-${u.id}-${m}-proof`,
          receiptNumber: `RCPT-R${String(1000 + RENT_PAYMENTS.length + 1)}`,
          payerUserId: u.tenantId!,
          payerType: 'TENANT',
          buildingId: b.id,
          paymentDate: i ? '2026-12-02' : '2026-12-01',
          amount: round2(amount(u)),
          method: 'BANK_TRANSFER',
          paymentStatus: 'PENDING_VERIFICATION',
          recordedByType: 'PAYER',
          proofName: `rent-proof-${u.name}.jpg`,
          reference: `UPLOAD-R${RENT_PAYMENTS.length + 1}`,
          allocations: [{ collectionInvoiceId: rentInvId(u), amount: round2(amount(u)) }],
          source: 'RENT',
          categoryIds: isAgency(u.id) ? ['ccat-rent'] : ['ccat-rent', 'ccat-sec'],
          rentInvoiceRef: rentRef(u),
          propertyId: u.id,
          description: `Rent ${m}`,
        })
      );
    sys({
      voucherType: 'RECEIPT', transactionDate: date, narration: `Rent receipts · ${b.name} · ${m}`, eventCode: 'PAYMENT_RECEIVED',
      sourceType: 'PAYMENT', sourceId: `rentpay-${b.id}-${m}`, buildingId: b.id,
      lines: [
        L(b.id === 'b3' ? 'BANK_ADCB_DEPOSITS' : 'BANK_ACCOUNT', total - stripePart, 0, { b: b.id, d: 'Bank transfers & cheques' }),
        L('STRIPE_CLEARING', stripePart, 0, { b: b.id, d: 'Card payments' }),
        ...payers.map((u) => L('TENANT_RECEIVABLE', 0, amount(u), { b: b.id, p: u.id, pt: 'TENANT', pid: u.tenantId })),
      ],
    });
    // B4 stripe fee
    sys({
      voucherType: 'PAYMENT', transactionDate: date, narration: `Stripe fees · ${b.name} · ${m}`, eventCode: 'STRIPE_FEE', sourceType: 'PAYMENT', sourceId: `fee-${b.id}-${m}`, buildingId: b.id,
      lines: [L('PAYMENT_GATEWAY_FEES', round2(stripePart * 0.029), 0, { b: b.id }), L('STRIPE_CLEARING', 0, round2(stripePart * 0.029), { b: b.id })],
    });
  }
}

// opening AR collected in Sep
{
  const arOpen = occupied.slice(0, 5);
  const t = arOpen.reduce((a, u) => a + u.monthlyRent, 0);
  sys({
    voucherType: 'RECEIPT', transactionDate: '2026-09-10', narration: 'Collection of August arrears', eventCode: 'PAYMENT_RECEIVED', sourceType: 'PAYMENT', sourceId: 'arrears-aug', buildingId: null,
    lines: [L('BANK_ACCOUNT', t, 0), ...arOpen.map((u) => L('TENANT_RECEIVABLE', 0, u.monthlyRent, { b: u.buildingId, p: u.id, pt: 'TENANT', pid: u.tenantId }))],
  });
}

// B5 stripe payouts monthly
for (const m of MONTHS.slice(0, 3)) {
  const fees = drafts.filter((d) => d.eventCode === 'PAYMENT_RECEIVED' && d.transactionDate.startsWith(m));
  const inStripe = fees.flatMap((d) => d.lines).filter((l) => l.accountCode === 'STRIPE_CLEARING').reduce((a, l) => a + l.debit, 0);
  const net = round2(inStripe * 0.971);
  sys({
    voucherType: 'CONTRA', transactionDate: addDays(monthEnd(m), -2), narration: `Stripe payout · ${m}`, eventCode: 'STRIPE_PAYOUT', sourceType: 'STRIPE_PAYOUT', sourceId: `po-${m}`, buildingId: null,
    lines: [L('BANK_ACCOUNT', net, 0), L('STRIPE_CLEARING', 0, net)],
  });
}

// F1 expense bills approved, F3 supplier payments
for (const bill of EXPENSE_BILLS) {
  if (!bill.approvedAt) continue;
  sys({
    voucherType: 'PURCHASE', transactionDate: bill.billDate, narration: `Supplier bill ${bill.billNumber}`, eventCode: 'EXPENSE_BILL_APPROVED', sourceType: 'EXPENSE_BILL', sourceId: bill.id,
    referenceNo: bill.vendorInvoiceNumber ?? undefined, buildingId: bill.lines.length === 1 ? bill.lines[0].buildingId : null,
    lines: [
      ...bill.lines.map((l) => L(`EXP_${EXPENSE_CATEGORIES.find((c) => c.id === l.expenseCategoryId)?.code}`, l.amount, 0, { b: l.buildingId, d: l.description })),
      L('VAT_INPUT_RECOVERABLE', bill.taxAmount, 0),
      L('VENDOR_PAYABLE', 0, bill.totalAmount, { pt: 'VENDOR', pid: bill.vendorId }),
    ],
  });
}
for (const p of EXPENSE_PAYMENTS) {
  sys({
    voucherType: 'PAYMENT', transactionDate: p.paymentDate, narration: `Supplier payment ${p.paymentNumber}`, eventCode: 'EXPENSE_PAYMENT_MADE', sourceType: 'EXPENSE_PAYMENT', sourceId: p.id,
    referenceNo: p.transactionReference, buildingId: null,
    lines: [L('VENDOR_PAYABLE', p.amount, 0, { pt: 'VENDOR', pid: p.vendorId }), L(p.paidFromAccountCode ?? 'BANK_ACCOUNT', 0, p.amount)],
  });
}

// F5 / F6 collection invoices, F7 collection receipts
for (const inv of COLLECTION_INVOICES) {
  if (inv.invoiceStatus === 'CANCELLED') continue;
  const byAcc = new Map<string, number>();
  for (const it of inv.items) {
    const acc = inv.invoiceType === 'COST_RECOVERY' ? 'COST_RECOVERY_INCOME' : COLLECTION_CATEGORIES.find((c) => c.id === it.collectionCategoryId)?.incomeAccountCode ?? 'OTHER_OPERATING_INCOME';
    byAcc.set(acc, (byAcc.get(acc) ?? 0) + it.amount);
  }
  sys({
    voucherType: 'SALES_INVOICE', transactionDate: inv.issueDate, narration: `Collection invoice ${inv.invoiceNumber}`,
    eventCode: inv.invoiceType === 'COST_RECOVERY' ? 'COST_RECOVERY_INVOICE_ISSUED' : 'COLLECTION_INVOICE_ISSUED', sourceType: 'COLLECTION_INVOICE', sourceId: inv.id, buildingId: inv.buildingId,
    lines: [
      L('TENANT_RECEIVABLE', inv.totalAmount - inv.lateFeeAmount, 0, { b: inv.buildingId, pt: inv.payerType, pid: inv.payerUserId }),
      ...[...byAcc].map(([acc, amt]) => L(acc, 0, amt, { b: inv.buildingId })),
      ...(inv.taxAmount ? [L('VAT_OUTPUT_PAYABLE', 0, inv.taxAmount, { b: inv.buildingId })] : []),
    ],
  });
  if (inv.lateFeeAmount)
    sys({
      voucherType: 'SALES_INVOICE', transactionDate: addDays(inv.dueDate, 5), narration: `Late fee on ${inv.invoiceNumber}`, eventCode: 'LATE_FEE_APPLIED', sourceType: 'COLLECTION_INVOICE', sourceId: inv.id, buildingId: inv.buildingId,
      lines: [L('TENANT_RECEIVABLE', inv.lateFeeAmount, 0, { b: inv.buildingId, pt: inv.payerType, pid: inv.payerUserId }), L('LATE_FEE_INCOME', 0, inv.lateFeeAmount, { b: inv.buildingId })],
    });
}
for (const p of COLLECTION_PAYMENTS.filter((x) => x.paymentStatus === 'COMPLETED')) {
  const dr = p.method === 'CASH' ? 'CASH_IN_HAND' : p.method === 'STRIPE' ? 'STRIPE_CLEARING' : 'BANK_ACCOUNT';
  sys({
    voucherType: 'RECEIPT', transactionDate: p.paymentDate, narration: `Collection receipt ${p.receiptNumber}`, eventCode: 'PAYMENT_RECEIVED', sourceType: 'PAYMENT', sourceId: p.id, buildingId: p.buildingId,
    lines: [L(dr, p.amount, 0, { b: p.buildingId }), L('TENANT_RECEIVABLE', 0, p.amount, { b: p.buildingId, pt: p.payerType, pid: p.payerUserId })],
  });
}

// direct payments (no invoice): straight to the category's income account
for (const p of DIRECT_PAYMENTS.filter((x) => x.paymentStatus === 'COMPLETED')) {
  const dr = p.method === 'CASH' ? 'CASH_IN_HAND' : p.method === 'STRIPE' ? 'STRIPE_CLEARING' : 'BANK_ACCOUNT';
  const cr = COLLECTION_CATEGORIES.find((c) => c.id === p.categoryIds?.[0])?.incomeAccountCode ?? 'OTHER_OPERATING_INCOME';
  sys({
    voucherType: 'RECEIPT', transactionDate: p.paymentDate, narration: `${p.description ?? 'Direct payment'} · ${p.receiptNumber}`, eventCode: 'PAYMENT_RECEIVED', sourceType: 'PAYMENT', sourceId: p.id, buildingId: p.buildingId,
    lines: [L(dr, p.amount, 0, { b: p.buildingId }), L(cr, 0, p.amount, { b: p.buildingId, p: p.propertyId ?? undefined, pt: p.payerType, pid: p.payerUserId })],
  });
}

/* ---------------- deposits ---------------- */

export const DEPOSIT_AGREEMENTS: DepositAgreement[] = occupied.map((u, i) => ({
  agreementRef: `RA-2026-${String(101 + i)}`,
  tenantId: u.tenantId!,
  propertyId: u.id,
  buildingId: u.buildingId,
  securityDeposit: u.monthlyRent,
  heldBy: isAgency(u.id) ? 'LANDLORD' : 'DOMAIN',
  agreementStatus: i === 3 || i === 9 ? 'ENDED' : 'ACTIVE',
}));

export const DEPOSIT_TXNS: DepositTxn[] = (() => {
  const out: DepositTxn[] = [];
  let n = 1;
  for (const a of DEPOSIT_AGREEMENTS) {
    out.push({ id: `dt${n++}`, agreementRef: a.agreementRef, tenantId: a.tenantId, propertyId: a.propertyId, buildingId: a.buildingId, txnType: 'COLLECT', amount: a.securityDeposit, txnDate: '2026-09-01', paymentMethod: 'OPENING', notes: 'Opening balance (held at go-live)' });
  }
  const ended = DEPOSIT_AGREEMENTS.filter((a) => a.agreementStatus === 'ENDED');
  const [e1, e2] = ended;
  if (e1) {
    out.push({ id: `dt${n++}`, agreementRef: e1.agreementRef, tenantId: e1.tenantId, propertyId: e1.propertyId, buildingId: e1.buildingId, txnType: 'APPLY_DAMAGES', amount: 1500, txnDate: '2026-11-05', notes: 'Move-out checklist: wall damage, broken blind' });
    out.push({ id: `dt${n++}`, agreementRef: e1.agreementRef, tenantId: e1.tenantId, propertyId: e1.propertyId, buildingId: e1.buildingId, txnType: 'REFUND', amount: e1.securityDeposit - 1500, txnDate: '2026-11-08', paymentMethod: 'BANK_TRANSFER' });
  }
  if (e2) out.push({ id: `dt${n++}`, agreementRef: e2.agreementRef, tenantId: e2.tenantId, propertyId: e2.propertyId, buildingId: e2.buildingId, txnType: 'FORFEIT', amount: e2.securityDeposit, txnDate: '2026-10-31', notes: 'Early termination without notice' });
  return out;
})();

for (const t of DEPOSIT_TXNS.filter((x) => x.txnDate > '2026-09-01')) {
  const a = DEPOSIT_AGREEMENTS.find((x) => x.agreementRef === t.agreementRef)!;
  const liab = a.heldBy === 'LANDLORD' ? 'LANDLORD_PAYABLE' : 'SECURITY_DEPOSIT_LIABILITY';
  const party = { b: t.buildingId, p: t.propertyId, pt: 'TENANT' as PartyType, pid: t.tenantId };
  const other = t.txnType === 'APPLY_DAMAGES' ? 'DAMAGE_RECOVERY_INCOME' : t.txnType === 'FORFEIT' ? 'DEPOSIT_FORFEITURE_INCOME' : 'BANK_ACCOUNT';
  sys({
    voucherType: 'DEPOSIT', transactionDate: t.txnDate, narration: `Deposit ${t.txnType.toLowerCase().replace('_', ' ')} · ${a.agreementRef}`,
    eventCode: `DEPOSIT_${t.txnType === 'APPLY_DAMAGES' ? 'APPLIED_DAMAGES' : t.txnType === 'REFUND' ? 'REFUNDED' : 'FORFEITED'}`, sourceType: 'DEPOSIT', sourceId: t.id, buildingId: t.buildingId,
    lines: [L(liab, t.amount, 0, party), L(other, 0, t.amount, { b: t.buildingId })],
  });
}

/* ---------------- landlord payouts (C4) ---------------- */

export const LANDLORD_PAYOUTS: LandlordPayout[] = (() => {
  const agencyUnits = occupied.filter((u) => isAgency(u.id));
  const monthly = agencyUnits.reduce((a, u) => a + u.monthlyRent, 0);
  return ['2026-09', '2026-10', '2026-11'].map((m, i) => ({
    id: `lp${i + 1}`,
    payoutNumber: `LPO-${String(i + 1).padStart(4, '0')}`,
    landlordId: 'll4',
    payoutDate: addDays(monthEnd(m), 3),
    amount: i === 2 ? round2(monthly * 0.6) : monthly,
    method: 'BANK_TRANSFER' as const,
    reference: `ENBD-OUT-${4410 + i}`,
    notes: i === 2 ? 'Partial — 2 tenants still unpaid for Nov' : undefined,
  }));
})();
for (const p of LANDLORD_PAYOUTS) {
  sys({
    voucherType: 'PAYMENT', transactionDate: p.payoutDate, narration: `Landlord payout ${p.payoutNumber}`, eventCode: 'LANDLORD_PAYOUT', sourceType: 'LANDLORD_PAYOUT', sourceId: p.id, buildingId: null,
    lines: [L('LANDLORD_PAYABLE', p.amount, 0, { pt: 'LANDLORD', pid: p.landlordId }), L('BANK_ACCOUNT', 0, p.amount)],
  });
}

/* ---------------- manual journals (G3) ---------------- */

drafts.push(
  { entryType: 'MANUAL', journalStatus: 'POSTED', voucherType: 'JOURNAL', transactionDate: '2026-10-15', narration: 'Capital injection by owner', referenceNo: 'BOARD-RES-07', buildingId: null, lines: [L('BANK_ACCOUNT', 250000, 0), L('OWNER_CAPITAL', 0, 250000)] },
  { entryType: 'MANUAL', journalStatus: 'REVERSED', voucherType: 'JOURNAL', transactionDate: '2026-10-31', narration: 'Accrual: Oct bank charges (posted to wrong account)', buildingId: null, lines: [L('EXP_UTILITIES', 850, 0, { b: 'b1' }), L('BANK_ACCOUNT', 0, 850)] },
  { entryType: 'MANUAL', journalStatus: 'POSTED', voucherType: 'JOURNAL', transactionDate: '2026-11-03', narration: 'Reversal of: Accrual: Oct bank charges (posted to wrong account)', buildingId: null, lines: [L('BANK_ACCOUNT', 850, 0), L('EXP_UTILITIES', 0, 850, { b: 'b1' })] },
  { entryType: 'MANUAL', journalStatus: 'DRAFT', voucherType: 'JOURNAL', transactionDate: '2026-11-30', narration: 'Bank charges - November', referenceNo: 'ENBD-STMT-NOV', buildingId: null, lines: [L('PAYMENT_GATEWAY_FEES', 420, 0), L('BANK_ACCOUNT', 0, 420)] },
  { entryType: 'MANUAL', journalStatus: 'DRAFT', voucherType: 'JOURNAL', transactionDate: '2026-12-01', narration: 'Reclass Palm Residence lift repair to prepaid (draft)', buildingId: 'b2', lines: [L('PREPAID_EXPENSES', 5000, 0), L('EXP_MAINTENANCE', 0, 5000, { b: 'b2' })] }
);

const PREFIX: Record<string, string> = { JOURNAL: 'JV', SALES_INVOICE: 'SI', RECEIPT: 'RV', PAYMENT: 'PV', CONTRA: 'CV', DEPOSIT: 'DP', PURCHASE: 'PI', OPENING: 'OB', YEAR_END: 'YE', CREDIT_NOTE: 'CN' };

/** All mock entries were posted while their period was open, so postingDate = transactionDate. */
const postingDateFor = (d: string) => d;

export const JOURNALS: JournalEntry[] = (() => {
  const sorted = [...drafts].sort((a, b) => a.transactionDate.localeCompare(b.transactionDate));
  const counters: Record<string, number> = {};
  const out = sorted.map<JournalEntry>((d, i) => {
    const lines = d.lines.filter((l) => l.debit || l.credit).map((l, k) => ({ ...l, lineNo: k + 1 }));
    const totalDebit = round2(lines.reduce((a, l) => a + l.debit, 0));
    const totalCredit = round2(lines.reduce((a, l) => a + l.credit, 0));
    const isDraft = d.journalStatus === 'DRAFT';
    counters[d.voucherType] = (counters[d.voucherType] ?? 0) + (isDraft ? 0 : 1);
    return {
      ...d,
      id: `je${i + 1}`,
      voucherNo: isDraft ? `DRAFT-${i + 1}` : `${PREFIX[d.voucherType]}/2026/${String(counters[d.voucherType]).padStart(5, '0')}`,
      postingDate: postingDateFor(d.transactionDate),
      totalDebit,
      totalCredit,
      lines,
    };
  });
  const rev = out.find((j) => j.journalStatus === 'REVERSED');
  const revBy = out.find((j) => j.narration.startsWith('Reversal of:'));
  if (rev && revBy) {
    rev.reversedById = revBy.id;
    revBy.reversalOfId = rev.id;
  }
  return out.reverse();
})();

/* ---------------- posting events (outbox) ---------------- */

export const ACCOUNTING_EVENTS: AccountingEvent[] = [
  ...JOURNALS.filter((j) => j.entryType === 'SYSTEM').slice(0, 40).map<AccountingEvent>((j, i) => ({
    id: `ev${i + 1}`,
    eventCode: j.eventCode ?? 'UNKNOWN',
    sourceType: j.sourceType ?? '—',
    sourceRef: j.referenceNo ?? j.narration.split(' ').pop() ?? '',
    revision: 1,
    eventDate: j.transactionDate,
    postStatus: 'POSTED',
    attempts: 1,
    lastError: null,
    journalVoucherNo: j.voucherNo,
  })),
  ...([
  { id: 'ev-f1', eventCode: 'PAYMENT_RECEIVED', sourceType: 'PAYMENT', sourceRef: 'RCPT-5061', revision: 1, eventDate: '2026-12-01', postStatus: 'FAILED', attempts: 4, lastError: 'Payment has no allocation and no payer — cannot pick a party for CUSTOMER_ADVANCE', journalVoucherNo: null },
  { id: 'ev-f2', eventCode: 'AMENITY_BOOKING_PAID', sourceType: 'AMENITY_BOOKING', sourceRef: 'AB-22918', revision: 1, eventDate: '2026-12-01', postStatus: 'FAILED', attempts: 2, lastError: 'Lock wait timeout exceeded while resolving posting account AMENITY_INCOME', journalVoucherNo: null },
  { id: 'ev-p1', eventCode: 'RENT_INVOICE_REVISED', sourceType: 'RENT_INVOICE', sourceRef: 'INV-2026-1204', revision: 2, eventDate: '2026-12-02', postStatus: 'PENDING', attempts: 0, lastError: null, journalVoucherNo: null },
  { id: 'ev-s1', eventCode: 'RENT_INVOICE_ISSUED', sourceType: 'RENT_INVOICE', sourceRef: 'INV-2026-0812', revision: 1, eventDate: '2026-08-01', postStatus: 'SKIPPED', attempts: 0, lastError: 'Dated before go-live (covered by opening balances)', journalVoucherNo: null },
  ] satisfies AccountingEvent[]),
].sort((a, b) => b.eventDate.localeCompare(a.eventDate));

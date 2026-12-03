/**
 * MOCK DATA — Collection module (building charges, overrides, separate invoices,
 * collection payments, reminder log). Shapes follow buildingCharges /
 * propertyChargeOverrides / collectionInvoices / payments(type=COLLECTION).
 */
import type {
  BuildingCharge,
  ChargeOverride,
  CollectionCategory,
  CollectionInvoice,
  CollectionInvoiceItem,
  CollectionInvoiceStatus,
  CollectionPayment,
  ReminderLog,
} from '@/lib/finance/types';
import { BUILDINGS, UNITS, addDays, monthEnd, monthStart, personById, round2, unitsOf } from './common';
import { EXPENSE_BILLS, allocateLine } from './expense';

/** Income-side categories (what we collect for). Rent is billed by the Rent module. */
export const COLLECTION_CATEGORIES: CollectionCategory[] = [
  { id: 'ccat-rent', code: 'RENT', name: 'Rent', description: 'Rent from agreements. Billed by the Rent module, shown here for reporting.', group: 'RENT', defaultPayerType: 'TENANT', incomeAccountCode: 'RENT_INCOME', linkedExpenseCategoryId: null, billedElsewhere: true, isSystem: true, status: 'ACTIVE' },
  { id: 'ccat-sec', code: 'SECURITY', name: 'Security charge', description: 'Guards and CCTV, usually included in rent', group: 'SERVICE_CHARGE', defaultPayerType: 'TENANT', incomeAccountCode: 'SERVICE_CHARGE_INCOME', linkedExpenseCategoryId: 'cat-sec', isSystem: true, status: 'ACTIVE' },
  { id: 'ccat-mnt', code: 'MAINTENANCE', name: 'Maintenance charge', description: 'Building maintenance, charged per sq ft', group: 'SERVICE_CHARGE', defaultPayerType: 'LANDLORD', incomeAccountCode: 'SERVICE_CHARGE_INCOME', linkedExpenseCategoryId: 'cat-mnt', isSystem: true, status: 'ACTIVE' },
  { id: 'ccat-utl', code: 'UTILITIES', name: 'Utilities', description: 'Power, water and chiller recovered from units', group: 'UTILITY', defaultPayerType: 'TENANT', incomeAccountCode: 'UTILITY_RECOVERY_INCOME', linkedExpenseCategoryId: 'cat-utl', isSystem: true, status: 'ACTIVE' },
  { id: 'ccat-int', code: 'INTERNET', name: 'Internet', description: 'Paid by tenants straight to the provider', group: 'UTILITY', defaultPayerType: 'TENANT', incomeAccountCode: 'OTHER_OPERATING_INCOME', linkedExpenseCategoryId: 'cat-int', isSystem: true, status: 'ACTIVE' },
  { id: 'ccat-tax', code: 'MUNICIPALITY_TAX', name: 'Municipality tax', description: 'Passed on to landlords', group: 'TAX', defaultPayerType: 'LANDLORD', incomeAccountCode: 'OTHER_OPERATING_INCOME', linkedExpenseCategoryId: 'cat-tax', isSystem: true, status: 'ACTIVE' },
  { id: 'ccat-park', code: 'PARKING', name: 'Parking', description: 'Covered or extra parking bays', group: 'PARKING', defaultPayerType: 'TENANT', incomeAccountCode: 'PARKING_INCOME', linkedExpenseCategoryId: null, isSystem: false, status: 'ACTIVE' },
  { id: 'ccat-amen', code: 'AMENITY', name: 'Amenities', description: 'Gym, pool, community hall', group: 'AMENITY', defaultPayerType: 'TENANT', incomeAccountCode: 'AMENITY_INCOME', linkedExpenseCategoryId: null, isSystem: false, status: 'ACTIVE' },
  { id: 'ccat-clean', code: 'CLEANING_RECOVERY', name: 'Cleaning recovery', description: 'Cleaning cost passed on with a markup', group: 'COST_RECOVERY', defaultPayerType: 'TENANT', incomeAccountCode: 'COST_RECOVERY_INCOME', linkedExpenseCategoryId: 'cat-cln', isSystem: false, status: 'ACTIVE' },
  { id: 'ccat-late', code: 'LATE_FEE', name: 'Late fee', description: 'Added automatically to overdue invoices', group: 'FEE', defaultPayerType: 'TENANT', incomeAccountCode: 'LATE_FEE_INCOME', linkedExpenseCategoryId: null, isSystem: true, status: 'ACTIVE' },
  { id: 'ccat-admin', code: 'ADMIN_FEE', name: 'Admin fee', description: 'Contract renewal, NOC, access card replacement', group: 'FEE', defaultPayerType: 'TENANT', incomeAccountCode: 'OTHER_OPERATING_INCOME', linkedExpenseCategoryId: null, isSystem: false, status: 'ACTIVE' },
  { id: 'ccat-other', code: 'OTHER', name: 'Other', description: 'Anything else', group: 'OTHER', defaultPayerType: 'TENANT', incomeAccountCode: 'OTHER_OPERATING_INCOME', linkedExpenseCategoryId: null, isSystem: true, status: 'INACTIVE' },
];

const charge = (c: Partial<BuildingCharge> & Pick<BuildingCharge, 'id' | 'buildingId' | 'collectionCategoryId' | 'expenseCategoryId' | 'name' | 'billingMode' | 'payerType'>): BuildingCharge => ({
  chargeType: 'SERVICE_CHARGE',
  calcType: 'FIXED_PER_UNIT',
  rate: 0,
  percent: null,
  markupPercent: null,
  vacantPayerType: 'LANDLORD',
  billingCycle: 'MONTHLY',
  isTaxable: true,
  taxPercent: 5,
  thirdPartyVendorId: null,
  effectiveFrom: '2026-01-01',
  effectiveTo: null,
  status: 'ACTIVE',
  ...c,
});

export const BUILDING_CHARGES: BuildingCharge[] = BUILDINGS.flatMap((b, i) => {
  const rows: BuildingCharge[] = [
    charge({ id: `${b.id}-sec`, collectionCategoryId: 'ccat-sec', buildingId: b.id, expenseCategoryId: 'cat-sec', name: 'Security', billingMode: 'INCLUDED_IN_RENT', payerType: 'TENANT', rate: [250, 200, 225][i] }),
    charge({ id: `${b.id}-int`, collectionCategoryId: 'ccat-int', buildingId: b.id, expenseCategoryId: 'cat-int', name: 'Internet', billingMode: 'THIRD_PARTY', payerType: 'TENANT', chargeType: 'UTILITY', rate: 0, isTaxable: false, taxPercent: 0, thirdPartyVendorId: 'v4' }),
    charge({ id: `${b.id}-mnt`, collectionCategoryId: 'ccat-mnt', buildingId: b.id, expenseCategoryId: 'cat-mnt', name: 'Maintenance', billingMode: 'SEPARATE_INVOICE', payerType: 'LANDLORD', calcType: 'PER_AREA', rate: [1.5, 1.25, 1.75][i] }),
    charge({ id: `${b.id}-tax`, collectionCategoryId: 'ccat-tax', buildingId: b.id, expenseCategoryId: 'cat-tax', name: 'Municipality Tax', billingMode: 'SEPARATE_INVOICE', payerType: 'LANDLORD', chargeType: 'TAX', rate: 300, isTaxable: false, taxPercent: 0 }),
  ];
  if (b.id === 'b1') rows.push(charge({ id: 'b1-park', collectionCategoryId: 'ccat-park', buildingId: 'b1', expenseCategoryId: '', name: 'Covered Parking', chargeType: 'PARKING', billingMode: 'SEPARATE_INVOICE', payerType: 'TENANT', rate: 150, vacantPayerType: 'NONE' }));
  if (b.id === 'b3')
    rows.push(charge({ id: 'b3-clean', collectionCategoryId: 'ccat-clean', buildingId: 'b3', expenseCategoryId: 'cat-cln', name: 'Cleaning (cost recovery)', billingMode: 'SEPARATE_INVOICE', payerType: 'TENANT', calcType: 'COST_RECOVERY', markupPercent: 10, rate: 0, effectiveFrom: '2026-11-01' }));
  if (b.id === 'b2') rows.push(charge({ id: 'b2-gym', collectionCategoryId: 'ccat-amen', buildingId: 'b2', expenseCategoryId: '', name: 'Gym access', chargeType: 'AMENITY', billingMode: 'INCLUDED_IN_RENT', payerType: 'TENANT', rate: 100, status: 'INACTIVE', effectiveTo: '2026-06-30' }));
  return rows;
});

export const CHARGE_OVERRIDES: ChargeOverride[] = [
  { id: 'ov1', buildingChargeId: 'b1-sec', propertyId: 'b1-u1', isExempt: true, rate: null, fixedAmount: null, payerType: null, note: 'Owner-occupied penthouse, security included in HOA' },
  { id: 'ov2', buildingChargeId: 'b2-mnt', propertyId: 'b2-u3', isExempt: false, rate: 2, fixedAmount: null, payerType: null, note: 'Retail unit — higher rate' },
  { id: 'ov3', buildingChargeId: 'b3-tax', propertyId: 'b3-u5', isExempt: false, rate: null, fixedAmount: 450, payerType: null },
];

/** Resolve the per-unit amount for a charge (building rate, then override). */
export function chargeAmountForUnit(c: BuildingCharge, unitId: string): number | null {
  const u = UNITS.find((x) => x.id === unitId);
  if (!u) return null;
  const ov = CHARGE_OVERRIDES.find((o) => o.buildingChargeId === c.id && o.propertyId === unitId);
  if (ov?.isExempt) return null;
  if (ov?.fixedAmount != null) return ov.fixedAmount;
  const rate = ov?.rate ?? c.rate;
  switch (c.calcType) {
    case 'PER_AREA':
      return round2(rate * u.area);
    case 'PERCENT_OF_RENT':
      return round2((u.monthlyRent * Number(c.percent ?? 0)) / 100);
    case 'FIXED_PER_UNIT':
      return rate;
    default:
      return null;
  }
}

const PLAN: Record<string, CollectionInvoiceStatus[]> = {
  '2026-10': ['PAID', 'PAID', 'PAID', 'OVERDUE', 'PAID'],
  '2026-11': ['PAID', 'PARTIALLY_PAID', 'OVERDUE', 'DUE', 'PAID', 'OVERDUE'],
  '2026-12': ['DUE', 'UPCOMING', 'UPCOMING', 'DUE'],
};

export const COLLECTION_INVOICES: CollectionInvoice[] = (() => {
  const out: CollectionInvoice[] = [];
  let seq = 1;
  for (const m of Object.keys(PLAN)) {
    let k = 0;
    for (const b of BUILDINGS) {
      const groups = new Map<string, { payerType: 'TENANT' | 'LANDLORD'; items: CollectionInvoiceItem[] }>();
      for (const c of BUILDING_CHARGES.filter((x) => x.buildingId === b.id && x.billingMode === 'SEPARATE_INVOICE' && x.status === 'ACTIVE' && x.calcType !== 'COST_RECOVERY')) {
        for (const u of unitsOf(b.id)) {
          let payer = c.payerType === 'LANDLORD' ? u.ownerId : u.tenantId;
          let payerType = c.payerType;
          if (!payer) {
            if (c.vacantPayerType !== 'LANDLORD') continue;
            payer = u.ownerId;
            payerType = 'LANDLORD';
          }
          const amt = chargeAmountForUnit(c, u.id);
          if (amt == null) continue;
          const g = groups.get(payer) ?? { payerType, items: [] };
          const tax = c.isTaxable ? round2((amt * c.taxPercent) / 100) : 0;
          g.items.push({
            id: `${m}-${c.id}-${u.id}`,
            buildingChargeId: c.id,
            collectionCategoryId: c.collectionCategoryId,
            expenseCategoryId: c.expenseCategoryId || null,
            propertyId: u.id,
            name: c.name,
            calcType: c.calcType,
            quantity: c.calcType === 'PER_AREA' ? u.area : 1,
            unitAmount: c.calcType === 'PER_AREA' ? (amt / u.area) : amt,
            amount: amt,
            taxPercent: c.isTaxable ? c.taxPercent : 0,
            taxAmount: tax,
          });
          groups.set(payer, g);
        }
      }
      for (const [payerUserId, g] of groups) {
        const plan = PLAN[m];
        const status = plan[k++ % plan.length];
        out.push(build(m, seq++, b.id, payerUserId, g.payerType, 'RECURRING', g.items, status));
      }
    }
  }
  // cost recovery: Marina Heights cleaning, Nov, tenants pay their unit share + 10%
  const bill = EXPENSE_BILLS.find((x) => x.id === 'bill-c2-2026-11');
  const line = bill?.lines.find((l) => l.buildingId === 'b3');
  if (line) {
    const allocs = allocateLine({ ...line, totalAmount: line.amount });
    const byPayer = new Map<string, CollectionInvoiceItem[]>();
    for (const a of allocs) {
      const u = UNITS.find((x) => x.id === a.propertyId)!;
      const payer = u.tenantId ?? u.ownerId;
      const amt = round2(a.amount * 1.1);
      const list = byPayer.get(payer) ?? [];
      list.push({ id: `cr-${a.propertyId}`, buildingChargeId: 'b3-clean', collectionCategoryId: 'ccat-clean', expenseCategoryId: 'cat-cln', propertyId: a.propertyId, name: 'Cleaning recovery (Nov) +10%', calcType: 'COST_RECOVERY', quantity: 1, unitAmount: amt, amount: amt, taxPercent: 5, taxAmount: round2(amt * 0.05) });
      byPayer.set(payer, list);
    }
    let i = 0;
    for (const [payer, items] of byPayer) {
      const p = personById(payer);
      out.push(build('2026-11', seq++, 'b3', payer, p?.type === 'LANDLORD' ? 'LANDLORD' : 'TENANT', 'COST_RECOVERY', items, i++ % 3 === 0 ? 'PAID' : 'DUE', '2026-12-01'));
    }
  }
  return out.sort((a, b) => b.issueDate.localeCompare(a.issueDate) || b.invoiceNumber.localeCompare(a.invoiceNumber));
})();

function build(
  m: string,
  seq: number,
  buildingId: string,
  payerUserId: string,
  payerType: 'TENANT' | 'LANDLORD',
  invoiceType: CollectionInvoice['invoiceType'],
  items: CollectionInvoiceItem[],
  status: CollectionInvoiceStatus,
  issueDate = monthStart(m)
): CollectionInvoice {
  const subtotal = round2(items.reduce((a, i) => a + i.amount, 0));
  const taxAmount = round2(items.reduce((a, i) => a + i.taxAmount, 0));
  const lateFeeAmount = status === 'OVERDUE' && m === '2026-10' ? 100 : 0;
  const totalAmount = round2(subtotal + taxAmount + lateFeeAmount);
  const paidAmount = status === 'PAID' ? totalAmount : status === 'PARTIALLY_PAID' ? round2(totalAmount / 2) : 0;
  return {
    id: `ci-${seq}`,
    invoiceNumber: `COL-${m.replace('-', '')}-${String(seq).padStart(4, '0')}`,
    buildingId,
    payerType,
    payerUserId,
    invoiceType,
    periodStart: monthStart(m),
    periodEnd: monthEnd(m),
    issueDate,
    dueDate: addDays(issueDate, 14),
    subtotal,
    taxAmount,
    discountAmount: 0,
    lateFeeAmount,
    totalAmount,
    paidAmount,
    balanceAmount: round2(totalAmount - paidAmount),
    invoiceStatus: status,
    lastReminderAt: status === 'OVERDUE' ? `${addDays(issueDate, 17)}T09:00:00Z` : null,
    items,
  };
}

const invoiceCategoryIds = (inv: CollectionInvoice) => {
  const ids = [...new Set(inv.items.map((i) => i.collectionCategoryId).filter((x): x is string => !!x))];
  if (inv.lateFeeAmount) ids.push('ccat-late');
  return ids;
};

export const COLLECTION_PAYMENTS: CollectionPayment[] = (() => {
  const out: CollectionPayment[] = [];
  let n = 1;
  const methods = ['BANK_TRANSFER', 'STRIPE', 'CHEQUE', 'CASH'] as const;
  for (const inv of [...COLLECTION_INVOICES].reverse()) {
    if (inv.paidAmount > 0) {
      const method = methods[n % methods.length];
      out.push({
        id: `cp${n}`,
        receiptNumber: `RCPT-${String(5000 + n)}`,
        payerUserId: inv.payerUserId,
        payerType: inv.payerType,
        buildingId: inv.buildingId,
        paymentDate: addDays(inv.issueDate, 6 + (n % 7)),
        amount: inv.paidAmount,
        method,
        paymentStatus: 'COMPLETED',
        recordedByType: method === 'STRIPE' ? 'PAYER' : n % 2 ? 'DOMAIN' : 'BUILDING_MANAGER',
        proofName: method === 'BANK_TRANSFER' ? `transfer-${n}.pdf` : null,
        reference: method === 'STRIPE' ? `pi_3Q${(n * 7919).toString(36)}` : `REF${7700 + n}`,
        allocations: [{ collectionInvoiceId: inv.id, amount: inv.paidAmount }],
        source: 'COLLECTION',
        categoryIds: invoiceCategoryIds(inv),
      });
      n++;
    }
  }
  // proofs waiting for verification
  const waiting = COLLECTION_INVOICES.filter((i) => i.invoiceStatus === 'OVERDUE' || i.invoiceStatus === 'DUE').slice(0, 3);
  for (const inv of waiting) {
    out.push({
      id: `cp${n}`,
      receiptNumber: `RCPT-${String(5000 + n)}`,
      payerUserId: inv.payerUserId,
      payerType: inv.payerType,
      buildingId: inv.buildingId,
      paymentDate: '2026-12-01',
      amount: inv.balanceAmount,
      method: 'BANK_TRANSFER',
      paymentStatus: 'PENDING_VERIFICATION',
      recordedByType: 'PAYER',
      proofName: `proof-${inv.invoiceNumber}.jpg`,
      reference: `UPLOAD-${n}`,
      allocations: [{ collectionInvoiceId: inv.id, amount: inv.balanceAmount }],
      source: 'COLLECTION',
      categoryIds: invoiceCategoryIds(inv),
    });
    n++;
  }
  out.push({
    id: `cp${n}`, receiptNumber: `RCPT-${5000 + n}`, payerUserId: 'll4', payerType: 'LANDLORD', buildingId: 'b2', paymentDate: '2026-11-20', amount: 1200,
    method: 'BANK_TRANSFER', paymentStatus: 'REJECTED', recordedByType: 'PAYER', proofName: 'blurry-receipt.jpg', reference: 'UPLOAD-X', allocations: [],
    source: 'COLLECTION', categoryIds: ['ccat-mnt'], description: 'Proof unreadable',
  });
  return out.sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
})();

/**
 * Payments taken without a collection invoice: utility top-ups, amenity bookings, admin fees,
 * parking passes and late fees paid at the counter. Posted straight to the category's income account.
 */
export const DIRECT_PAYMENTS: CollectionPayment[] = (() => {
  const rows: [string, string, string, number, CollectionPayment['method'], string, string][] = [
    // [date, unitId, categoryId, amount, method, description, status]
    ['2026-09-14', 'b1-u2', 'ccat-utl', 420, 'STRIPE', 'Chiller top-up (Sep)', 'COMPLETED'],
    ['2026-09-22', 'b2-u1', 'ccat-amen', 250, 'CASH', 'Community hall booking', 'COMPLETED'],
    ['2026-10-03', 'b3-u2', 'ccat-admin', 525, 'BANK_TRANSFER', 'Contract renewal fee', 'COMPLETED'],
    ['2026-10-11', 'b1-u5', 'ccat-utl', 610.5, 'STRIPE', 'DEWA recovery (Oct)', 'COMPLETED'],
    ['2026-10-18', 'b1-u3', 'ccat-park', 300, 'CASH', 'Visitor parking pass (2 months)', 'COMPLETED'],
    ['2026-10-26', 'b2-u2', 'ccat-late', 100, 'CHEQUE', 'Late fee on September invoice', 'COMPLETED'],
    ['2026-11-04', 'b3-u6', 'ccat-amen', 180, 'STRIPE', 'Pool party booking', 'COMPLETED'],
    ['2026-11-09', 'b2-u5', 'ccat-admin', 157.5, 'CASH', 'Access card replacement', 'COMPLETED'],
    ['2026-11-15', 'b3-u1', 'ccat-utl', 395.25, 'BANK_TRANSFER', 'Chiller top-up (Nov)', 'COMPLETED'],
    ['2026-11-21', 'b1-u7', 'ccat-admin', 1050, 'BANK_TRANSFER', 'NOC for sublease', 'COMPLETED'],
    ['2026-11-28', 'b1-u9', 'ccat-late', 150, 'STRIPE', 'Late fee on October invoice', 'COMPLETED'],
    ['2026-12-01', 'b2-u6', 'ccat-utl', 288, 'BANK_TRANSFER', 'DEWA recovery (Nov)', 'PENDING_VERIFICATION'],
    ['2026-12-02', 'b3-u8', 'ccat-amen', 220, 'BANK_TRANSFER', 'Gym annual pass', 'PENDING_VERIFICATION'],
  ];
  return rows.map(([date, unitId, categoryId, amount, method, description, status], i) => {
    const u = UNITS.find((x) => x.id === unitId)!;
    const payer = u.tenantId ?? u.ownerId;
    const payerType = u.tenantId ? 'TENANT' : 'LANDLORD';
    return {
      id: `dp${i + 1}`,
      receiptNumber: `RCPT-D${String(300 + i + 1)}`,
      payerUserId: payer,
      payerType,
      buildingId: u.buildingId,
      paymentDate: date,
      amount,
      method,
      paymentStatus: status as CollectionPayment['paymentStatus'],
      recordedByType: method === 'STRIPE' || status === 'PENDING_VERIFICATION' ? 'PAYER' : i % 2 ? 'DOMAIN' : 'BUILDING_MANAGER',
      proofName: status === 'PENDING_VERIFICATION' ? `proof-d${i + 1}.jpg` : method === 'BANK_TRANSFER' ? `transfer-d${i + 1}.pdf` : null,
      reference: method === 'STRIPE' ? `pi_3D${((i + 3) * 6113).toString(36)}` : `REF${8800 + i}`,
      allocations: [],
      source: 'DIRECT',
      categoryIds: [categoryId],
      propertyId: u.id,
      description,
    } satisfies CollectionPayment;
  });
})();

export const REMINDER_LOGS: ReminderLog[] = COLLECTION_INVOICES.flatMap((inv) => {
  const p = personById(inv.payerUserId);
  const logs: ReminderLog[] = [
    { id: `rl-${inv.id}-1`, collectionInvoiceId: inv.id, reminderType: 'INVOICE_ISSUED', channel: 'EMAIL', recipient: p?.email ?? '', deliveryStatus: 'SENT', sentAt: `${inv.issueDate}T06:00:00Z` },
  ];
  if (inv.invoiceStatus === 'OVERDUE')
    logs.push(
      { id: `rl-${inv.id}-2`, collectionInvoiceId: inv.id, reminderType: 'DUE_TODAY', channel: 'EMAIL', recipient: p?.email ?? '', deliveryStatus: 'SENT', sentAt: `${inv.dueDate}T06:00:00Z` },
      { id: `rl-${inv.id}-3`, collectionInvoiceId: inv.id, reminderType: 'OVERDUE', channel: 'EMAIL', recipient: p?.email ?? '', deliveryStatus: inv.payerUserId === 'll3' ? 'FAILED' : 'SENT', sentAt: `${addDays(inv.dueDate, 3)}T06:00:00Z` }
    );
  if (inv.invoiceStatus === 'PAID')
    logs.push({ id: `rl-${inv.id}-4`, collectionInvoiceId: inv.id, reminderType: 'PAYMENT_RECEIVED', channel: 'EMAIL', recipient: p?.email ?? '', deliveryStatus: 'SENT', sentAt: `${addDays(inv.issueDate, 8)}T11:20:00Z` });
  return logs;
});

/**
 * MOCK DATA — Expense module (categories, vendors, contracts, bills, supplier payments).
 * Shapes follow expenseCategories / expenseVendors / expenseContracts / expenseBills /
 * expensePayments in the backend design.
 */
import type {
  ContractBuilding,
  ExpenseBill,
  ExpenseBillLine,
  ExpenseCategory,
  ExpenseContract,
  ExpensePayment,
  ExpenseVendor,
  UnitAllocation,
} from '@/lib/finance/types';
import { BUILDINGS, DEMO_TODAY, MONTHS, addDays, monthEnd, monthStart, round2, unitsOf } from './common';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  { id: 'cat-sec', code: 'SECURITY', name: 'Security', description: 'Guards, CCTV monitoring', defaultPayerType: 'TENANT', isSystem: true, status: 'ACTIVE', accountCode: 'EXP_SECURITY' },
  { id: 'cat-int', code: 'INTERNET', name: 'Internet', description: 'Building internet / ISP', defaultPayerType: 'TENANT', isSystem: true, status: 'ACTIVE', accountCode: 'EXP_INTERNET' },
  { id: 'cat-mnt', code: 'MAINTENANCE', name: 'Maintenance', description: 'MEP, AC, lifts, general repairs', defaultPayerType: 'LANDLORD', isSystem: true, status: 'ACTIVE', accountCode: 'EXP_MAINTENANCE' },
  { id: 'cat-cln', code: 'CLEANING', name: 'Cleaning', description: 'Common area cleaning', defaultPayerType: 'DOMAIN', isSystem: true, status: 'ACTIVE', accountCode: 'EXP_CLEANING' },
  { id: 'cat-utl', code: 'UTILITIES', name: 'Utilities', description: 'Common area power and water', defaultPayerType: 'DOMAIN', isSystem: true, status: 'ACTIVE', accountCode: 'EXP_UTILITIES' },
  { id: 'cat-tax', code: 'TAX', name: 'Municipality Tax', description: 'Property / municipality tax', defaultPayerType: 'LANDLORD', isSystem: true, status: 'ACTIVE', accountCode: 'EXP_TAX' },
];

export const EXPENSE_VENDORS: ExpenseVendor[] = [
  {
    id: 'v1', name: 'Falcon Security Services', contactPerson: 'Imran Sheikh', email: 'billing@falconsec.example.com', phone: '+971 4 210 5500',
    address: 'Al Quoz Industrial 3, Dubai', taxRegistrationNumber: '100234567800003', paymentTermsDays: 30,
    bankDetails: { bankName: 'Emirates NBD', iban: 'AE07 0260 0010 1234 5678 901', accountName: 'Falcon Security Services LLC', swift: 'EBILAEAD' },
    categoryIds: ['cat-sec'], status: 'ACTIVE',
  },
  {
    id: 'v2', name: 'Sparkle Cleaning Co.', contactPerson: 'Maria Lopez', email: 'accounts@sparkle.example.com', phone: '+971 4 388 1200',
    address: 'Business Bay, Dubai', taxRegistrationNumber: '100998877600003', paymentTermsDays: 15,
    bankDetails: { bankName: 'ADCB', iban: 'AE33 0030 0004 5566 7788 001', accountName: 'Sparkle Cleaning Co', swift: 'ADCBAEAA' },
    categoryIds: ['cat-cln'], status: 'ACTIVE',
  },
  {
    id: 'v3', name: 'CoolAir Maintenance LLC', contactPerson: 'Suresh Kumar', email: 'invoices@coolair.example.com', phone: '+971 6 555 7788',
    address: 'Industrial Area 12, Sharjah', taxRegistrationNumber: '100445566700003', paymentTermsDays: 30,
    bankDetails: { bankName: 'Mashreq', iban: 'AE46 0330 0000 1910 0123 456', accountName: 'CoolAir Maintenance LLC' },
    categoryIds: ['cat-mnt'], status: 'ACTIVE',
  },
  {
    id: 'v4', name: 'Etisalat Business', contactPerson: 'Corporate desk', email: 'corporate@etisalat.example.com', phone: '800 101',
    paymentTermsDays: 21, categoryIds: ['cat-int'], status: 'ACTIVE', notes: 'Third-party ISP. Tenants pay directly; one building line on our account.',
  },
  {
    id: 'v5', name: 'Dubai Municipality', contactPerson: '—', email: 'fees@dm.example.gov.ae', phone: '800 900',
    paymentTermsDays: 30, categoryIds: ['cat-tax'], status: 'ACTIVE',
  },
  {
    id: 'v6', name: 'QuickFix Handyman', contactPerson: 'Ali Raza', email: 'ali@quickfix.example.com', phone: '+971 52 678 9900',
    paymentTermsDays: 7, categoryIds: ['cat-mnt'], status: 'INACTIVE',
  },
];

const split = (buildingId: string, allocationType: ContractBuilding['allocationType'], v: number | null, method: ContractBuilding['unitAllocationMethod'], isRecoverable = false): ContractBuilding => ({
  buildingId,
  allocationType,
  amount: allocationType === 'FIXED' ? v : null,
  percent: allocationType === 'PERCENT' ? v : null,
  unitAllocationMethod: method,
  isRecoverable,
});

export const EXPENSE_CONTRACTS: ExpenseContract[] = [
  {
    id: 'c1', contractNumber: 'CON-2026-0001', vendorId: 'v1', expenseCategoryId: 'cat-sec', title: 'Security guards - 3 buildings',
    startDate: '2026-01-01', endDate: '2027-12-31', billingCycle: 'MONTHLY', amountPerCycle: 45000, taxPercent: 5, isTaxInclusive: false,
    autoDraftBills: true, contractStatus: 'ACTIVE',
    buildings: [split('b1', 'FIXED', 20000, 'EQUAL'), split('b2', 'FIXED', 12000, 'EQUAL'), split('b3', 'FIXED', 13000, 'EQUAL')],
  },
  {
    id: 'c2', contractNumber: 'CON-2026-0002', vendorId: 'v2', expenseCategoryId: 'cat-cln', title: 'Common area cleaning',
    startDate: '2026-03-01', endDate: null, billingCycle: 'MONTHLY', amountPerCycle: 18000, taxPercent: 5, isTaxInclusive: false,
    autoDraftBills: true, contractStatus: 'ACTIVE',
    buildings: [split('b1', 'EQUAL', null, 'AREA'), split('b2', 'EQUAL', null, 'AREA'), split('b3', 'EQUAL', null, 'AREA', true)],
  },
  {
    id: 'c3', contractNumber: 'CON-2026-0003', vendorId: 'v3', expenseCategoryId: 'cat-mnt', title: 'AC & MEP annual maintenance',
    startDate: '2026-04-01', endDate: '2027-03-31', billingCycle: 'MONTHLY', amountPerCycle: 9000, taxPercent: 5, isTaxInclusive: false,
    autoDraftBills: true, contractStatus: 'ACTIVE',
    buildings: [split('b1', 'PERCENT', 50, 'OCCUPIED_EQUAL', true), split('b2', 'PERCENT', 20, 'OCCUPIED_EQUAL', true), split('b3', 'PERCENT', 30, 'OCCUPIED_EQUAL', true)],
  },
  {
    id: 'c4', contractNumber: 'CON-2026-0004', vendorId: 'v4', expenseCategoryId: 'cat-int', title: 'Lobby & office internet line',
    startDate: '2027-01-01', endDate: null, billingCycle: 'MONTHLY', amountPerCycle: 3500, taxPercent: 5, isTaxInclusive: true,
    autoDraftBills: false, contractStatus: 'DRAFT', buildings: [split('b1', 'FIXED', 3500, 'NONE')],
  },
  {
    id: 'c5', contractNumber: 'CON-2025-0011', vendorId: 'v6', expenseCategoryId: 'cat-mnt', title: 'Handyman retainer (old)',
    startDate: '2025-01-01', endDate: '2026-06-30', billingCycle: 'QUARTERLY', amountPerCycle: 6000, taxPercent: 5, isTaxInclusive: false,
    autoDraftBills: false, contractStatus: 'ENDED', buildings: [split('b2', 'FIXED', 6000, 'EQUAL')],
  },
];

/** Contract total split per building (what expenseContractBuildings resolves to). */
export function contractBuildingAmounts(c: Pick<ExpenseContract, 'amountPerCycle' | 'buildings'>): Record<string, number> {
  const out: Record<string, number> = {};
  const equal = c.buildings.filter((b) => b.allocationType === 'EQUAL');
  let fixed = 0;
  for (const b of c.buildings) {
    if (b.allocationType === 'FIXED') out[b.buildingId] = Number(b.amount ?? 0);
    if (b.allocationType === 'PERCENT') out[b.buildingId] = round2((c.amountPerCycle * Number(b.percent ?? 0)) / 100);
    if (b.allocationType !== 'EQUAL') fixed += out[b.buildingId];
  }
  const rest = Math.max(0, c.amountPerCycle - fixed);
  equal.forEach((b) => (out[b.buildingId] = round2(rest / equal.length)));
  return out;
}

/** Unit cost split for one bill line (written as expenseUnitAllocations on approval). */
export function allocateLine(line: Pick<ExpenseBillLine, 'id' | 'buildingId' | 'totalAmount' | 'unitAllocationMethod'>): UnitAllocation[] {
  if (line.unitAllocationMethod === 'NONE') return [];
  let units = unitsOf(line.buildingId);
  if (line.unitAllocationMethod === 'OCCUPIED_EQUAL') units = units.filter((u) => u.tenantId);
  if (!units.length) return [];
  const basis = units.map((u) => (line.unitAllocationMethod === 'AREA' ? u.area : 1));
  const total = basis.reduce((a, b) => a + b, 0);
  let left = line.totalAmount;
  return units.map((u, i) => {
    const amount = i === units.length - 1 ? round2(left) : round2((line.totalAmount * basis[i]) / total);
    left -= amount;
    return { lineId: line.id, buildingId: line.buildingId, propertyId: u.id, basisValue: basis[i], amount };
  });
}

function billFromContract(c: ExpenseContract, month: string, seq: number, status: ExpenseBill['billStatus'], paid: number): ExpenseBill {
  const amounts = contractBuildingAmounts(c);
  const lines: ExpenseBillLine[] = c.buildings.map((b, i) => {
    const amount = amounts[b.buildingId];
    const taxAmount = round2((amount * c.taxPercent) / 100);
    return {
      id: `${c.id}-${month}-l${i + 1}`,
      expenseCategoryId: c.expenseCategoryId,
      buildingId: b.buildingId,
      description: `${c.title} · ${BUILDINGS.find((x) => x.id === b.buildingId)?.name}`,
      amount,
      taxAmount,
      totalAmount: round2(amount + taxAmount),
      unitAllocationMethod: b.unitAllocationMethod,
      isRecoverable: b.isRecoverable,
    };
  });
  const subtotal = round2(lines.reduce((a, l) => a + l.amount, 0));
  const taxAmount = round2(lines.reduce((a, l) => a + l.taxAmount, 0));
  const totalAmount = round2(subtotal + taxAmount);
  const paidAmount = status === 'PAID' ? totalAmount : paid;
  const billDate = addDays(monthEnd(month), 1 + (seq % 3));
  return {
    id: `bill-${c.id}-${month}`,
    billNumber: `EXP-${month.replace('-', '')}-${String(seq).padStart(4, '0')}`,
    vendorInvoiceNumber: status === 'DRAFT' ? null : `${c.vendorId.toUpperCase()}-INV-${month.replace('-', '')}${seq}`,
    vendorId: c.vendorId,
    expenseContractId: c.id,
    billDate: status === 'DRAFT' ? monthStart(month) : billDate,
    dueDate: addDays(billDate, 30),
    periodStart: monthStart(month),
    periodEnd: monthEnd(month),
    subtotal,
    taxAmount,
    totalAmount,
    paidAmount,
    balanceAmount: round2(totalAmount - paidAmount),
    billStatus: status,
    attachmentName: status === 'DRAFT' ? null : `${c.vendorId}-invoice-${month}.pdf`,
    approvedAt: status === 'DRAFT' || status === 'CANCELLED' ? null : `${[addDays(billDate, 2), DEMO_TODAY].sort()[0]}T10:30:00Z`,
    lines,
  };
}

const STATUS_PLAN: Record<string, Record<string, [ExpenseBill['billStatus'], number]>> = {
  c1: { '2026-09': ['PAID', 0], '2026-10': ['PAID', 0], '2026-11': ['PARTIALLY_PAID', 25000], '2026-12': ['DRAFT', 0] },
  c2: { '2026-09': ['PAID', 0], '2026-10': ['PAID', 0], '2026-11': ['APPROVED', 0], '2026-12': ['DRAFT', 0] },
  c3: { '2026-09': ['PAID', 0], '2026-10': ['APPROVED', 0], '2026-11': ['APPROVED', 0], '2026-12': ['DRAFT', 0] },
};

export const EXPENSE_BILLS: ExpenseBill[] = (() => {
  const bills: ExpenseBill[] = [];
  let seq = 1;
  for (const m of MONTHS) {
    for (const c of EXPENSE_CONTRACTS.filter((x) => STATUS_PLAN[x.id])) {
      const [st, paid] = STATUS_PLAN[c.id][m];
      bills.push(billFromContract(c, m, seq++, st, paid));
    }
  }
  // one-off repair, no contract
  const repairLines: ExpenseBillLine[] = [
    { id: 'oneoff-1-l1', expenseCategoryId: 'cat-mnt', buildingId: 'b2', description: 'Lift motor replacement (Lift B)', amount: 14500, taxAmount: 725, totalAmount: 15225, unitAllocationMethod: 'AREA', isRecoverable: true },
    { id: 'oneoff-1-l2', expenseCategoryId: 'cat-mnt', buildingId: 'b2', description: 'Call-out & labour', amount: 1200, taxAmount: 60, totalAmount: 1260, unitAllocationMethod: 'AREA', isRecoverable: false },
  ];
  bills.push({
    id: 'bill-oneoff-1', billNumber: `EXP-202611-${String(seq++).padStart(4, '0')}`, vendorInvoiceNumber: 'QF-7781', vendorId: 'v3', expenseContractId: null,
    billDate: '2026-11-18', dueDate: '2026-11-25', periodStart: null, periodEnd: null, subtotal: 15700, taxAmount: 785, totalAmount: 16485,
    paidAmount: 0, balanceAmount: 16485, billStatus: 'APPROVED', attachmentName: 'lift-repair-invoice.pdf', approvedAt: '2026-11-19T08:15:00Z',
    notes: 'Emergency repair approved by domain admin.', lines: repairLines,
  });
  const utilLines: ExpenseBillLine[] = BUILDINGS.map((b, i) => ({
    id: `util-11-l${i + 1}`, expenseCategoryId: 'cat-utl', buildingId: b.id, description: 'Common area DEWA - Nov', amount: [4200, 2600, 3900][i],
    taxAmount: round2([4200, 2600, 3900][i] * 0.05), totalAmount: round2([4200, 2600, 3900][i] * 1.05), unitAllocationMethod: 'AREA', isRecoverable: false,
  }));
  bills.push({
    id: 'bill-util-11', billNumber: `EXP-202611-${String(seq++).padStart(4, '0')}`, vendorInvoiceNumber: 'DEWA-55120931', vendorId: 'v5', expenseContractId: null,
    billDate: '2026-11-28', dueDate: '2026-12-12', periodStart: '2026-11-01', periodEnd: '2026-11-30', subtotal: 10700, taxAmount: 535, totalAmount: 11235,
    paidAmount: 0, balanceAmount: 11235, billStatus: 'DRAFT', attachmentName: 'dewa-nov.pdf', approvedAt: null, lines: utilLines,
  });
  bills.push({
    id: 'bill-cancel-1', billNumber: `EXP-202610-${String(seq++).padStart(4, '0')}`, vendorInvoiceNumber: 'FSS-DUP-1020', vendorId: 'v1', expenseContractId: null,
    billDate: '2026-10-20', dueDate: '2026-11-19', periodStart: null, periodEnd: null, subtotal: 2000, taxAmount: 100, totalAmount: 2100,
    paidAmount: 0, balanceAmount: 2100, billStatus: 'CANCELLED', attachmentName: null, approvedAt: null, cancelReason: 'Duplicate of contract bill.',
    lines: [{ id: 'cx-l1', expenseCategoryId: 'cat-sec', buildingId: 'b1', description: 'Extra guard - event night', amount: 2000, taxAmount: 100, totalAmount: 2100, unitAllocationMethod: 'NONE', isRecoverable: false }],
  });
  return bills.sort((a, b) => b.billDate.localeCompare(a.billDate));
})();

export const EXPENSE_PAYMENTS: ExpensePayment[] = (() => {
  const out: ExpensePayment[] = [];
  let n = 1;
  for (const b of [...EXPENSE_BILLS].reverse()) {
    if (b.paidAmount <= 0) continue;
    out.push({
      id: `ep${n}`,
      paymentNumber: `EXPPAY-${String(n).padStart(5, '0')}`,
      vendorId: b.vendorId,
      paymentDate: [addDays(b.billDate, 20), DEMO_TODAY].sort()[0],
      amount: b.paidAmount,
      paymentMethod: n % 4 === 0 ? 'CHEQUE' : 'BANK_TRANSFER',
      transactionReference: `TRX${880000 + n * 17}`,
      chequeNumber: n % 4 === 0 ? `00${4410 + n}` : undefined,
      paidFromAccountCode: 'BANK_ACCOUNT',
      allocations: [{ expenseBillId: b.id, amount: b.paidAmount }],
    });
    n++;
  }
  return out.sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
})();

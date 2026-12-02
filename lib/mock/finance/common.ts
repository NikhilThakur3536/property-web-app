/**
 * MOCK DATA — buildings, units and people used by the Expense / Collection / Accounting
 * pages until the backend APIs exist. Delete this folder once lib/finance/api.ts
 * points at the real endpoints.
 */
import type { Building, Person, Unit } from '@/lib/finance/types';

export const CURRENCY = 'AED';

export const BUILDINGS: Building[] = [
  { id: 'b1', name: 'Al Maha Tower', code: 'AMT' },
  { id: 'b2', name: 'Palm Residence', code: 'PRS' },
  { id: 'b3', name: 'Marina Heights', code: 'MRH' },
];

export const LANDLORDS: Person[] = [
  { id: 'll1', name: 'Khalid Al Mansoori', email: 'khalid.m@example.com', phone: '+971 50 111 2233', type: 'LANDLORD' },
  { id: 'll2', name: 'Fatima Al Suwaidi', email: 'fatima.s@example.com', phone: '+971 50 222 3344', type: 'LANDLORD' },
  { id: 'll3', name: 'Rashid Investments LLC', email: 'accounts@rashid-inv.example.com', phone: '+971 4 333 4455', type: 'LANDLORD' },
  { id: 'll4', name: 'Priya Menon', email: 'priya.menon@example.com', phone: '+971 55 444 5566', type: 'LANDLORD' },
];

const TENANT_NAMES = [
  'Omar Haddad', 'Sara Ibrahim', 'John Mathews', 'Aisha Rahman', 'Daniel Costa', 'Mariam Yousef',
  'Arjun Nair', 'Lina Saleh', 'Peter Novak', 'Huda Kareem', 'Michael Chen', 'Noura Al Ali',
  'Ahmed Farouk', 'Emily Clarke', 'Hassan Qureshi', 'Reem Abdullah', 'Vikram Shah', 'Laila Nasser',
  'Tomás Silva', 'Zainab Hussain', 'Yusuf Demir', 'Grace Okafor',
];

export const TENANTS: Person[] = TENANT_NAMES.map((name, i) => ({
  id: `t${i + 1}`,
  name,
  email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
  phone: `+971 5${i % 6} ${String(100 + i * 7).padStart(3, '0')} ${String(1000 + i * 37).slice(0, 4)}`,
  type: 'TENANT' as const,
}));

/** units per building, floors and landlords cycle so totals look realistic */
const LAYOUT: Record<string, { count: number; owners: string[]; baseRent: number }> = {
  b1: { count: 12, owners: ['ll1', 'll1', 'll2', 'll3'], baseRent: 7500 },
  b2: { count: 8, owners: ['ll2', 'll4'], baseRent: 6200 },
  b3: { count: 10, owners: ['ll3', 'll3', 'll4', 'll1'], baseRent: 8800 },
};

const AREAS = [850, 1100, 1350, 950, 1600, 1250, 780, 1450];

export const UNITS: Unit[] = (() => {
  const out: Unit[] = [];
  let t = 0;
  for (const b of BUILDINGS) {
    const cfg = LAYOUT[b.id];
    for (let i = 0; i < cfg.count; i++) {
      const floor = Math.floor(i / 4) + 1;
      const door = (i % 4) + 1;
      const vacant = (i + b.id.length) % 5 === 3; // ~1 in 5 vacant
      const area = AREAS[(i + Number(b.id.slice(1))) % AREAS.length];
      out.push({
        id: `${b.id}-u${i + 1}`,
        buildingId: b.id,
        name: `${b.code}-${floor}0${door}`,
        area,
        ownerId: cfg.owners[i % cfg.owners.length],
        tenantId: vacant ? null : TENANTS[t++ % TENANTS.length].id,
        monthlyRent: Math.round((cfg.baseRent * area) / 1100 / 50) * 50,
      });
    }
  }
  return out;
})();

export const PEOPLE: Person[] = [...LANDLORDS, ...TENANTS];

export const buildingName = (id: string | null | undefined) => BUILDINGS.find((b) => b.id === id)?.name ?? '—';
export const unitById = (id: string | null | undefined) => UNITS.find((u) => u.id === id);
export const unitLabel = (id: string | null | undefined) => unitById(id)?.name ?? '—';
export const personById = (id: string | null | undefined) => PEOPLE.find((p) => p.id === id);
export const personName = (id: string | null | undefined) => personById(id)?.name ?? '—';
export const unitsOf = (buildingId: string) => UNITS.filter((u) => u.buildingId === buildingId);

/** month helpers for generating periods */
export const MONTHS = ['2026-09', '2026-10', '2026-11', '2026-12'] as const;
export const monthStart = (m: string) => `${m}-01`;
export const monthEnd = (m: string) => {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(Date.UTC(y, mo, 0)).getUTCDate();
  return `${m}-${String(d).padStart(2, '0')}`;
};
export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};
export const round2 = (n: number) => Math.round(n * 100) / 100;

/** "today" for the demo, so statuses (due / overdue) stay stable */
export const DEMO_TODAY = '2026-12-02';

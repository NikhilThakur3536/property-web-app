/**
 * Live name lookups for the finance screens: buildings, units, tenants, landlords, suppliers,
 * expense categories and accounts. Loaded once from the existing list APIs (see loadLookups)
 * and topped up from the objects the finance APIs embed in their responses.
 *
 * Screens that still run on sample data use `sampleLookups` (lib/mock) instead.
 */
import type { Building, PartyType, Person, Unit } from './types';
import { fullName, listAll, loc, type LocalizedName } from './http';

type AccountRef = { id: string; code: string; name: string; type: string; isPostingAllowed: boolean; isCashOrBank: boolean; isActive: boolean };

const state = {
  buildings: [] as Building[],
  units: [] as Unit[],
  tenants: [] as Person[],
  landlords: [] as Person[],
  people: new Map<string, Person>(),
  vendors: new Map<string, string>(),
  categories: new Map<string, string>(),
  accountsByCode: new Map<string, AccountRef>(),
  accountsById: new Map<string, AccountRef>(),
  loaded: false,
};

let loading: Promise<void> | null = null;

const toPerson = (u: any, type: PartyType): Person => ({
  id: u.id,
  name: fullName(u) || u.email || '—',
  email: u.email ?? '',
  phone: u.phoneNumber ?? u.phone ?? '',
  type,
});

/** Loads buildings, units, tenants and landlords once per session (call reloadLookups after master data changes). */
export function loadLookups(): Promise<void> {
  if (!loading) {
    loading = (async () => {
      const [buildings, properties, tenants, landlords] = await Promise.all([
        listAll<any>('/building/list', {}, 100).catch(() => []),
        listAll<any>('/property/list', {}, 100).catch(() => []),
        listAll<any>('/tenant/list', {}, 100).catch(() => []),
        listAll<any>('/landlord/list', {}, 100).catch(() => []),
      ]);
      state.buildings = buildings.map((b) => ({ id: b.id, name: loc(b.name) || b.code || '—', code: b.code ?? '' }));
      state.units = properties.map((p) => ({
        id: p.id,
        buildingId: p.buildingId,
        name: p.unit || loc(p.name) || '—',
        area: Number(p.area) || 0,
        ownerId: p.ownerId ?? '',
        tenantId: p.tenantId ?? null,
        monthlyRent: Number(p.rentAmount ?? p.monthlyRent ?? 0) || 0,
      }));
      state.tenants = tenants.map((t) => toPerson(t, 'TENANT'));
      state.landlords = landlords.map((l) => toPerson(l, 'LANDLORD'));
      for (const p of [...state.tenants, ...state.landlords]) state.people.set(p.id, p);
      state.loaded = true;
    })().catch((e) => {
      loading = null;
      throw e;
    });
  }
  return loading;
}

export function reloadLookups() {
  loading = null;
  return loadLookups();
}

/* ---------- registration from embedded objects ---------- */

export function rememberPerson(u: any, type: PartyType = 'TENANT') {
  if (u?.id && !state.people.has(u.id)) state.people.set(u.id, toPerson(u, type));
}
export function rememberBuilding(b: any) {
  if (b?.id && !state.buildings.some((x) => x.id === b.id)) state.buildings.push({ id: b.id, name: loc(b.name) || '—', code: b.code ?? '' });
}
export function rememberUnit(p: any, buildingId?: string) {
  if (p?.id && !state.units.some((x) => x.id === p.id))
    state.units.push({ id: p.id, buildingId: p.buildingId ?? buildingId ?? '', name: p.unit || loc(p.name) || '—', area: Number(p.area) || 0, ownerId: p.ownerId ?? '', tenantId: p.tenantId ?? null, monthlyRent: 0 });
}
export function rememberVendor(id: string | null | undefined, name: LocalizedName) {
  if (id) state.vendors.set(id, loc(name) || '—');
}
export function rememberCategory(id: string | null | undefined, name: LocalizedName) {
  if (id) state.categories.set(id, loc(name) || '—');
}
export function rememberAccount(a: { id: string; code: string; name: LocalizedName; categoryType?: string; isPostingAllowed?: boolean; isCashOrBank?: boolean; isActive?: boolean } | null | undefined) {
  if (!a?.id) return;
  const prev = state.accountsById.get(a.id);
  const ref: AccountRef = {
    id: a.id,
    code: a.code,
    name: loc(a.name) || a.code,
    type: a.categoryType ?? prev?.type ?? 'ASSET',
    isPostingAllowed: a.isPostingAllowed ?? prev?.isPostingAllowed ?? true,
    isCashOrBank: a.isCashOrBank ?? prev?.isCashOrBank ?? false,
    isActive: a.isActive ?? prev?.isActive ?? true,
  };
  state.accountsById.set(a.id, ref);
  state.accountsByCode.set(a.code, ref);
}

export const accountIdByCode = (code: string) => state.accountsByCode.get(code)?.id;
export const accountCodeById = (id: string | null | undefined) => (id ? state.accountsById.get(id)?.code ?? '' : '');

/* ---------- the lookups object the screens use ---------- */

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const liveLookups = {
  get buildings() {
    return state.buildings;
  },
  get units() {
    return state.units;
  },
  get landlords() {
    return state.landlords;
  },
  get tenants() {
    return state.tenants;
  },
  get loaded() {
    return state.loaded;
  },
  buildingName: (id: string | null | undefined) => state.buildings.find((b) => b.id === id)?.name ?? '—',
  unitById: (id: string | null | undefined) => state.units.find((u) => u.id === id),
  unitLabel: (id: string | null | undefined) => state.units.find((u) => u.id === id)?.name ?? '—',
  unitsOf: (buildingId: string) => state.units.filter((u) => u.buildingId === buildingId),
  personById: (id: string | null | undefined) => (id ? state.people.get(id) : undefined),
  personName: (id: string | null | undefined) => (id ? state.people.get(id)?.name ?? '—' : '—'),
  categoryName: (id: string | null | undefined) => (id ? state.categories.get(id) ?? '—' : '—'),
  /** Collection "categories" are the expense categories building charges use, plus Rent. */
  collectionCategoryName: (id: string | null | undefined) => (id === RENT_CATEGORY_ID ? 'Rent' : id ? state.categories.get(id) ?? '—' : '—'),
  vendorName: (id: string | null | undefined) => (id ? state.vendors.get(id) ?? '—' : '—'),
  accountName: (code: string) => state.accountsByCode.get(code)?.name ?? code,
  accountType: (code: string) => state.accountsByCode.get(code)?.type ?? 'ASSET',
  get accounts() {
    return [...state.accountsByCode.values()];
  },
  partyName: (type: PartyType | null | undefined, id: string | null | undefined) =>
    !id ? '—' : type === 'VENDOR' ? state.vendors.get(id) ?? '—' : state.people.get(id)?.name ?? '—',
  partyOptions: (type: PartyType) =>
    type === 'VENDOR'
      ? [...state.vendors.entries()].map(([value, label]) => ({ value, label }))
      : (type === 'LANDLORD' ? state.landlords : state.tenants).map((p) => ({ value: p.id, label: p.name })),
  get today() {
    return today();
  },
};

/** Pseudo category id used to show rent invoices next to building-charge invoices. */
export const RENT_CATEGORY_ID = 'RENT';

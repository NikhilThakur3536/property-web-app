import { createAsyncThunk } from '@reduxjs/toolkit';
import api from '@/lib/axiosInstance';
import { rentRequest, type Bilingual, type ListResponse } from './rent';

/**
 * Move-in / move-out Inventory (Postman: "Inventory - Domain Admin" / "Inventory - Building Manager").
 * Building managers use the same checklist and unit endpoints under /buildingManager;
 * templates are read-only for them and settings are admin only.
 */

export type Condition = 'NEW' | 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED' | 'MISSING' | 'NOT_APPLICABLE';
export type ChecklistType = 'MOVE_IN' | 'MOVE_OUT';
export type ChecklistStatus =
  | 'DRAFT'
  | 'SENT_TO_TENANT'
  | 'TENANT_CONFIRMED'
  | 'TENANT_DISPUTED'
  | 'RESOLVED'
  | 'CLOSED'
  | 'CANCELLED';

export interface InventorySettings {
  isEnabled?: boolean;
  requireMoveInChecklist?: boolean;
  requireMoveOutChecklistBeforeApproval?: boolean;
  tenantResponseDays?: number;
  autoAcceptAfterDays?: number | null;
  minPhotosPerItem?: number;
}

export interface TemplateItem {
  id?: string;
  roomArea: string;
  roomLabel?: Bilingual;
  itemName: Bilingual;
  category?: string;
  defaultQuantity?: number;
  isPhotoRequired?: boolean;
}

export interface InventoryTemplate {
  id: string;
  name: Bilingual;
  description?: Bilingual;
  buildingId?: string | null;
  isDefault?: boolean;
  items?: TemplateItem[];
  [key: string]: any;
}

export interface MasterItem {
  id?: string;
  roomArea: string;
  roomLabel?: Bilingual;
  itemName: Bilingual;
  category?: string;
  brand?: string;
  serialNumber?: string;
  quantity?: number;
  replacementCost?: number;
  currentCondition?: Condition;
  isActive?: boolean;
  [key: string]: any;
}

export interface ChecklistMedia {
  id: string;
  url?: string;
  caption?: string;
  media?: { url?: string };
  [key: string]: any;
}

export interface ChecklistItem {
  id: string;
  roomArea?: string;
  roomLabel?: Bilingual;
  itemName?: Bilingual;
  category?: string;
  expectedQuantity?: number;
  actualQuantity?: number;
  condition?: Condition | null;
  adminNotes?: string | null;
  tenantItemStatus?: 'PENDING' | 'ACCEPTED' | 'DISPUTED' | null;
  tenantCondition?: Condition | null;
  tenantComment?: string | null;
  resolution?: string | null;
  resolutionNote?: string | null;
  baselineItemId?: string | null;
  isPhotoRequired?: boolean;
  media?: ChecklistMedia[];
  photos?: ChecklistMedia[];
  [key: string]: any;
}

export interface Checklist {
  id: string;
  checklistType: ChecklistType;
  status: ChecklistStatus;
  version?: number;
  propertyId: string;
  tenantId?: string | null;
  inspectionDate?: string | null;
  generalNotes?: string | null;
  meterReadings?: Record<string, { value: number }>;
  keysHandedOver?: Array<{ type: string; count: number }>;
  hasBaseline?: boolean;
  items?: ChecklistItem[];
  roomPhotos?: ChecklistMedia[];
  property?: any;
  tenant?: any;
  [key: string]: any;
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

/* ---------------- Settings (domain admin) ---------------- */

export const getInventorySettings = thunk<InventorySettings, void>('inventory/settings', () =>
  rentRequest('get', '/inventory/settings')
);
export const updateInventorySettings = thunk<InventorySettings, InventorySettings>('inventory/settings/update', (body) =>
  rentRequest('post', '/inventory/settings/update', body)
);

/* ---------------- Templates ---------------- */

export const listInventoryTemplates = thunk<ListResponse<InventoryTemplate>, { limit?: number; offset?: number }>(
  'inventory/template/list',
  (p) => rentRequest('post', '/inventory/template/list', { limit: 50, offset: 0, ...p })
);
export const getInventoryTemplate = thunk<InventoryTemplate, string>('inventory/template/get', (id) =>
  rentRequest('get', `/inventory/template/${encodeURIComponent(id)}`)
);
export interface TemplateInput {
  name: Bilingual;
  description?: Bilingual;
  buildingId?: string | null;
  isDefault?: boolean;
  items: TemplateItem[];
}
export const addInventoryTemplate = thunk<InventoryTemplate, TemplateInput>('inventory/template/add', (body) =>
  rentRequest('post', '/inventory/template/add', body)
);
/** items[] replaces the item list when sent. */
export const editInventoryTemplate = thunk<InventoryTemplate, Partial<TemplateInput> & { templateId: string }>(
  'inventory/template/edit',
  (body) => rentRequest('post', '/inventory/template/edit', body)
);
export const removeInventoryTemplate = thunk<unknown, string>('inventory/template/remove', (templateId) =>
  rentRequest('post', '/inventory/template/remove', { templateId })
);

/* ---------------- Unit master list ---------------- */

export const listUnitItems = thunk<ListResponse<MasterItem> | MasterItem[], { propertyId: string; includeInactive?: boolean }>(
  'inventory/items/list',
  (p) => rentRequest('post', '/inventory/property/items/list', { includeInactive: false, ...p })
);
export const applyTemplateToUnit = thunk<unknown, { propertyId: string; templateId: string; mode: 'MERGE' | 'REPLACE' }>(
  'inventory/items/applyTemplate',
  (body) => rentRequest('post', '/inventory/property/items/apply-template', body)
);
export const upsertUnitItems = thunk<unknown, { propertyId: string; items: MasterItem[] }>('inventory/items/upsert', (body) =>
  rentRequest('post', '/inventory/property/items/upsert', body)
);
export const removeUnitItems = thunk<unknown, { propertyId: string; itemIds: string[] }>('inventory/items/remove', (body) =>
  rentRequest('post', '/inventory/property/items/remove', body)
);

/* ---------------- Checklists ---------------- */

/** The API names the state checklistStatus (its `status` is the record flag, always ACTIVE). */
export const normalizeChecklist = <T extends Record<string, any>>(c: T): T =>
  c && typeof c === 'object'
    ? { ...c, status: c.checklistStatus ?? c.status, hasBaseline: c.hasBaseline ?? !!c.baselineChecklistId }
    : c;

export const listChecklists = thunk<
  ListResponse<Checklist>,
  {
    limit?: number;
    offset?: number;
    buildingId?: string;
    propertyId?: string;
    checklistType?: ChecklistType | '';
    status?: ChecklistStatus | '';
    includeHistory?: boolean;
  }
>('inventory/checklist/list', async (p) => {
  const r = await rentRequest<ListResponse<Checklist>>('post', '/inventory/checklist/list', clean({ limit: 10, offset: 0, ...p }));
  return { ...r, rows: (r.rows ?? []).map(normalizeChecklist) };
});

export const getChecklist = thunk<Checklist, string>('inventory/checklist/get', async (id) =>
  normalizeChecklist(await rentRequest<Checklist>('get', `/inventory/checklist/${encodeURIComponent(id)}`))
);

export const createChecklist = thunk<
  Checklist,
  { propertyId: string; checklistType: ChecklistType; moveInId?: string; tenantId?: string; inspectionDate?: string }
>('inventory/checklist/create', (body) => rentRequest('post', '/inventory/checklist/create', clean(body)));

export const upsertChecklistItems = thunk<
  unknown,
  {
    checklistId: string;
    items: Array<{
      id?: string;
      roomArea?: string;
      itemName?: Bilingual;
      condition?: Condition;
      actualQuantity?: number;
      adminNotes?: string;
      saveToMasterList?: boolean;
    }>;
  }
>('inventory/checklist/item/upsert', (body) => rentRequest('post', '/inventory/checklist/item/upsert', body));

export const removeChecklistItems = thunk<unknown, { checklistId: string; itemIds: string[] }>(
  'inventory/checklist/item/remove',
  (body) => rentRequest('post', '/inventory/checklist/item/remove', body)
);

export const attachChecklistMedia = thunk<
  unknown,
  { checklistId: string; checklistItemId?: string; roomArea?: string; mediaIds: string[]; captions?: Record<string, string>; capturedAt?: string }
>('inventory/checklist/media/attach', (body) => rentRequest('post', '/inventory/checklist/media/attach', clean(body)));

export const removeChecklistMedia = thunk<unknown, { checklistId: string; ids: string[] }>(
  'inventory/checklist/media/remove',
  (body) => rentRequest('post', '/inventory/checklist/media/remove', body)
);

export const updateChecklist = thunk<
  unknown,
  {
    checklistId: string;
    meterReadings?: Record<string, { value: number }>;
    keysHandedOver?: Array<{ type: string; count: number }>;
    generalNotes?: string;
    inspectionDate?: string;
  }
>('inventory/checklist/update', (body) => rentRequest('post', '/inventory/checklist/update', clean(body)));

/** DRAFT/RESOLVED -> SENT_TO_TENANT. */
export const sendChecklist = thunk<unknown, string>('inventory/checklist/send', (checklistId) =>
  rentRequest('post', '/inventory/checklist/send', { checklistId })
);

export const resolveChecklist = thunk<
  unknown,
  {
    checklistId: string;
    items?: Array<{ id: string; resolution: string; condition?: Condition; resolutionNote?: string }>;
    note?: string;
    resend?: boolean;
    noResponse?: boolean;
  }
>('inventory/checklist/resolve', (body) => rentRequest('post', '/inventory/checklist/resolve', clean(body)));

export const countersignChecklist = thunk<unknown, string>('inventory/checklist/countersign', (checklistId) =>
  rentRequest('post', '/inventory/checklist/countersign', { checklistId })
);
export const reopenChecklist = thunk<Checklist, { checklistId: string; reason: string }>('inventory/checklist/reopen', (body) =>
  rentRequest('post', '/inventory/checklist/reopen', body)
);
export const cancelChecklist = thunk<unknown, { checklistId: string; reason: string }>('inventory/checklist/cancel', (body) =>
  rentRequest('post', '/inventory/checklist/cancel', body)
);

/** Move-out vs move-in, computed on read. suggestedCharge = replacementCost (missing) or 50% (damaged). */
export const compareMoveOut = thunk<any, string>('inventory/checklist/compare', (id) =>
  rentRequest('get', `/inventory/checklist/${encodeURIComponent(id)}/compare`)
);

/** target INVOICE -> one-off rent invoice (once per checklist); DEPOSIT -> deduct from deposit. */
export const applyDamageCharges = thunk<
  unknown,
  { checklistId: string; items: Array<{ id: string; damageCharge: number; chargeToTenant: boolean }>; target: 'INVOICE' | 'DEPOSIT' }
>('inventory/checklist/damages', ({ checklistId, ...body }) =>
  rentRequest('post', `/inventory/checklist/${encodeURIComponent(checklistId)}/damages/apply`, body)
);

/** Printable checklist HTML in a new tab. */
export async function openChecklistDocument(id: string) {
  const win = window.open('', '_blank');
  try {
    const data: any = await rentRequest('get', `/inventory/checklist/${encodeURIComponent(id)}/pdf`);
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

/** Upload photos through the existing /media/upload endpoint; returns media ids. */
export async function uploadChecklistPhotos(files: File[]): Promise<string[]> {
  const form = new FormData();
  files.forEach((f) => form.append('files', f));
  try {
    const res = await api.post('/media/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
    const d: any = res.data;
    const list: any[] = d?.files ?? d?.data?.files ?? d?.data ?? [];
    return (Array.isArray(list) ? list : [list]).map((f) => f?.id).filter(Boolean);
  } catch (error: any) {
    throw new Error(error.response?.data?.message || error.message || 'Upload failed');
  }
}

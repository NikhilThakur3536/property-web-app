/**
 * HTTP helpers for the finance modules (expense, collection, accounting, RBAC).
 * URLs are relative: lib/axiosInstance adds /domain or /buildingManager from the signed-in role,
 * so the same call works for the domain owner and for staff.
 */
import api from '@/lib/axiosInstance';

interface ApiResponse<T> {
  success?: boolean;
  data?: T;
  message?: string;
  error?: string;
  code?: string;
}

export class FinanceApiError extends Error {
  constructor(message: string, public code?: string, public status?: number) {
    super(message);
  }
}

/** POST/GET that unwraps { success, data } and turns failures into a FinanceApiError with the backend's message. */
export async function request<T>(method: 'get' | 'post', url: string, body?: unknown): Promise<T> {
  try {
    const res = method === 'get' ? await api.get<ApiResponse<T>>(url) : await api.post<ApiResponse<T>>(url, body ?? {});
    if (res.data && res.data.success === false) throw new FinanceApiError(res.data.error || res.data.message || 'Request failed', res.data.code);
    return (res.data?.data ?? (res.data as unknown)) as T;
  } catch (e: any) {
    if (e instanceof FinanceApiError) throw e;
    const d = e?.response?.data;
    throw new FinanceApiError(d?.error || d?.message || e?.message || 'Network error', d?.code, e?.response?.status);
  }
}

export const post = <T>(url: string, body?: unknown) => request<T>('post', url, clean(body));
export const get = <T>(url: string) => request<T>('get', url);

/** Drops undefined / '' values so optional filters are not sent. */
export function clean<T>(o: T): T {
  if (!o || typeof o !== 'object' || Array.isArray(o)) return o;
  return Object.fromEntries(Object.entries(o as Record<string, unknown>).filter(([, v]) => v !== undefined && v !== '')) as T;
}

/** Loads every page of a { rows, count } list endpoint (the backend caps a page at 200). */
export async function listAll<T>(url: string, body: Record<string, unknown> = {}, pageSize = 200, max = 5000): Promise<T[]> {
  const out: T[] = [];
  for (let offset = 0; offset < max; offset += pageSize) {
    const r = await post<{ rows: T[]; count: number } | T[]>(url, { ...body, limit: pageSize, offset });
    const rows = Array.isArray(r) ? r : r?.rows ?? [];
    out.push(...rows);
    const count = Array.isArray(r) ? rows.length : r?.count ?? rows.length;
    if (rows.length < pageSize || out.length >= count) break;
  }
  return out;
}

/** Backend JSON names are { en, ar }. */
export type LocalizedName = { en?: string; ar?: string } | string | null | undefined;

export const isArabic = () => typeof window !== 'undefined' && localStorage.getItem('lang') === 'ar';

export function loc(n: LocalizedName): string {
  if (!n) return '';
  if (typeof n === 'string') {
    // some columns hold a JSON string
    if (n.startsWith('{')) {
      try {
        return loc(JSON.parse(n));
      } catch {
        return n;
      }
    }
    return n;
  }
  return (isArabic() && n.ar) || n.en || n.ar || '';
}

export const num = (v: unknown): number => {
  const n = typeof v === 'number' ? v : parseFloat(String(v ?? 0));
  return Number.isFinite(n) ? n : 0;
};

export const dateOnly = (v: unknown): string => (v ? String(v).slice(0, 10) : '');

export const fullName = (u: { firstName?: LocalizedName; lastName?: LocalizedName; name?: LocalizedName; email?: string } | null | undefined) =>
  !u ? '' : [loc(u.firstName), loc(u.lastName)].filter(Boolean).join(' ').trim() || loc(u.name) || u.email || '';

/** Uploads one file through the existing /media/upload endpoint and returns its media id and url. */
export async function uploadMedia(file: File): Promise<{ id: string; url: string }> {
  const form = new FormData();
  form.append('files', file);
  try {
    const res = await api.post('/media/upload', form, { headers: { 'Content-Type': 'multipart/form-data' } });
    const d: any = res.data;
    const f = (d?.files ?? d?.data?.files ?? d?.data ?? [])[0];
    if (!f?.id) throw new FinanceApiError('Upload returned no file');
    return { id: f.id, url: f.url };
  } catch (e: any) {
    if (e instanceof FinanceApiError) throw e;
    const d = e?.response?.data;
    throw new FinanceApiError(d?.error || d?.message || e?.message || 'Upload failed', d?.code, e?.response?.status);
  }
}

/** POSTs and saves the reply as a file (report exports: format csv / xlsx). */
export const download = (url: string, body: unknown, filename: string) => saveFile('post', url, filename, body);

/** GETs a file endpoint (PDFs) and saves it. */
export const downloadFile = (url: string, filename: string) => saveFile('get', url, filename);

async function saveFile(method: 'get' | 'post', url: string, filename: string, body?: unknown): Promise<void> {
  try {
    const res = method === 'get' ? await api.get(url, { responseType: 'blob' }) : await api.post(url, clean(body ?? {}), { responseType: 'blob' });
    const blob = res.data as Blob;
    // a JSON error can come back inside the blob
    if (blob.type?.includes('application/json')) {
      const j = JSON.parse(await blob.text());
      if (j?.success === false) throw new FinanceApiError(j.error || j.message || 'Export failed', j.code);
    }
    const name = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(String(res.headers?.['content-disposition'] ?? ''))?.[1];
    const href = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = href;
    a.download = name ? decodeURIComponent(name) : filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 2000);
  } catch (e: any) {
    if (e instanceof FinanceApiError) throw e;
    let d = e?.response?.data;
    if (d instanceof Blob) {
      try {
        d = JSON.parse(await d.text());
      } catch {
        d = null;
      }
    }
    throw new FinanceApiError(d?.error || d?.message || e?.message || 'Export failed', d?.code, e?.response?.status);
  }
}

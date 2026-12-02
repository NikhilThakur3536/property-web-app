'use client';

export const CHECKLIST_STATUSES = ['DRAFT', 'SENT_TO_TENANT', 'TENANT_CONFIRMED', 'TENANT_DISPUTED', 'RESOLVED', 'CLOSED', 'CANCELLED'] as const;
export const CONDITIONS = ['NEW', 'GOOD', 'FAIR', 'POOR', 'DAMAGED', 'MISSING', 'NOT_APPLICABLE'] as const;
export const ROOM_AREAS = ['LIVING_ROOM', 'KITCHEN', 'BEDROOM', 'BATHROOM', 'BALCONY', 'DINING', 'HALLWAY', 'LAUNDRY', 'STORAGE', 'GENERAL'] as const;
export const CATEGORIES = ['APPLIANCE', 'FURNITURE', 'FIXTURE', 'ELECTRICAL', 'PLUMBING', 'KEYS_ACCESS', 'FLOORING', 'WALLS', 'OTHER'] as const;
export const RESOLUTIONS = ['ACCEPTED_TENANT', 'KEPT_ADMIN', 'ADJUSTED'] as const;
export const METERS = ['electricity', 'water', 'gas'] as const;
export const KEY_TYPES = ['MAIN_DOOR', 'BEDROOM', 'MAILBOX', 'ACCESS_CARD', 'PARKING_REMOTE', 'OTHER'] as const;

/** Groups checklist or master items by room area, keeping first-seen order. */
export function groupByRoom<T extends { roomArea?: string }>(items: T[]): Array<[string, T[]]> {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const k = it.roomArea || 'GENERAL';
    if (!map.has(k)) map.set(k, []);
    map.get(k)!.push(it);
  }
  return Array.from(map.entries());
}

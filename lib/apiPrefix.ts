// lib/apiPrefix.ts
import type { Role } from '@/redux/slices/roleSlice';

export const getApiPrefix = (role: Role): string => {
  switch (role) {
    case 'admin':
      return '/admin';
    case 'buildingManager':
      return '/buildingManager';
    default:
      throw new Error('Role is missing or invalid');
  }
};

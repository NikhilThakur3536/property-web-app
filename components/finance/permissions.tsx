'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { rbacApi, type MyPermissions, type RbacAction } from '@/lib/finance/api';

/**
 * What the signed-in user may do. The domain owner has full access (the backend bypasses RBAC for it);
 * staff get their role's effective permissions from /buildingManager/auth/me/permissions.
 */
export interface PermissionState {
  ready: boolean;
  isOwner: boolean;
  role: MyPermissions['role'];
  dataScope: MyPermissions['dataScope'];
  can: (module: string, action?: RbacAction) => boolean;
  canAny: (modules: string[], action?: RbacAction) => boolean;
  /** owner, or a staff role that sees the whole domain (needed for domain-wide writes such as approving bills) */
  domainWide: boolean;
  reload: () => void;
}

const Ctx = createContext<PermissionState | null>(null);

const isOwnerLogin = () => typeof window !== 'undefined' && localStorage.getItem('userRole') !== 'buildingManager';

export function PermissionsProvider({ children }: { children: React.ReactNode }) {
  const [owner, setOwner] = useState(true);
  const [perm, setPerm] = useState<MyPermissions | null>(null);
  const [ready, setReady] = useState(false);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const o = isOwnerLogin();
    setOwner(o);
    if (o) {
      setReady(true);
      return;
    }
    let live = true;
    setReady(false);
    rbacApi
      .myPermissions()
      .then((p) => live && setPerm(p))
      .catch(() => live && setPerm({ role: null, dataScope: null, modules: [] }))
      .finally(() => live && setReady(true));
    return () => {
      live = false;
    };
  }, [tick]);

  const map = useMemo(() => new Map((perm?.modules ?? []).map((m) => [m.code, new Set(m.permissions)])), [perm]);
  const can = useCallback((module: string, action: RbacAction = 'READ') => owner || !!map.get(module)?.has(action), [owner, map]);
  const canAny = useCallback((modules: string[], action: RbacAction = 'READ') => modules.some((m) => can(m, action)), [can]);

  const value: PermissionState = {
    ready,
    isOwner: owner,
    role: perm?.role ?? null,
    dataScope: owner ? 'DOMAIN' : perm?.dataScope ?? null,
    can,
    canAny,
    domainWide: owner || perm?.dataScope === 'DOMAIN',
    reload: () => setTick((t) => t + 1),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Falls back to full access outside the provider so screens never crash. */
export function usePermissions(): PermissionState {
  return (
    useContext(Ctx) ?? {
      ready: true,
      isOwner: true,
      role: null,
      dataScope: 'DOMAIN',
      can: () => true,
      canAny: () => true,
      domainWide: true,
      reload: () => {},
    }
  );
}

/** Renders children only when the user holds module/action. */
export function Can({ module, action = 'READ', children, fallback = null }: { module: string; action?: RbacAction; children: React.ReactNode; fallback?: React.ReactNode }) {
  const { can } = usePermissions();
  return <>{can(module, action) ? children : fallback}</>;
}

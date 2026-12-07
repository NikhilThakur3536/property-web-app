'use client';

import { useEffect, useState } from 'react';
import { Loader2, RefreshCw, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { loadLookups, reloadLookups } from '@/lib/finance/api';
import { usePermissions } from './permissions';

/**
 * Wraps the finance route groups: waits for the building / unit / people lookups the screens use for names,
 * and blocks a staff user from a section none of whose modules their role can read.
 */
export function LookupGate({ modules, children }: { modules?: string[]; children: React.ReactNode }) {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState('');
  const { ready, canAny } = usePermissions();

  const run = (fn: () => Promise<void>) => {
    setState('loading');
    fn()
      .then(() => setState('ready'))
      .catch((e) => {
        setError(e?.message || 'Could not load buildings and units');
        setState('error');
      });
  };
  useEffect(() => run(loadLookups), []);

  if (state === 'loading' || !ready)
    return (
      <div className="flex items-center justify-center gap-2 p-16 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading…
      </div>
    );
  if (state === 'error')
    return (
      <div className="m-6 flex flex-col items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        <span>{error}</span>
        <Button size="sm" variant="outline" onClick={() => run(reloadLookups)}>
          <RefreshCw className="h-4 w-4 mr-1" /> Try again
        </Button>
      </div>
    );
  if (modules && !canAny(modules))
    return (
      <div className="m-6 flex items-center gap-2 rounded-lg border bg-white p-4 text-sm text-muted-foreground">
        <ShieldAlert className="h-4 w-4" /> Your role does not have access to this section. Ask the domain owner to grant it under Roles &amp; permissions.
      </div>
    );
  return <>{children}</>;
}

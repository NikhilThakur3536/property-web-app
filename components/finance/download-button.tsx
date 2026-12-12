'use client';

import { useState } from 'react';
import { Download, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

/** Button for a file export / PDF: spinner while the server builds it, backend message on failure. */
export function DownloadButton({
  label,
  run,
  icon = <Download className="mr-1 h-4 w-4" />,
  ...props
}: { label?: string; run: () => Promise<void>; icon?: React.ReactNode } & Omit<React.ComponentProps<typeof Button>, 'onClick'>) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      {...props}
      disabled={busy || props.disabled}
      onClick={async () => {
        setBusy(true);
        try {
          await run();
        } catch (e: any) {
          toast.error(e?.message || 'Download failed');
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? <Loader2 className={label ? 'mr-1 h-4 w-4 animate-spin' : 'h-4 w-4 animate-spin'} /> : icon}
      {label}
    </Button>
  );
}

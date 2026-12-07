'use client';

import { LookupGate } from '@/components/finance/LookupGate';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <LookupGate modules={['ROLE']}>{children}</LookupGate>;
}

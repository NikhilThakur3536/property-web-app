'use client';

import { LookupGate } from '@/components/finance/LookupGate';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <LookupGate modules={['COLLECTION_CHARGE', 'COLLECTION_INVOICE', 'COLLECTION_PAYMENT']}>{children}</LookupGate>;
}

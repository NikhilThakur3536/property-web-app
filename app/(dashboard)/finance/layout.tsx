'use client';

import { LookupGate } from '@/components/finance/LookupGate';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <LookupGate modules={['FINANCE_REPORT', 'EXPENSE_BILL', 'COLLECTION_INVOICE', 'JOURNAL']}>{children}</LookupGate>;
}

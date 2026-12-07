'use client';

import { LookupGate } from '@/components/finance/LookupGate';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <LookupGate modules={['EXPENSE_CATEGORY', 'EXPENSE_VENDOR', 'EXPENSE_CONTRACT', 'EXPENSE_BILL', 'EXPENSE_PAYMENT']}>{children}</LookupGate>;
}

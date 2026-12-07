'use client';

import { LookupGate } from '@/components/finance/LookupGate';

export default function Layout({ children }: { children: React.ReactNode }) {
  return <LookupGate modules={['ACCOUNTING_SETTINGS', 'CHART_OF_ACCOUNTS', 'POSTING_MAPPING', 'COST_CENTER', 'FISCAL_YEAR', 'JOURNAL', 'ACCOUNTING_REPORT']}>{children}</LookupGate>;
}

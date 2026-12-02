'use client';

import { useState } from 'react';
import { Download } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { accountingApi, lookups } from '@/lib/finance/api';
import { BuildingSelect, DemoNotice, EmptyRow, NativeSelect, PageHeader, Panel, RowLink, TableSkeleton, amt, fmtDate, humanize, useQuery } from '@/components/finance/ui';
import { Statement } from '@/components/finance/statement';

const exportBtn = (
  <Button variant="outline" size="sm" onClick={() => toast.info('Export will download the report once the API is connected')}>
    <Download className="h-4 w-4 mr-1" /> Export
  </Button>
);
const sum = <T,>(rows: T[], f: (r: T) => number) => rows.reduce((a, r) => a + f(r), 0);

export default function AccountingReportsPage() {
  return (
    <div className="space-y-6 p-6">
      <PageHeader title="Accounting reports" subtitle="Standard finance reports for the whole company or one building" />
      <DemoNotice />
      <Tabs defaultValue="tb">
        <TabsList className="flex-wrap h-auto">
          <TabsTrigger value="tb">Trial balance</TabsTrigger>
          <TabsTrigger value="gl">General ledger</TabsTrigger>
          <TabsTrigger value="pl">Profit & loss</TabsTrigger>
          <TabsTrigger value="bs">Balance sheet</TabsTrigger>
          <TabsTrigger value="party">Party statement</TabsTrigger>
          <TabsTrigger value="aging">Receivables ageing</TabsTrigger>
          <TabsTrigger value="recon">Receivables check</TabsTrigger>
        </TabsList>
        <TabsContent value="tb" className="pt-4">
          <TrialBalance />
        </TabsContent>
        <TabsContent value="gl" className="pt-4">
          <GeneralLedger />
        </TabsContent>
        <TabsContent value="pl" className="pt-4">
          <ProfitLoss />
        </TabsContent>
        <TabsContent value="bs" className="pt-4">
          <BalanceSheet />
        </TabsContent>
        <TabsContent value="party" className="pt-4">
          <Statement title="Party statement" />
        </TabsContent>
        <TabsContent value="aging" className="pt-4">
          <Aging />
        </TabsContent>
        <TabsContent value="recon" className="pt-4">
          <Recon />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function DateRange({ from, to, setFrom, setTo }: { from: string; to: string; setFrom: (v: string) => void; setTo: (v: string) => void }) {
  return (
    <>
      <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-40" />
      <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="w-40" />
    </>
  );
}

function TrialBalance() {
  const [from, setFrom] = useState('2026-01-01');
  const [to, setTo] = useState(lookups.today);
  const [b, setB] = useState('');
  const { data, loading } = useQuery(() => accountingApi.trialBalance(from, to, b || undefined), [from, to, b]);
  const rows = data ?? [];
  const dr = sum(rows, (r) => r.debit);
  const cr = sum(rows, (r) => r.credit);
  return (
    <Panel
      title="Trial balance"
      actions={
        <>
          <DateRange from={from} to={to} setFrom={setFrom} setTo={setTo} />
          <BuildingSelect value={b} onChange={setB} />
          {exportBtn}
        </>
      }
    >
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Code</TableHead>
            <TableHead>Account</TableHead>
            <TableHead>Type</TableHead>
            <TableHead className="text-right">Debit</TableHead>
            <TableHead className="text-right">Credit</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={5} />
          ) : rows.length === 0 ? (
            <EmptyRow cols={5} />
          ) : (
            rows.map((r) => (
              <TableRow key={r.code}>
                <TableCell className="font-mono text-xs">{r.code}</TableCell>
                <TableCell>{r.name}</TableCell>
                <TableCell>{humanize(r.type)}</TableCell>
                <TableCell className="text-right tabular-nums">{r.debit ? amt(r.debit) : ''}</TableCell>
                <TableCell className="text-right tabular-nums">{r.credit ? amt(r.credit) : ''}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={3} className={Math.abs(dr - cr) < 0.01 ? 'text-emerald-700' : 'text-red-600'}>
              {Math.abs(dr - cr) < 0.01 ? 'Balanced' : `Out by ${amt(dr - cr)}`}
              {b && <span className="ml-2 font-normal text-muted-foreground">(one building may not balance on its own: bank and supplier lines carry no building)</span>}
            </TableCell>
            <TableCell className="text-right tabular-nums">{amt(dr)}</TableCell>
            <TableCell className="text-right tabular-nums">{amt(cr)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </Panel>
  );
}

function GeneralLedger() {
  const { data: accounts } = useQuery(() => accountingApi.listAccounts());
  const [code, setCode] = useState('BANK_ACCOUNT');
  const [from, setFrom] = useState('2026-11-01');
  const [to, setTo] = useState(lookups.today);
  const [b, setB] = useState('');
  const { data, loading } = useQuery(() => accountingApi.generalLedger(code, from, to, { buildingId: b || undefined }), [code, from, to, b]);
  return (
    <Panel
      title="General ledger"
      actions={
        <>
          <NativeSelect value={code} onChange={setCode} options={(accounts ?? []).filter((a) => a.isPostingAllowed).map((a) => ({ value: a.code, label: a.name }))} className="w-64" />
          <DateRange from={from} to={to} setFrom={setFrom} setTo={setTo} />
          <BuildingSelect value={b} onChange={setB} />
          {exportBtn}
        </>
      }
    >
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Date</TableHead>
            <TableHead>Voucher</TableHead>
            <TableHead>Description</TableHead>
            <TableHead>Building</TableHead>
            <TableHead className="text-right">Debit</TableHead>
            <TableHead className="text-right">Credit</TableHead>
            <TableHead className="text-right">Balance</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow className="bg-gray-50">
            <TableCell colSpan={6} className="font-medium">
              Opening balance
            </TableCell>
            <TableCell className="text-right tabular-nums font-medium">{amt(data?.opening ?? 0)}</TableCell>
          </TableRow>
          {loading ? (
            <TableSkeleton cols={7} rows={4} />
          ) : !data?.rows.length ? (
            <EmptyRow cols={7} text="No entries in this period." />
          ) : (
            data.rows.map((r, i) => (
              <TableRow key={`${r.journalId}-${i}`}>
                <TableCell className="whitespace-nowrap">{fmtDate(r.date)}</TableCell>
                <TableCell>
                  <RowLink href={`/accounting/journals/${r.journalId}`}>{r.voucherNo}</RowLink>
                </TableCell>
                <TableCell className="max-w-80">{r.narration}</TableCell>
                <TableCell>{lookups.buildingName(r.buildingId)}</TableCell>
                <TableCell className="text-right tabular-nums">{r.debit ? amt(r.debit) : ''}</TableCell>
                <TableCell className="text-right tabular-nums">{r.credit ? amt(r.credit) : ''}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(r.balance)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        <TableFooter>
          <TableRow>
            <TableCell colSpan={6}>Closing balance</TableCell>
            <TableCell className="text-right tabular-nums">{amt(data?.closing ?? 0)}</TableCell>
          </TableRow>
        </TableFooter>
      </Table>
    </Panel>
  );
}

function Section({ title, rows, total }: { title: string; rows: { code: string; name: string; amount: number }[]; total: number }) {
  return (
    <>
      <TableRow className="bg-gray-50">
        <TableCell colSpan={2} className="font-semibold">
          {title}
        </TableCell>
      </TableRow>
      {rows.length === 0 ? (
        <TableRow>
          <TableCell colSpan={2} className="pl-8 text-muted-foreground">
            None
          </TableCell>
        </TableRow>
      ) : (
        rows.map((r) => (
          <TableRow key={r.code}>
            <TableCell className="pl-8">{r.name}</TableCell>
            <TableCell className="text-right tabular-nums">{amt(r.amount)}</TableCell>
          </TableRow>
        ))
      )}
      <TableRow>
        <TableCell className="font-medium">Total {title.toLowerCase()}</TableCell>
        <TableCell className="text-right tabular-nums font-medium border-t">{amt(total)}</TableCell>
      </TableRow>
    </>
  );
}

function ProfitLoss() {
  const [from, setFrom] = useState('2026-01-01');
  const [to, setTo] = useState(lookups.today);
  const [b, setB] = useState('');
  const { data, loading } = useQuery(() => accountingApi.profitLoss(from, to, b || undefined), [from, to, b]);
  return (
    <Panel
      title="Profit & loss"
      actions={
        <>
          <DateRange from={from} to={to} setFrom={setFrom} setTo={setTo} />
          <BuildingSelect value={b} onChange={setB} placeholder="Whole company" />
          {exportBtn}
        </>
      }
    >
      {loading || !data ? (
        <Table><TableBody><TableSkeleton cols={2} /></TableBody></Table>
      ) : (
        <Table className="max-w-2xl">
          <TableBody>
            <Section title="Income" rows={data.revenue} total={data.totalRevenue} />
            <Section title="Expenses" rows={data.expenses} total={data.totalExpenses} />
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableCell className="text-base">Net {data.net >= 0 ? 'profit' : 'loss'}</TableCell>
              <TableCell className={`text-right tabular-nums text-base ${data.net >= 0 ? 'text-emerald-700' : 'text-red-600'}`}>{amt(data.net)}</TableCell>
            </TableRow>
          </TableFooter>
        </Table>
      )}
    </Panel>
  );
}

function BalanceSheet() {
  const [asOf, setAsOf] = useState(lookups.today);
  const { data, loading } = useQuery(() => accountingApi.balanceSheet(asOf), [asOf]);
  const ok = data && Math.abs(data.totalAssets - data.totalLiabilities - data.totalEquity) < 0.01;
  return (
    <Panel
      title="Balance sheet"
      actions={
        <>
          <Input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="w-40" />
          {exportBtn}
        </>
      }
    >
      {loading || !data ? (
        <Table><TableBody><TableSkeleton cols={2} /></TableBody></Table>
      ) : (
        <div className="grid gap-6 lg:grid-cols-2">
          <Table>
            <TableBody>
              <Section title="Assets" rows={data.assets} total={data.totalAssets} />
            </TableBody>
          </Table>
          <Table>
            <TableBody>
              <Section title="Liabilities" rows={data.liabilities} total={data.totalLiabilities} />
              <Section title="Equity" rows={data.equity} total={data.totalEquity} />
              <TableRow className="bg-gray-100">
                <TableCell className="font-semibold">Liabilities + equity</TableCell>
                <TableCell className="text-right tabular-nums font-semibold">{amt(data.totalLiabilities + data.totalEquity)}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
          <p className={`text-sm lg:col-span-2 ${ok ? 'text-emerald-700' : 'text-red-600'}`}>{ok ? 'Assets equal liabilities plus equity.' : 'Does not balance — check the posting queue.'}</p>
        </div>
      )}
    </Panel>
  );
}

function Aging() {
  const [asOf, setAsOf] = useState(lookups.today);
  const [b, setB] = useState('');
  const { data, loading } = useQuery(() => accountingApi.arAging(asOf, b || undefined), [asOf, b]);
  const rows = data ?? [];
  const cols = [
    ['current', '0–15 days'],
    ['d30', '16–45'],
    ['d60', '46–75'],
    ['d90', '76–105'],
    ['over90', '105+'],
  ] as const;
  return (
    <Panel
      title="Receivables ageing"
      actions={
        <>
          <Input type="date" value={asOf} onChange={(e) => setAsOf(e.target.value)} className="w-40" />
          <BuildingSelect value={b} onChange={setB} />
          {exportBtn}
        </>
      }
    >
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Party</TableHead>
            <TableHead>Type</TableHead>
            {cols.map(([, l]) => (
              <TableHead key={l} className="text-right">
                {l}
              </TableHead>
            ))}
            <TableHead className="text-right">Total</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={8} />
          ) : rows.length === 0 ? (
            <EmptyRow cols={8} text="Nobody owes anything." />
          ) : (
            rows.map((r) => (
              <TableRow key={r.partyId}>
                <TableCell className="font-medium">{lookups.personName(r.partyId)}</TableCell>
                <TableCell>{r.partyType.toLowerCase()}</TableCell>
                {cols.map(([k]) => (
                  <TableCell key={k} className={`text-right tabular-nums ${k !== 'current' && r[k] ? 'text-red-600' : ''}`}>
                    {r[k] ? amt(r[k]) : ''}
                  </TableCell>
                ))}
                <TableCell className="text-right tabular-nums font-semibold">{amt(r.total)}</TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
        {rows.length > 0 && (
          <TableFooter>
            <TableRow>
              <TableCell colSpan={2}>Total</TableCell>
              {cols.map(([k]) => (
                <TableCell key={k} className="text-right tabular-nums">
                  {amt(sum(rows, (r) => r[k]))}
                </TableCell>
              ))}
              <TableCell className="text-right tabular-nums">{amt(sum(rows, (r) => r.total))}</TableCell>
            </TableRow>
          </TableFooter>
        )}
      </Table>
    </Panel>
  );
}

function Recon() {
  const { data, loading } = useQuery(() => accountingApi.arReconciliation());
  const rows = data ?? [];
  return (
    <Panel title={`Receivables check as of ${fmtDate(lookups.today)}`} actions={exportBtn}>
      <p className="mb-3 text-sm text-muted-foreground">Compares what the books say tenants and landlords owe with the open balances on rent and collection invoices. A difference usually means an entry is still in the posting queue.</p>
      <Table>
        <TableHeader className="bg-gray-100">
          <TableRow>
            <TableHead>Building</TableHead>
            <TableHead className="text-right">Ledger (Tenant Receivable)</TableHead>
            <TableHead className="text-right">Open invoice balances</TableHead>
            <TableHead className="text-right">Difference</TableHead>
            <TableHead>Note</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableSkeleton cols={5} />
          ) : (
            rows.map((r) => (
              <TableRow key={r.buildingId}>
                <TableCell className="font-medium">{lookups.buildingName(r.buildingId)}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(r.ledger)}</TableCell>
                <TableCell className="text-right tabular-nums">{amt(r.invoices)}</TableCell>
                <TableCell className={`text-right tabular-nums font-semibold ${r.difference ? 'text-red-600' : 'text-emerald-700'}`}>{r.difference ? amt(r.difference) : 'Matches'}</TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {r.note}
                  {r.difference ? (
                    <>
                      {' '}
                      · <RowLink href="/accounting">Open posting queue</RowLink>
                    </>
                  ) : null}
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </Panel>
  );
}

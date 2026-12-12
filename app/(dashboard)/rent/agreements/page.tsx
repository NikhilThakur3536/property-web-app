'use client';

import { DownloadButton } from '@/components/finance/download-button';
import { download } from '@/lib/finance/http';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Plus, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { AppDispatch, RootState } from '@/redux/store';
import { listRentAgreements } from '@/redux/actions/domain/rent';
import { NativeSelect, Pager, useOptions } from '@/components/rent-inventory/shared';
import { AGREEMENT_STATUSES, AgreementsTable } from '@/components/rent-inventory/rent-components';
import { FilterBar, RentShell, StatusPills } from '@/components/rent-inventory/rent-ui';

const PER_PAGE = 10;

function useDebounced(v: string, ms = 400) {
  const [d, setD] = useState(v);
  useEffect(() => {
    const t = setTimeout(() => setD(v), ms);
    return () => clearTimeout(t);
  }, [v, ms]);
  return d;
}

export default function RentAgreementsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const buildings = useOptions('building');
  const { rows, count, loading } = useSelector((s: RootState) => s.rent.agreements);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [buildingId, setBuildingId] = useState('');
  const [search, setSearch] = useState('');
  const searchKey = useDebounced(search);

  useEffect(() => setPage(1), [status, buildingId, searchKey]);
  useEffect(() => {
    dispatch(listRentAgreements({ limit: PER_PAGE, offset: (page - 1) * PER_PAGE, status: status as any, buildingId: buildingId || undefined, searchKey: searchKey || undefined } as any));
  }, [dispatch, page, status, buildingId, searchKey]);

  return (
    <RentShell
      title="Agreements"
      subtitle={loading ? 'Loading…' : `${count} agreement${count === 1 ? '' : 's'}`}
      actions={
        <>
          <DownloadButton label="Export" run={() => download('/rent/agreement/export', { buildingId, status }, `rent-agreements-${new Date().toISOString().slice(0, 10)}.xlsx`)} />
          <Button asChild className="bg-emerald-600 hover:bg-emerald-700">
            <Link href="/rent/agreements/new">
              <Plus className="mr-1 h-4 w-4" /> New agreement
            </Link>
          </Button>
        </>
      }
    >
      <FilterBar
        active={!!(status || buildingId || search)}
        onClear={() => {
          setStatus('');
          setBuildingId('');
          setSearch('');
        }}
      >
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="pl-9" placeholder="Search by agreement, tenant or unit" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <NativeSelect value={buildingId} onChange={setBuildingId} options={buildings} placeholder="All buildings" className="sm:w-56" />
        <div className="w-full">
          <StatusPills value={status} onChange={setStatus} options={AGREEMENT_STATUSES} allLabel="All agreements" />
        </div>
      </FilterBar>
      <AgreementsTable rows={rows} loading={loading} />
      <Pager page={page} total={count} perPage={PER_PAGE} onChange={setPage} />
    </RentShell>
  );
}

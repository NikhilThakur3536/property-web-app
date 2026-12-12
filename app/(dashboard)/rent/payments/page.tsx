'use client';

import { DownloadButton } from '@/components/finance/download-button';
import { download } from '@/lib/finance/http';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch, RootState } from '@/redux/store';
import { listRentPayments } from '@/redux/actions/domain/rent';
import { NativeSelect, Pager, useOptions } from '@/components/rent-inventory/shared';
import { PAYMENT_STATUSES, PaymentsTable } from '@/components/rent-inventory/rent-components';
import { FilterBar, RentShell, StatusPills } from '@/components/rent-inventory/rent-ui';

const PER_PAGE = 10;

export default function RentPaymentsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const buildings = useOptions('building');
  const { rows, count, loading } = useSelector((s: RootState) => s.rent.payments);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('PENDING_VERIFICATION');
  const [buildingId, setBuildingId] = useState('');

  const load = useCallback(() => {
    dispatch(listRentPayments({ limit: PER_PAGE, offset: (page - 1) * PER_PAGE, paymentStatus: status as any, buildingId: buildingId || undefined }));
  }, [dispatch, page, status, buildingId]);
  useEffect(() => setPage(1), [status, buildingId]);
  useEffect(load, [load]);

  return (
    <RentShell
      title="Payments"
      subtitle="Review uploaded proofs, then verify, reject or refund"
      actions={<DownloadButton label="Export" run={() => download('/rent/payment/export', { buildingId, paymentStatus: status }, `rent-payments-${new Date().toISOString().slice(0, 10)}.xlsx`)} />}
    >
      <FilterBar
        active={status !== 'PENDING_VERIFICATION' || !!buildingId}
        onClear={() => {
          setStatus('PENDING_VERIFICATION');
          setBuildingId('');
        }}
      >
        <NativeSelect value={buildingId} onChange={setBuildingId} options={buildings} placeholder="All buildings" className="sm:w-56" />
        <div className="w-full">
          <StatusPills value={status} onChange={setStatus} options={PAYMENT_STATUSES} allLabel="All payments" />
        </div>
      </FilterBar>
      <PaymentsTable rows={rows} loading={loading} onChanged={load} />
      <Pager page={page} total={count} perPage={PER_PAGE} onChange={setPage} />
    </RentShell>
  );
}

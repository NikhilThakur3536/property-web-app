'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { AppDispatch, RootState } from '@/redux/store';
import { addRentAgreement, getRentSettings, type RentAgreement } from '@/redux/actions/domain/rent';
import { PageHeader, useRun } from '@/components/rent-inventory/shared';
import { AgreementForm } from '@/components/rent-inventory/agreement-form';

export default function NewAgreementPage() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const run = useRun();
  const [withBuildingCharges, setWithBuildingCharges] = useState(true);
  const settings = useSelector((s: RootState) => s.rent.settings);

  useEffect(() => {
    dispatch(getRentSettings());
  }, [dispatch]);

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="New rent agreement"
        subtitle="Saved as a draft. Activate it from the agreement page to start invoicing."
        actions={
          <Button variant="outline" asChild>
            <Link href="/rent">
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Link>
          </Button>
        }
      />
      <label className="flex items-start gap-2 rounded-lg border bg-white p-3 text-sm">
        <input type="checkbox" className="mt-0.5" checked={withBuildingCharges} onChange={(e) => setWithBuildingCharges(e.target.checked)} />
        <span>
          <span className="font-medium">Add the building&apos;s charges included in rent</span>
          <span className="block text-muted-foreground">Charges set to &quot;Included in rent&quot; in Collection → Building charges are added as extra lines, for example security or maintenance.</span>
        </span>
      </label>
      <AgreementForm
        settings={settings}
        submitLabel="Create draft"
        onSubmit={async (body) => {
          const r = await run<RentAgreement>(addRentAgreement({ ...body, includeBuildingCharges: withBuildingCharges }), 'Agreement created');
          if (r.ok) router.push(r.data?.id ? `/rent/agreements/${r.data.id}` : '/rent');
          return r.ok;
        }}
      />
    </div>
  );
}

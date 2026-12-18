'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { collectionApi, expenseApi, lookups } from '@/lib/finance/api';
import { loc } from '@/lib/finance/http';
import { usePermissions } from '@/components/finance/permissions';
import type { BillingMode, BuildingCharge, CalcType, ChargeType, ExpenseCategory, ExpenseVendor, PayerType } from '@/lib/finance/types';
import { ActionDialog, BILLING_MODE_LABEL, BuildingSelect, CALC_TYPE_LABEL, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Panel, TableSkeleton, amt, attempt, humanize, useQuery, usePaged } from '@/components/finance/ui';

export default function BuildingChargesPage() {
  const { can, domainWide } = usePermissions();
  const [buildingId, setBuildingId] = useState(lookups.buildings[0]?.id ?? '');
  const { data, setData, loading } = useQuery(() => (buildingId ? collectionApi.listCharges({ buildingId }) : Promise.resolve([])), [buildingId]);
  const { data: categories } = useQuery(() => expenseApi.listCategories());
  const { data: vendors } = useQuery(() => expenseApi.listVendors());
  const [catFilter, setCatFilter] = useState('');
  const [editing, setEditing] = useState<BuildingCharge | null | undefined>(undefined);
  const [deleting, setDeleting] = useState<BuildingCharge | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [ovOpen, setOvOpen] = useState(false);

  const buildingCharges = data ?? [];
  const chargeKey = buildingCharges.map((c) => `${c.id}:${c.status}:${c.rate}:${c.calcType}`).join(',');
  const charges = buildingCharges.filter((c) => !catFilter || c.expenseCategoryId === catFilter);
  // the per-unit amounts come from the server (charge/preview), so overrides and occupancy match what gets billed
  const matrixCharges = buildingCharges.filter((c) => c.status === 'ACTIVE' && c.billingMode !== 'THIRD_PARTY' && c.calcType !== 'COST_RECOVERY');
  const { data: previews, reload: reloadPreviews } = useQuery(
    () => Promise.all(matrixCharges.map((c) => collectionApi.previewCharge(c.id).then((p) => ({ chargeId: c.id, rows: p.rows })))),
    [chargeKey]
  );
  const { data: overrides, reload: reloadOverrides } = useQuery(
    () => collectionApi.listOverrides(buildingCharges.filter((c) => c.billingMode !== 'THIRD_PARTY').map((c) => c.id)),
    [chargeKey]
  );
  const unitRowsAll = useMemo(() => {
    const m = new Map<string, { id: string; unit: string; area: number; isOccupied: boolean; cells: Record<string, { amount: number | null; percent: number | null; isExempt: boolean; overridden: boolean; payer: string }> }>();
    for (const p of previews ?? [])
      for (const r of p.rows) {
        const row = m.get(r.propertyId) ?? { id: r.propertyId, unit: r.unit || loc(r.name as never) || lookups.unitLabel(r.propertyId), area: r.area, isOccupied: r.isOccupied, cells: {} };
        row.cells[p.chargeId] = r;
        m.set(r.propertyId, row);
      }
    return [...m.values()].sort((a, b) => a.unit.localeCompare(b.unit, undefined, { numeric: true }));
  }, [previews]);
  const bOverrides = overrides ?? [];
  const { pageRows: chargeRows, pager: chargePager } = usePaged(charges);
  const { pageRows: unitRows, pager: unitPager } = usePaged(unitRowsAll);
  const { pageRows: overrideRows, pager: overridePager } = usePaged(bOverrides);
  const canEdit = can('COLLECTION_CHARGE', 'UPDATE') && domainWide;
  const refreshDerived = () => {
    reloadPreviews();
    reloadOverrides();
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        title="Building charges"
        subtitle="What each building collects on top of rent, how it is billed and who pays"
        actions={
          <>
            <BuildingSelect value={buildingId} onChange={(v) => v && setBuildingId(v)} placeholder="Select building" />
            {canEdit && buildingCharges.some((c) => c.billingMode === 'INCLUDED_IN_RENT') && (
              <Button variant="outline" onClick={() => setApplyOpen(true)} title="Bring active rent agreements in step with the included-in-rent charges">
                <RefreshCw className="h-4 w-4 mr-1" /> Apply to rent
              </Button>
            )}
            {can('COLLECTION_CHARGE', 'CREATE') && domainWide && (
              <Button className="bg-emerald-600 hover:bg-emerald-700" disabled={!buildingId} onClick={() => setEditing(null)}>
                <Plus className="h-4 w-4 mr-1" /> Add charge
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        {(['INCLUDED_IN_RENT', 'SEPARATE_INVOICE', 'THIRD_PARTY'] as BillingMode[]).map((m) => {
          const list = buildingCharges.filter((c) => c.billingMode === m && c.status === 'ACTIVE');
          return (
            <div key={m} className="rounded-xl bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <FinBadge status={m} />
                <span className="text-2xl font-bold">{list.length}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {m === 'INCLUDED_IN_RENT' && 'Added as a line on the tenant’s rent invoice.'}
                {m === 'SEPARATE_INVOICE' && 'Billed on its own invoice to the tenant or landlord.'}
                {m === 'THIRD_PARTY' && 'Paid directly to the provider. Tracked only.'}
              </p>
              <p className="mt-1 text-sm font-medium">{list.map((c) => c.name).join(', ') || '—'}</p>
            </div>
          );
        })}
      </div>

      <Panel
        title="Charges"
        actions={<NativeSelect value={catFilter} onChange={setCatFilter} options={(categories ?? []).map((c) => ({ value: c.id, label: c.name }))} placeholder="All categories" className="w-48" />}
      >
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Charge</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Invoice</TableHead>
              <TableHead>Paid by</TableHead>
              <TableHead>Calculation</TableHead>
              <TableHead className="text-right">Rate</TableHead>
              <TableHead>VAT</TableHead>
              <TableHead>Cycle</TableHead>
              <TableHead>Vacant unit</TableHead>
              <TableHead>Status</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableSkeleton cols={11} />
            ) : charges.length === 0 ? (
              <EmptyRow cols={11} text="No charges set up for this building yet." />
            ) : (
              chargeRows.map((c) => (
                <TableRow key={c.id} className={c.status === 'INACTIVE' ? 'opacity-60' : ''}>
                  <TableCell>
                    <span className="font-medium">{c.name}</span>
                    {c.notes && <div className="text-xs text-muted-foreground">{c.notes}</div>}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">{lookups.categoryName(c.expenseCategoryId)}</span>
                  </TableCell>
                  <TableCell>
                    <FinBadge status={c.billingMode} />
                    {c.thirdPartyVendorId && <div className="text-xs text-muted-foreground mt-0.5">{lookups.vendorName(c.thirdPartyVendorId)}</div>}
                  </TableCell>
                  <TableCell>
                    <FinBadge status={c.payerType} />
                  </TableCell>
                  <TableCell>{CALC_TYPE_LABEL[c.calcType]}</TableCell>
                  <TableCell className="text-right tabular-nums">
                    {c.billingMode === 'THIRD_PARTY' ? '—' : c.calcType === 'COST_RECOVERY' ? `cost +${c.markupPercent ?? 0}%` : c.calcType === 'PERCENT_OF_RENT' ? `${c.percent}%` : c.calcType === 'PER_AREA' ? `${amt(c.rate)} / sq ft` : amt(c.rate)}
                  </TableCell>
                  <TableCell>{c.isTaxable ? `${c.taxPercent}%` : 'No'}</TableCell>
                  <TableCell>{humanize(c.billingCycle)}</TableCell>
                  <TableCell>{c.payerType === 'TENANT' ? humanize(c.vacantPayerType) : '—'}</TableCell>
                  <TableCell>
                    <FinBadge status={c.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {canEdit && (
                        <Button size="icon" variant="ghost" onClick={() => setEditing(c)} aria-label="Edit" title="Edit">
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      {can('COLLECTION_CHARGE', 'DELETE') && domainWide && (
                        <Button size="icon" variant="ghost" className="text-red-600" onClick={() => setDeleting(c)} aria-label="Delete" title="Delete">
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {chargePager}
      </Panel>

      <Panel title="What each unit pays per cycle (before VAT)">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Unit</TableHead>
              <TableHead className="text-right">Area</TableHead>
              <TableHead>Occupancy</TableHead>
              {matrixCharges.map((c) => (
                <TableHead key={c.id} className="text-right">
                  {c.name}
                  <div className="text-[10px] font-normal text-muted-foreground">{c.payerType.toLowerCase()}</div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {!previews ? (
              <TableSkeleton cols={3 + matrixCharges.length} />
            ) : unitRowsAll.length === 0 ? (
              <EmptyRow cols={3 + matrixCharges.length} text={matrixCharges.length ? 'No active units in this building.' : 'No active charges billed per unit.'} />
            ) : (
              unitRows.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.unit}</TableCell>
                  <TableCell className="text-right tabular-nums">{u.area || '—'}</TableCell>
                  <TableCell>{u.isOccupied ? 'Occupied' : <span className="text-muted-foreground">Vacant</span>}</TableCell>
                  {matrixCharges.map((c) => {
                    const v = u.cells[c.id];
                    return (
                      <TableCell key={c.id} className={`text-right tabular-nums ${v?.overridden ? 'text-amber-700 font-medium' : ''}`} title={v ? `Paid by ${v.payer.toLowerCase()}` : undefined}>
                        {!v ? '—' : v.isExempt ? 'Exempt' : v.payer === 'NONE' ? '—' : v.percent != null ? `${v.percent}% of rent` : v.amount == null ? '—' : amt(v.amount)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {unitPager}
        <p className="mt-2 text-xs text-muted-foreground">Amounts in amber come from a unit override. Hover a cell to see who pays.</p>
      </Panel>

      <Panel
        title="Unit overrides"
        actions={
          canEdit && (
            <Button size="sm" variant="outline" onClick={() => setOvOpen(true)}>
              <Plus className="h-4 w-4 mr-1" /> Add override
            </Button>
          )
        }
      >
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Unit</TableHead>
              <TableHead>Charge</TableHead>
              <TableHead>Override</TableHead>
              <TableHead>Note</TableHead>
              <TableHead />
            </TableRow>
          </TableHeader>
          <TableBody>
            {bOverrides.length === 0 ? (
              <EmptyRow cols={5} text="No unit-level exceptions." />
            ) : (
              overrideRows.map((o) => (
                <TableRow key={o.id}>
                  <TableCell className="font-medium">{unitRowsAll.find((u) => u.id === o.propertyId)?.unit ?? lookups.unitLabel(o.propertyId)}</TableCell>
                  <TableCell>{buildingCharges.find((c) => c.id === o.buildingChargeId)?.name}</TableCell>
                  <TableCell>{o.isExempt ? 'Exempt' : o.fixedAmount != null ? `Fixed ${amt(o.fixedAmount)}` : o.rate != null ? `Rate ${amt(o.rate)}` : o.payerType ? `Paid by ${o.payerType.toLowerCase()}` : '—'}</TableCell>
                  <TableCell className="text-muted-foreground">{o.note ?? ''}</TableCell>
                  <TableCell>
                    {canEdit && (
                      <Button
                        size="icon"
                        variant="ghost"
                        onClick={async () => {
                          const ok = await attempt(() => collectionApi.upsertOverride({ buildingChargeId: o.buildingChargeId, propertyId: o.propertyId, remove: true }), 'Override removed');
                          if (ok !== false) refreshDerived();
                        }} aria-label="Delete" title="Delete">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {overridePager}
      </Panel>

      <ChargeDialog
        open={editing !== undefined}
        onOpenChange={(o) => !o && setEditing(undefined)}
        initial={editing ?? null}
        buildingId={buildingId}
        categories={categories ?? []}
        vendors={vendors ?? []}
        onSaved={(c) => setData((d) => (d?.some((x) => x.id === c.id) ? d.map((x) => (x.id === c.id ? c : x)) : [...(d ?? []), c]))}
      />
      <ActionDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? 'charge'}`}
        description="Removes the charge from this building. Invoices already issued keep their lines. If it was included in rent, apply to rent afterwards."
        destructive
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!deleting) return;
          const ok = await attempt(() => collectionApi.deleteCharge(deleting.id), 'Charge deleted');
          if (ok === false) return false;
          setData((d) => (d ?? []).filter((x) => x.id !== deleting.id));
        }}
      />
      <ActionDialog
        open={applyOpen}
        onOpenChange={setApplyOpen}
        title="Apply charges to rent agreements"
        description={`Brings every active rent agreement in ${lookups.buildingName(buildingId)} in step with its included-in-rent charges from the 1st of next month. Lines already billed keep their history.`}
        confirmLabel="Apply"
        onConfirm={async () => {
          const r = await attempt(() => collectionApi.applyToRent(buildingId));
          if (r === false) return false;
          const t = r as { agreements?: number; created?: number; updated?: number; ended?: number };
          toast.success(`${t.agreements ?? 0} agreement(s) checked: ${t.created ?? 0} line(s) added, ${t.updated ?? 0} updated, ${t.ended ?? 0} ended`);
        }}
      />
      <OverrideDialog
        open={ovOpen}
        onOpenChange={setOvOpen}
        charges={buildingCharges.filter((c) => c.billingMode !== 'THIRD_PARTY')}
        units={unitRowsAll.map((u) => ({ id: u.id, name: u.unit }))}
        onSaved={refreshDerived}
      />
    </div>
  );
}

function ChargeDialog({
  open,
  onOpenChange,
  initial,
  buildingId,
  categories,
  vendors,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial: BuildingCharge | null;
  buildingId: string;
  categories: ExpenseCategory[];
  vendors: ExpenseVendor[];
  onSaved: (c: BuildingCharge) => void;
}) {
  const blank = { name: '', expenseCategoryId: '', chargeType: 'SERVICE_CHARGE', billingMode: 'SEPARATE_INVOICE', payerType: 'LANDLORD', calcType: 'FIXED_PER_UNIT', rate: '', percent: '', markupPercent: '0', vacantPayerType: 'LANDLORD', billingCycle: 'MONTHLY', isTaxable: true, taxPercent: '5', thirdPartyVendorId: '', effectiveFrom: lookups.today, effectiveTo: '', notes: '', active: true };
  const [f, setF] = useState(blank);
  useEffect(() => {
    if (!open) return;
    setF(
      initial
        ? {
            name: initial.name,
            expenseCategoryId: initial.expenseCategoryId,
            chargeType: initial.chargeType,
            billingMode: initial.billingMode,
            payerType: initial.payerType,
            calcType: initial.calcType,
            rate: String(initial.rate),
            percent: String(initial.percent ?? ''),
            markupPercent: String(initial.markupPercent ?? 0),
            vacantPayerType: initial.vacantPayerType,
            billingCycle: initial.billingCycle,
            isTaxable: initial.isTaxable,
            taxPercent: String(initial.taxPercent),
            thirdPartyVendorId: initial.thirdPartyVendorId ?? '',
            effectiveFrom: initial.effectiveFrom,
            effectiveTo: initial.effectiveTo ?? '',
            notes: initial.notes ?? '',
            active: initial.status === 'ACTIVE',
          }
        : blank
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial]);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const third = f.billingMode === 'THIRD_PARTY';
  // percent-of-rent charges inside the rent invoice can only be paid by the tenant (INCLUDED_IN_RENT_TENANT_ONLY)
  const tenantOnly = f.billingMode === 'INCLUDED_IN_RENT' && f.calcType === 'PERCENT_OF_RENT';
  const calcOptions = useMemo(() => Object.entries(CALC_TYPE_LABEL).filter(([k]) => f.billingMode === 'SEPARATE_INVOICE' || k !== 'COST_RECOVERY').map(([value, label]) => ({ value, label })), [f.billingMode]);

  return (
    <ActionDialog
      wide
      open={open}
      onOpenChange={onOpenChange}
      title={initial ? `Edit ${initial.name}` : `New charge · ${lookups.buildingName(buildingId)}`}
      confirmLabel="Save"
      onConfirm={async () => {
        if (!f.name.trim() || !f.expenseCategoryId) {
          toast.error(!f.name.trim() && !f.expenseCategoryId ? 'Name and category are required' : !f.name.trim() ? 'Name is required' : 'Category is required');
          return false;
        }
        if (f.name.trim().length > 100) {
          toast.error('Name must be 100 characters or fewer');
          return false;
        }
        const nums: [string, string][] = [['Amount', f.rate], ['% of monthly rent', f.percent], ['Markup %', f.markupPercent], ['VAT %', f.taxPercent]];
        for (const [label, v] of nums) {
          if (v !== '' && v != null && (!Number.isFinite(Number(v)) || Number(v) < 0)) {
            toast.error(`${label} cannot be negative`);
            return false;
          }
        }
        if (Number(f.taxPercent || 0) > 100 || Number(f.percent || 0) > 100) {
          toast.error('Percentages cannot be above 100');
          return false;
        }
        const saved = await attempt(
          () =>
            collectionApi.saveCharge({
              id: initial?.id,
              buildingId: initial?.buildingId ?? buildingId,
              expenseCategoryId: f.expenseCategoryId,
              chargeType: f.chargeType as ChargeType,
              name: { en: f.name },
              calcType: (third ? 'FIXED_PER_UNIT' : f.calcType) as CalcType,
              rate: Number(f.rate || 0),
              percent: f.calcType === 'PERCENT_OF_RENT' ? Number(f.percent || 0) : null,
              markupPercent: f.calcType === 'COST_RECOVERY' ? Number(f.markupPercent || 0) : null,
              billingMode: f.billingMode as BillingMode,
              payerType: (tenantOnly ? 'TENANT' : f.payerType) as PayerType,
              vacantPayerType: f.vacantPayerType as BuildingCharge['vacantPayerType'],
              billingCycle: f.billingCycle as BuildingCharge['billingCycle'],
              isTaxable: f.isTaxable,
              taxPercent: f.isTaxable ? Number(f.taxPercent || 0) : 0,
              thirdPartyVendorId: third ? f.thirdPartyVendorId || null : null,
              effectiveFrom: f.effectiveFrom,
              effectiveTo: f.effectiveTo || null,
              notes: f.notes || undefined,
              status: f.active ? 'ACTIVE' : 'INACTIVE',
            }),
          'Charge saved'
        );
        if (!saved) return false;
        if (saved.billingMode !== f.billingMode) toast.info('Saved as a separate invoice charge billed to the landlord, because a landlord-paid charge cannot go on the tenant’s rent invoice.');
        onSaved(saved);
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Name" required>
          <Input value={f.name} maxLength={100} onChange={(e) => set('name')(e.target.value)} placeholder="e.g. Security" />
        </Field>
        <Field label="Category" required hint="Expense category: links what you collect to what the building spends">
          <NativeSelect
            value={f.expenseCategoryId}
            onChange={(v) => {
              const c = categories.find((x) => x.id === v);
              setF((x) => ({ ...x, expenseCategoryId: v, name: x.name || c?.name || '', payerType: c?.defaultPayerType === 'TENANT' || c?.defaultPayerType === 'LANDLORD' ? c.defaultPayerType : x.payerType }));
            }}
            options={categories.filter((c) => c.status === 'ACTIVE' || c.id === f.expenseCategoryId).map((c) => ({ value: c.id, label: c.name }))}
            placeholder="Select"
          />
        </Field>
        <Field label="Charge type">
          <NativeSelect value={f.chargeType} onChange={set('chargeType')} options={['SERVICE_CHARGE', 'TAX', 'PARKING', 'UTILITY', 'AMENITY', 'OTHER']} />
        </Field>
        <Field label="How it is billed (Invoice)">
          <NativeSelect value={f.billingMode} onChange={set('billingMode')} options={Object.entries(BILLING_MODE_LABEL).map(([value, label]) => ({ value, label }))} />
        </Field>
        <Field
          label="Paid by"
          hint={tenantOnly ? 'Percent-of-rent charges inside the rent invoice are paid by the tenant' : f.billingMode === 'INCLUDED_IN_RENT' && f.payerType === 'LANDLORD' ? 'Will be saved as a separate invoice billed to the landlord' : undefined}
        >
          <NativeSelect value={tenantOnly ? 'TENANT' : f.payerType} disabled={tenantOnly} onChange={set('payerType')} options={['TENANT', 'LANDLORD']} />
        </Field>
        {third ? (
          <Field label="Provider">
            <NativeSelect value={f.thirdPartyVendorId} onChange={set('thirdPartyVendorId')} options={vendors.map((v) => ({ value: v.id, label: v.name }))} placeholder="Select" />
          </Field>
        ) : (
          <Field label="Billing cycle">
            <NativeSelect value={f.billingCycle} onChange={set('billingCycle')} options={['MONTHLY', 'QUARTERLY', 'HALF_YEARLY', 'YEARLY']} />
          </Field>
        )}
        {!third && (
          <>
            <Field label="Calculation">
              <NativeSelect value={f.calcType} onChange={set('calcType')} options={calcOptions} />
            </Field>
            {f.calcType === 'PERCENT_OF_RENT' ? (
              <Field label="% of monthly rent">
                <Input type="number" min={0} max={100} value={f.percent} onChange={(e) => set('percent')(e.target.value)} />
              </Field>
            ) : f.calcType === 'COST_RECOVERY' ? (
              <Field label="Markup %" hint="0 = pure pass-through of the unit's share of supplier cost">
                <Input type="number" min={0} value={f.markupPercent} onChange={(e) => set('markupPercent')(e.target.value)} />
              </Field>
            ) : (
              <Field label={f.calcType === 'PER_AREA' ? 'Rate per sq ft (AED)' : 'Amount per unit (AED)'}>
                <Input type="number" min={0} value={f.rate} onChange={(e) => set('rate')(e.target.value)} />
              </Field>
            )}
            {f.payerType === 'TENANT' && f.billingMode === 'SEPARATE_INVOICE' && (
              <Field label="When the unit is vacant">
                <NativeSelect value={f.vacantPayerType} onChange={set('vacantPayerType')} options={[{ value: 'LANDLORD', label: 'Bill the landlord' }, { value: 'DOMAIN', label: 'Absorb (domain pays)' }, { value: 'NONE', label: 'Skip' }]} />
              </Field>
            )}
          </>
        )}
        <Field label="Effective from">
          <Input type="date" value={f.effectiveFrom} onChange={(e) => set('effectiveFrom')(e.target.value)} />
        </Field>
        <Field label="Effective to (optional)">
          <Input type="date" value={f.effectiveTo} onChange={(e) => set('effectiveTo')(e.target.value)} />
        </Field>
        {!third && (
          <Field label="VAT %">
            <Input type="number" min={0} max={100} disabled={!f.isTaxable} value={f.taxPercent} onChange={(e) => set('taxPercent')(e.target.value)} />
          </Field>
        )}
      </div>
      <div className="flex flex-wrap gap-6">
        {!third && (
          <Label className="flex items-center gap-2">
            <Switch checked={f.isTaxable} onCheckedChange={(c) => setF((x) => ({ ...x, isTaxable: c }))} /> Taxable
          </Label>
        )}
        {initial && (
          <Label className="flex items-center gap-2">
            <Switch checked={f.active} onCheckedChange={(c) => setF((x) => ({ ...x, active: c }))} /> Active
          </Label>
        )}
      </div>
      <Field label="Notes">
        <Input value={f.notes} onChange={(e) => set('notes')(e.target.value)} />
      </Field>
    </ActionDialog>
  );
}

function OverrideDialog({ open, onOpenChange, charges, units, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; charges: BuildingCharge[]; units: { id: string; name: string }[]; onSaved: () => void }) {
  const [f, setF] = useState({ chargeId: '', propertyId: '', kind: 'EXEMPT', value: '', note: '' });
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset the form each time the dialog opens
    if (open) setF({ chargeId: '', propertyId: '', kind: 'EXEMPT', value: '', note: '' });
  }, [open]);
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Unit override"
      description="Exempt a unit, give it a different rate or amount, or change who pays. Saving replaces any override the unit already has for that charge."
      confirmLabel="Save"
      onConfirm={async () => {
        if (!f.chargeId || !f.propertyId) {
          toast.error('Choose a charge and a unit');
          return false;
        }
        const payer = f.kind === 'TENANT' || f.kind === 'LANDLORD' ? f.kind : null;
        const ok = await attempt(
          () =>
            collectionApi.upsertOverride({
              buildingChargeId: f.chargeId,
              propertyId: f.propertyId,
              isExempt: f.kind === 'EXEMPT',
              rate: f.kind === 'RATE' ? Number(f.value) : null,
              fixedAmount: f.kind === 'FIXED' ? Number(f.value) : null,
              payerType: payer,
              notes: f.note || undefined,
            }),
          'Override saved'
        );
        if (ok === false) return false;
        onSaved();
      }}
    >
      <Field label="Charge">
        <NativeSelect value={f.chargeId} onChange={(v) => setF({ ...f, chargeId: v })} options={charges.map((c) => ({ value: c.id, label: c.name }))} placeholder="Select" />
      </Field>
      <Field label="Unit">
        <NativeSelect value={f.propertyId} onChange={(v) => setF({ ...f, propertyId: v })} options={units.map((u) => ({ value: u.id, label: u.name }))} placeholder="Select" />
      </Field>
      <Field label="Override">
        <NativeSelect value={f.kind} onChange={(v) => setF({ ...f, kind: v })} options={[
            { value: 'EXEMPT', label: 'Exempt' },
            { value: 'RATE', label: 'Different rate' },
            { value: 'FIXED', label: 'Fixed amount' },
            { value: 'TENANT', label: 'Paid by the tenant' },
            { value: 'LANDLORD', label: 'Paid by the landlord' },
          ]} />
      </Field>
      {(f.kind === 'RATE' || f.kind === 'FIXED') && (
        <Field label={f.kind === 'RATE' ? 'Rate' : 'Amount (AED)'}>
          <Input type="number" value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} />
        </Field>
      )}
      <Field label="Note">
        <Input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
      </Field>
    </ActionDialog>
  );
}

'use client';

import { useEffect, useMemo, useState } from 'react';
import { Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { collectionApi, expenseApi, lookups } from '@/lib/finance/api';
import type { BillingMode, BuildingCharge, CalcType, ChargeOverride, ChargeType, CollectionCategory, ExpenseCategory, ExpenseVendor, PayerType } from '@/lib/finance/types';
import { ActionDialog, BILLING_MODE_LABEL, CALC_TYPE_LABEL, EmptyRow, Field, FinBadge, NativeSelect, PageHeader, Panel, TableSkeleton, amt, humanize, newId, useQuery, usePaged } from '@/components/finance/ui';

export default function BuildingChargesPage() {
  const { data, setData, loading } = useQuery(() => collectionApi.listCharges());
  const { data: overrides, setData: setOverrides } = useQuery(() => collectionApi.listOverrides());
  const { data: categories } = useQuery(() => expenseApi.listCategories());
  const { data: colCategories } = useQuery(() => collectionApi.listCategories());
  const [catFilter, setCatFilter] = useState('');
  const { data: vendors } = useQuery(() => expenseApi.listVendors());
  const [buildingId, setBuildingId] = useState(lookups.buildings[0].id);
  const [editing, setEditing] = useState<BuildingCharge | null | undefined>(undefined);
  const [applyFor, setApplyFor] = useState<BuildingCharge | null>(null);
  const [ovOpen, setOvOpen] = useState(false);

  const buildingCharges = (data ?? []).filter((c) => c.buildingId === buildingId);
  const charges = buildingCharges.filter((c) => !catFilter || c.collectionCategoryId === catFilter);
  const units = lookups.unitsOf(buildingId);
  const activeCharges = buildingCharges.filter((c) => c.status === 'ACTIVE' && c.billingMode !== 'THIRD_PARTY' && c.calcType !== 'COST_RECOVERY');
  const bOverrides = (overrides ?? []).filter((o) => buildingCharges.some((c) => c.id === o.buildingChargeId));
  const { pageRows: chargeRows, pager: chargePager } = usePaged(charges);
  const { pageRows: unitRows, pager: unitPager } = usePaged(units);
  const { pageRows: overrideRows, pager: overridePager } = usePaged(bOverrides);

  return (
    <div className="space-y-6 p-6">
      <PageHeader
        title="Building charges"
        subtitle="What each building collects on top of rent, how it is billed and who pays"
        actions={
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setEditing(null)}>
            <Plus className="h-4 w-4 mr-1" /> Add charge
          </Button>
        }
      />
      <Tabs value={buildingId} onValueChange={setBuildingId}>
        <TabsList>
          {lookups.buildings.map((b) => (
            <TabsTrigger key={b.id} value={b.id}>
              {b.name}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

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
        actions={
          <NativeSelect value={catFilter} onChange={setCatFilter} options={(colCategories ?? []).filter((c) => !c.billedElsewhere).map((c) => ({ value: c.id, label: c.name }))} placeholder="All categories" className="w-48" />
        }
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
                    {c.expenseCategoryId && <div className="text-xs text-muted-foreground">Recovers {lookups.categoryName(c.expenseCategoryId).toLowerCase()} cost</div>}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700">{lookups.collectionCategoryName(c.collectionCategoryId)}</span>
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
                      {c.billingMode === 'INCLUDED_IN_RENT' && c.status === 'ACTIVE' && (
                        <Button size="icon" variant="ghost" title="Apply to active agreements" onClick={() => setApplyFor(c)}>
                          <RefreshCw className="h-4 w-4" />
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" onClick={() => setEditing(c)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {chargePager}
      </Panel>

      <Panel title="What each unit pays per month (before VAT)">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Unit</TableHead>
              <TableHead className="text-right">Area</TableHead>
              <TableHead>Occupancy</TableHead>
              {activeCharges.map((c) => (
                <TableHead key={c.id} className="text-right">
                  {c.name}
                  <div className="text-[10px] font-normal text-muted-foreground">{c.payerType.toLowerCase()}</div>
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {unitRows.map((u) => (
              <TableRow key={u.id}>
                <TableCell className="font-medium">{u.name}</TableCell>
                <TableCell className="text-right tabular-nums">{u.area}</TableCell>
                <TableCell>{u.tenantId ? lookups.personName(u.tenantId) : <span className="text-muted-foreground">Vacant</span>}</TableCell>
                {activeCharges.map((c) => {
                  const v = collectionApi.chargeAmountForUnit(c, u.id);
                  const ov = bOverrides.find((o) => o.buildingChargeId === c.id && o.propertyId === u.id);
                  const skipped = c.payerType === 'TENANT' && !u.tenantId && c.vacantPayerType === 'NONE';
                  return (
                    <TableCell key={c.id} className={`text-right tabular-nums ${ov ? 'text-amber-700 font-medium' : ''}`}>
                      {v == null ? 'Exempt' : skipped ? '—' : amt(v)}
                    </TableCell>
                  );
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {unitPager}
        <p className="mt-2 text-xs text-muted-foreground">Amounts in amber come from a unit override.</p>
      </Panel>

      <Panel
        title="Unit overrides"
        actions={
          <Button size="sm" variant="outline" onClick={() => setOvOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add override
          </Button>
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
                  <TableCell className="font-medium">{lookups.unitLabel(o.propertyId)}</TableCell>
                  <TableCell>{charges.find((c) => c.id === o.buildingChargeId)?.name}</TableCell>
                  <TableCell>{o.isExempt ? 'Exempt' : o.fixedAmount != null ? `Fixed ${amt(o.fixedAmount)}` : o.rate != null ? `Rate ${amt(o.rate)}` : o.payerType ? `Paid by ${o.payerType.toLowerCase()}` : '—'}</TableCell>
                  <TableCell className="text-muted-foreground">{o.note ?? ''}</TableCell>
                  <TableCell>
                    <Button size="icon" variant="ghost" onClick={() => setOverrides((d) => (d ?? []).filter((x) => x.id !== o.id))}>
                      <Trash2 className="h-4 w-4" />
                    </Button>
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
        colCategories={colCategories ?? []}
        vendors={vendors ?? []}
        onSaved={(c) => setData((d) => (d?.some((x) => x.id === c.id) ? d.map((x) => (x.id === c.id ? c : x)) : [...(d ?? []), c]))}
      />
      <ActionDialog
        open={!!applyFor}
        onOpenChange={(o) => !o && setApplyFor(null)}
        title={`Apply ${applyFor?.name ?? ''} to active agreements`}
        description={`Updates the ${applyFor?.name} line on every active rent agreement in ${lookups.buildingName(buildingId)} from the next billing period. New agreements always pick up the current rate.`}
        confirmLabel="Apply"
        onConfirm={() => {
          toast.success(`${units.filter((u) => u.tenantId).length} agreement(s) updated from next period`);
        }}
      />
      <OverrideDialog open={ovOpen} onOpenChange={setOvOpen} charges={charges.filter((c) => c.billingMode !== 'THIRD_PARTY')} buildingId={buildingId} onSaved={(o) => setOverrides((d) => [...(d ?? []), o])} />
    </div>
  );
}

function ChargeDialog({
  open,
  onOpenChange,
  initial,
  buildingId,
  categories,
  colCategories,
  vendors,
  onSaved,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  initial: BuildingCharge | null;
  buildingId: string;
  categories: ExpenseCategory[];
  colCategories: CollectionCategory[];
  vendors: ExpenseVendor[];
  onSaved: (c: BuildingCharge) => void;
}) {
  const blank = { name: '', collectionCategoryId: '', expenseCategoryId: '', chargeType: 'SERVICE_CHARGE', billingMode: 'SEPARATE_INVOICE', payerType: 'LANDLORD', calcType: 'FIXED_PER_UNIT', rate: '', percent: '', markupPercent: '0', vacantPayerType: 'LANDLORD', billingCycle: 'MONTHLY', isTaxable: true, taxPercent: '5', thirdPartyVendorId: '', effectiveFrom: lookups.today, effectiveTo: '', active: true };
  const [f, setF] = useState(blank);
  useEffect(() => {
    if (!open) return;
    setF(
      initial
        ? {
            name: initial.name,
            collectionCategoryId: initial.collectionCategoryId,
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
            active: initial.status === 'ACTIVE',
          }
        : blank
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial]);
  const set = (k: keyof typeof f) => (v: string) => setF((x) => ({ ...x, [k]: v }));
  const third = f.billingMode === 'THIRD_PARTY';
  const calcOptions = useMemo(() => Object.entries(CALC_TYPE_LABEL).filter(([k]) => f.billingMode === 'SEPARATE_INVOICE' || k !== 'COST_RECOVERY').map(([value, label]) => ({ value, label })), [f.billingMode]);

  return (
    <ActionDialog
      wide
      open={open}
      onOpenChange={onOpenChange}
      title={initial ? `Edit ${initial.name}` : `New charge · ${lookups.buildingName(buildingId)}`}
      confirmLabel="Save"
      onConfirm={() => {
        if (!f.name || !f.collectionCategoryId) {
          toast.error('Name and category are required');
          return false;
        }
        onSaved({
          id: initial?.id ?? newId('bc'),
          buildingId: initial?.buildingId ?? buildingId,
          collectionCategoryId: f.collectionCategoryId,
          expenseCategoryId: f.expenseCategoryId,
          chargeType: f.chargeType as ChargeType,
          name: f.name,
          calcType: (third ? 'FIXED_PER_UNIT' : f.calcType) as CalcType,
          rate: Number(f.rate || 0),
          percent: f.calcType === 'PERCENT_OF_RENT' ? Number(f.percent || 0) : null,
          markupPercent: f.calcType === 'COST_RECOVERY' ? Number(f.markupPercent || 0) : null,
          billingMode: f.billingMode as BillingMode,
          payerType: f.payerType as PayerType,
          vacantPayerType: f.vacantPayerType as BuildingCharge['vacantPayerType'],
          billingCycle: f.billingCycle as BuildingCharge['billingCycle'],
          isTaxable: f.isTaxable,
          taxPercent: f.isTaxable ? Number(f.taxPercent || 0) : 0,
          thirdPartyVendorId: third ? f.thirdPartyVendorId || null : null,
          effectiveFrom: f.effectiveFrom,
          effectiveTo: f.effectiveTo || null,
          status: f.active ? 'ACTIVE' : 'INACTIVE',
        });
        toast.success('Charge saved');
      }}
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field label="Name">
          <Input value={f.name} onChange={(e) => set('name')(e.target.value)} placeholder="e.g. Security" />
        </Field>
        <Field label="Collection category">
          <NativeSelect
            value={f.collectionCategoryId}
            onChange={(v) => {
              const c = colCategories.find((x) => x.id === v);
              const typeFor: Record<string, string> = { SERVICE_CHARGE: 'SERVICE_CHARGE', TAX: 'TAX', PARKING: 'PARKING', UTILITY: 'UTILITY', AMENITY: 'AMENITY' };
              setF((x) => ({
                ...x,
                collectionCategoryId: v,
                name: x.name || c?.name || '',
                payerType: c?.defaultPayerType ?? x.payerType,
                chargeType: c ? typeFor[c.group] ?? 'OTHER' : x.chargeType,
                expenseCategoryId: c?.linkedExpenseCategoryId ?? x.expenseCategoryId,
              }));
            }}
            options={colCategories.filter((c) => !c.billedElsewhere && c.status === 'ACTIVE').map((c) => ({ value: c.id, label: c.name }))}
            placeholder="Select"
          />
        </Field>
        <Field label="Recovers expense (optional)">
          <NativeSelect value={f.expenseCategoryId} onChange={set('expenseCategoryId')} options={categories.map((c) => ({ value: c.id, label: c.name }))} placeholder="None" />
        </Field>
        <Field label="Charge type">
          <NativeSelect value={f.chargeType} onChange={set('chargeType')} options={['SERVICE_CHARGE', 'TAX', 'PARKING', 'UTILITY', 'AMENITY', 'OTHER']} />
        </Field>
        <Field label="How it is billed (Invoice)">
          <NativeSelect value={f.billingMode} onChange={set('billingMode')} options={Object.entries(BILLING_MODE_LABEL).map(([value, label]) => ({ value, label }))} />
        </Field>
        <Field label="Paid by" hint={f.billingMode === 'INCLUDED_IN_RENT' ? 'Included-in-rent charges are always paid by the tenant' : undefined}>
          <NativeSelect value={f.billingMode === 'INCLUDED_IN_RENT' ? 'TENANT' : f.payerType} disabled={f.billingMode === 'INCLUDED_IN_RENT'} onChange={set('payerType')} options={['TENANT', 'LANDLORD']} />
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
                <Input type="number" value={f.percent} onChange={(e) => set('percent')(e.target.value)} />
              </Field>
            ) : f.calcType === 'COST_RECOVERY' ? (
              <Field label="Markup %" hint="0 = pure pass-through of the unit's share of supplier cost">
                <Input type="number" value={f.markupPercent} onChange={(e) => set('markupPercent')(e.target.value)} />
              </Field>
            ) : (
              <Field label={f.calcType === 'PER_AREA' ? 'Rate per sq ft (AED)' : 'Amount per unit (AED)'}>
                <Input type="number" value={f.rate} onChange={(e) => set('rate')(e.target.value)} />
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
            <Input type="number" disabled={!f.isTaxable} value={f.taxPercent} onChange={(e) => set('taxPercent')(e.target.value)} />
          </Field>
        )}
      </div>
      <div className="flex flex-wrap gap-6">
        {!third && (
          <Label className="flex items-center gap-2">
            <Switch checked={f.isTaxable} onCheckedChange={(c) => setF((x) => ({ ...x, isTaxable: c }))} /> Taxable
          </Label>
        )}
        <Label className="flex items-center gap-2">
          <Switch checked={f.active} onCheckedChange={(c) => setF((x) => ({ ...x, active: c }))} /> Active
        </Label>
      </div>
    </ActionDialog>
  );
}

function OverrideDialog({ open, onOpenChange, charges, buildingId, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; charges: BuildingCharge[]; buildingId: string; onSaved: (o: ChargeOverride) => void }) {
  const [f, setF] = useState({ chargeId: '', propertyId: '', kind: 'EXEMPT', value: '', note: '' });
  useEffect(() => {
    if (open) setF({ chargeId: '', propertyId: '', kind: 'EXEMPT', value: '', note: '' });
  }, [open]);
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Unit override"
      description="Exempt a unit, or give it a different rate or amount."
      confirmLabel="Save"
      onConfirm={() => {
        if (!f.chargeId || !f.propertyId) {
          toast.error('Choose a charge and a unit');
          return false;
        }
        onSaved({
          id: newId('ov'),
          buildingChargeId: f.chargeId,
          propertyId: f.propertyId,
          isExempt: f.kind === 'EXEMPT',
          rate: f.kind === 'RATE' ? Number(f.value) : null,
          fixedAmount: f.kind === 'FIXED' ? Number(f.value) : null,
          payerType: null,
          note: f.note || undefined,
        });
        toast.success('Override saved');
      }}
    >
      <Field label="Charge">
        <NativeSelect value={f.chargeId} onChange={(v) => setF({ ...f, chargeId: v })} options={charges.map((c) => ({ value: c.id, label: c.name }))} placeholder="Select" />
      </Field>
      <Field label="Unit">
        <NativeSelect value={f.propertyId} onChange={(v) => setF({ ...f, propertyId: v })} options={lookups.unitsOf(buildingId).map((u) => ({ value: u.id, label: u.name }))} placeholder="Select" />
      </Field>
      <Field label="Override">
        <NativeSelect value={f.kind} onChange={(v) => setF({ ...f, kind: v })} options={[{ value: 'EXEMPT', label: 'Exempt' }, { value: 'RATE', label: 'Different rate' }, { value: 'FIXED', label: 'Fixed amount' }]} />
      </Field>
      {f.kind !== 'EXEMPT' && (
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

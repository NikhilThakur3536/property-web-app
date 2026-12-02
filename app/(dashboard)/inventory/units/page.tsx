'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertTriangle,
  Boxes,
  Building2,
  DoorOpen,
  LayoutTemplate,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import type { AppDispatch, RootState } from '@/redux/store';
import {
  applyTemplateToUnit,
  listInventoryTemplates,
  listUnitItems,
  removeUnitItems,
  upsertUnitItems,
  type Condition,
  type MasterItem,
} from '@/redux/actions/domain/inventory';
import { clearUnitItems } from '@/redux/slices/domain/inventorySlice';
import {
  ActionDialog,
  Field,
  NativeSelect,
  PageHeader,
  StatCard,
  StatusBadge,
  humanize,
  money,
  tr,
  useLang,
  useOptions,
  useRun,
} from '@/components/rent-inventory/shared';
import { CATEGORIES, CONDITIONS, ROOM_AREAS, groupByRoom } from '@/components/rent-inventory/inventory-components';

type Draft = {
  id?: string;
  roomArea: string;
  nameEn: string;
  nameAr: string;
  category: string;
  brand: string;
  serialNumber: string;
  quantity: string;
  replacementCost: string;
  currentCondition: Condition;
};

const toDraft = (i?: MasterItem, roomArea = 'LIVING_ROOM'): Draft => ({
  id: i?.id,
  roomArea: i?.roomArea ?? roomArea,
  nameEn: i?.itemName?.en ?? '',
  nameAr: i?.itemName?.ar ?? '',
  category: i?.category ?? 'OTHER',
  brand: i?.brand ?? '',
  serialNumber: i?.serialNumber ?? '',
  quantity: String(i?.quantity ?? 1),
  replacementCost: i?.replacementCost != null ? String(i.replacementCost) : '',
  currentCondition: (i?.currentCondition as Condition) ?? 'GOOD',
});

const ATTENTION: Condition[] = ['POOR', 'DAMAGED', 'MISSING'];

export default function UnitInventoryPage() {
  const dispatch = useDispatch<AppDispatch>();
  const run = useRun();
  const lang = useLang();
  const { unitItems, unitItemsLoading, templates } = useSelector((s: RootState) => s.inventory);
  const [buildingId, setBuildingId] = useState('');
  const [propertyId, setPropertyId] = useState('');
  const [inactive, setInactive] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toRemove, setToRemove] = useState<string[] | null>(null);
  const [applyOpen, setApplyOpen] = useState(false);
  const [templateId, setTemplateId] = useState('');
  const [mode, setMode] = useState<'MERGE' | 'REPLACE'>('MERGE');
  const buildings = useOptions('building');
  const units = useOptions('property', { buildingId: buildingId || undefined });
  const unitLabel = units.find((u) => u.value === propertyId)?.label;

  const load = useCallback(() => {
    if (propertyId) dispatch(listUnitItems({ propertyId, includeInactive: inactive }));
    else dispatch(clearUnitItems());
  }, [dispatch, propertyId, inactive]);
  useEffect(load, [load]);
  useEffect(() => {
    dispatch(listInventoryTemplates({ limit: 100 }));
  }, [dispatch]);
  useEffect(() => setSelected([]), [unitItems]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return unitItems;
    return unitItems.filter((i) =>
      [i.itemName?.en, i.itemName?.ar, i.brand, i.serialNumber, i.category, i.roomArea].some((v) => v && String(v).toLowerCase().includes(q))
    );
  }, [unitItems, search]);

  const active = unitItems.filter((i) => i.isActive !== false);
  const stats = {
    items: active.reduce((n, i) => n + Number(i.quantity ?? 1), 0),
    rooms: new Set(active.map((i) => i.roomArea)).size,
    value: active.reduce((n, i) => n + Number(i.replacementCost ?? 0) * Number(i.quantity ?? 1), 0),
    attention: active.filter((i) => ATTENTION.includes(i.currentCondition as Condition)).length,
  };

  const saveDraft = async () => {
    if (!draft) return;
    if (!draft.nameEn.trim()) {
      toast.error('Item name (English) is required');
      return false;
    }
    const qty = Number(draft.quantity || 1);
    if (!(qty >= 0)) {
      toast.error('Quantity must be 0 or more');
      return false;
    }
    const item: MasterItem = {
      ...(draft.id ? { id: draft.id } : {}),
      roomArea: draft.roomArea,
      itemName: { en: draft.nameEn.trim(), ar: draft.nameAr.trim() || draft.nameEn.trim() },
      category: draft.category,
      brand: draft.brand.trim() || undefined,
      serialNumber: draft.serialNumber.trim() || undefined,
      quantity: qty,
      replacementCost: draft.replacementCost !== '' ? Number(draft.replacementCost) : undefined,
      currentCondition: draft.currentCondition,
    };
    const r = await run(upsertUnitItems({ propertyId, items: [item] }), draft.id ? 'Item updated' : 'Item added');
    if (!r.ok) return false;
    load();
  };

  const set = (p: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...p } : d));

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <PageHeader
        title="Unit Inventory"
        subtitle="Furniture, appliances and fixtures for each unit. New checklists start from this list."
      />

      {/* ---------- unit picker ---------- */}
      <Card className="border-0 shadow-sm py-0 gap-0">
        <CardContent className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
          <Field label="Building">
            <NativeSelect
              value={buildingId}
              options={buildings}
              placeholder="All buildings"
              onChange={(v) => {
                setBuildingId(v);
                setPropertyId('');
              }}
            />
          </Field>
          <Field label="Unit">
            <NativeSelect value={propertyId} options={units} placeholder="Select a unit" onChange={setPropertyId} />
          </Field>
          {propertyId && (
            <div className="flex flex-wrap gap-2 sm:col-span-2 lg:col-span-1">
              <Button variant="outline" onClick={() => setApplyOpen(true)}>
                <LayoutTemplate className="h-4 w-4 mr-2" /> Apply template
              </Button>
              <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDraft(toDraft())}>
                <Plus className="h-4 w-4 mr-2" /> Add item
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {!propertyId ? (
        <EmptyState
          icon={Building2}
          title="Choose a unit"
          text="Pick a building and unit above to see and manage its inventory."
        />
      ) : (
        <>
          {/* ---------- summary ---------- */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Items" value={stats.items} icon={Package} loading={unitItemsLoading} />
            <StatCard label="Rooms" value={stats.rooms} icon={DoorOpen} tone="bg-sky-100 text-sky-700" loading={unitItemsLoading} />
            <StatCard label="Replacement value" value={money(stats.value)} icon={Wallet} tone="bg-emerald-100 text-emerald-700" loading={unitItemsLoading} />
            <StatCard
              label="Needs attention"
              value={stats.attention}
              hint="Poor, damaged or missing"
              icon={AlertTriangle}
              tone="bg-amber-100 text-amber-700"
              loading={unitItemsLoading}
            />
          </div>

          {/* ---------- toolbar ---------- */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-sm">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input className="pl-10" placeholder="Search items" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <label className="flex items-center gap-2 text-sm whitespace-nowrap">
              <input type="checkbox" className="h-4 w-4" checked={inactive} onChange={(e) => setInactive(e.target.checked)} />
              Show removed items
            </label>
            {selected.length > 0 && (
              <div className="flex items-center gap-2 sm:ml-auto">
                <span className="text-sm text-muted-foreground">{selected.length} selected</span>
                <Button size="sm" variant="ghost" onClick={() => setSelected([])}>
                  Clear
                </Button>
                <Button size="sm" variant="destructive" onClick={() => setToRemove(selected)}>
                  <Trash2 className="h-4 w-4 mr-1" /> Remove
                </Button>
              </div>
            )}
          </div>

          {/* ---------- rooms ---------- */}
          {unitItemsLoading ? (
            <div className="space-y-4">
              {[0, 1].map((i) => (
                <Skeleton key={i} className="h-40 w-full rounded-xl" />
              ))}
            </div>
          ) : unitItems.length === 0 ? (
            <EmptyState
              icon={Boxes}
              title={`No items in ${unitLabel ?? 'this unit'} yet`}
              text="Start from a template, or add items one at a time."
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Button variant="outline" onClick={() => setApplyOpen(true)}>
                    <LayoutTemplate className="h-4 w-4 mr-2" /> Apply template
                  </Button>
                  <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDraft(toDraft())}>
                    <Plus className="h-4 w-4 mr-2" /> Add item
                  </Button>
                </div>
              }
            />
          ) : visible.length === 0 ? (
            <EmptyState icon={Search} title="No matches" text={`Nothing matches “${search}”.`} />
          ) : (
            <div className="space-y-5">
              {groupByRoom(visible).map(([room, list]) => (
                <Card key={room} className="border-0 shadow-sm overflow-hidden py-0 gap-0">
                  <div className="flex items-center justify-between gap-3 border-b bg-gray-50 px-4 py-3">
                    <div className="flex min-w-0 items-center gap-2">
                      <DoorOpen className="h-4 w-4 shrink-0 text-emerald-700" />
                      <h2 className="truncate font-semibold">{tr(list[0]?.roomLabel, lang) || humanize(room)}</h2>
                      <Badge variant="secondary" className="shrink-0">
                        {list.length}
                      </Badge>
                    </div>
                    <Button size="sm" variant="ghost" className="shrink-0" onClick={() => setDraft(toDraft(undefined, room))}>
                      <Plus className="h-4 w-4 mr-1" /> Add
                    </Button>
                  </div>
                  <ul className="divide-y">
                    {list.map((it, idx) => (
                      <ItemRow
                        key={it.id ?? idx}
                        it={it}
                        lang={lang}
                        checked={!!it.id && selected.includes(it.id)}
                        onCheck={(on) => it.id && setSelected((s) => (on ? [...s, it.id!] : s.filter((x) => x !== it.id)))}
                        onEdit={() => setDraft(toDraft(it))}
                        onRemove={() => it.id && setToRemove([it.id])}
                      />
                    ))}
                  </ul>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* ---------- add / edit ---------- */}
      <ActionDialog
        open={!!draft}
        onOpenChange={(o) => !o && setDraft(null)}
        title={draft?.id ? 'Edit item' : 'Add item'}
        description={unitLabel ? `Unit: ${unitLabel}` : undefined}
        confirmLabel={draft?.id ? 'Save changes' : 'Add item'}
        wide
        onConfirm={saveDraft}
      >
        {draft && (
          <div className="space-y-5">
            <Section title="Item">
              <Field label="Name (English)">
                <Input value={draft.nameEn} onChange={(e) => set({ nameEn: e.target.value })} />
              </Field>
              <Field label="Name (Arabic)" hint="Optional. Uses the English name if empty.">
                <Input dir="rtl" value={draft.nameAr} onChange={(e) => set({ nameAr: e.target.value })} />
              </Field>
              <Field label="Room">
                <NativeSelect value={draft.roomArea} options={ROOM_AREAS} onChange={(v) => set({ roomArea: v })} />
              </Field>
              <Field label="Category">
                <NativeSelect value={draft.category} options={CATEGORIES} onChange={(v) => set({ category: v })} />
              </Field>
            </Section>
            <Section title="Details">
              <Field label="Brand" hint="Optional">
                <Input value={draft.brand} onChange={(e) => set({ brand: e.target.value })} />
              </Field>
              <Field label="Serial number" hint="Optional">
                <Input value={draft.serialNumber} onChange={(e) => set({ serialNumber: e.target.value })} />
              </Field>
              <Field label="Quantity">
                <Input type="number" min={0} value={draft.quantity} onChange={(e) => set({ quantity: e.target.value })} />
              </Field>
              <Field label="Replacement cost (AED)" hint="Used to suggest move-out damage charges">
                <Input type="number" min={0} step="0.01" value={draft.replacementCost} onChange={(e) => set({ replacementCost: e.target.value })} />
              </Field>
              <Field label="Current condition" className="sm:col-span-2">
                <div className="flex flex-wrap gap-2">
                  {CONDITIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => set({ currentCondition: c })}
                      className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                        draft.currentCondition === c ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      {humanize(c)}
                    </button>
                  ))}
                </div>
              </Field>
            </Section>
          </div>
        )}
      </ActionDialog>

      {/* ---------- remove ---------- */}
      <ActionDialog
        open={!!toRemove}
        onOpenChange={(o) => !o && setToRemove(null)}
        title={toRemove && toRemove.length > 1 ? `Remove ${toRemove.length} items` : 'Remove item'}
        description="Removed items are hidden from new checklists. Past checklists keep them. Turn on “Show removed items” to see them again."
        destructive
        confirmLabel="Remove"
        onConfirm={async () => {
          if (!toRemove) return;
          const r = await run(removeUnitItems({ propertyId, itemIds: toRemove }), toRemove.length > 1 ? `${toRemove.length} items removed` : 'Item removed');
          if (!r.ok) return false;
          setSelected([]);
          load();
        }}
      />

      {/* ---------- template ---------- */}
      <ActionDialog
        open={applyOpen}
        onOpenChange={setApplyOpen}
        title="Apply template"
        description={unitLabel ? `Unit: ${unitLabel}` : undefined}
        confirmLabel="Apply template"
        destructive={mode === 'REPLACE'}
        onConfirm={async () => {
          if (!templateId) {
            toast.error('Choose a template');
            return false;
          }
          const r = await run(applyTemplateToUnit({ propertyId, templateId, mode }), 'Template applied');
          if (!r.ok) return false;
          load();
        }}
      >
        <Field label="Template">
          <NativeSelect
            value={templateId}
            options={templates.map((t) => ({ value: t.id, label: tr(t.name, lang) }))}
            placeholder="Select template"
            onChange={setTemplateId}
          />
        </Field>
        <Field label="How to apply">
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                ['MERGE', 'Merge', 'Add items the unit does not have yet.'],
                ['REPLACE', 'Replace', 'Remove the current list, then add the template items.'],
              ] as const
            ).map(([v, label, text]) => (
              <button
                key={v}
                type="button"
                onClick={() => setMode(v)}
                className={`rounded-lg border p-3 text-left transition-colors ${
                  mode === v ? (v === 'REPLACE' ? 'border-red-500 bg-red-50' : 'border-emerald-600 bg-emerald-50') : 'border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="text-sm font-medium">{label}</div>
                <div className="mt-1 text-xs text-muted-foreground">{text}</div>
              </button>
            ))}
          </div>
        </Field>
      </ActionDialog>
    </div>
  );
}

/* ---------------- pieces ---------------- */

function ItemRow({
  it,
  lang,
  checked,
  onCheck,
  onEdit,
  onRemove,
}: {
  it: MasterItem;
  lang: 'en' | 'ar';
  checked: boolean;
  onCheck: (on: boolean) => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const removed = it.isActive === false;
  const name = tr(it.itemName, lang) || '—';
  const alt = lang === 'en' ? it.itemName?.ar : it.itemName?.en;

  const actions = (cls: string) =>
    !removed && (
      <div className={`${cls} shrink-0 items-center gap-1`}>
        <Button size="icon" variant="ghost" title="Edit" aria-label={`Edit ${name}`} onClick={onEdit}>
          <Pencil className="h-4 w-4" />
        </Button>
        <Button size="icon" variant="ghost" title="Remove" aria-label={`Remove ${name}`} onClick={onRemove}>
          <Trash2 className="h-4 w-4 text-red-600" />
        </Button>
      </div>
    );
  return (
    <li className={`flex flex-col gap-3 px-4 py-3 lg:flex-row lg:items-center ${removed ? 'bg-gray-50 opacity-60' : ''} ${checked ? 'bg-emerald-50/60' : ''}`}>
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <input
          type="checkbox"
          aria-label={`Select ${name}`}
          className="mt-1 h-4 w-4 shrink-0"
          disabled={removed || !it.id}
          checked={checked}
          onChange={(e) => onCheck(e.target.checked)}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium break-words">{name}</span>
            {alt && alt !== name && (
              <span className="text-sm text-muted-foreground break-words" dir="auto">
                {alt}
              </span>
            )}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <Badge variant="outline" className="font-normal">
              {humanize(it.category)}
            </Badge>
            {it.brand && <span className="break-words">{it.brand}</span>}
            {it.serialNumber && <span className="break-words [overflow-wrap:anywhere]">S/N {it.serialNumber}</span>}
            {removed && <span className="text-red-600">Removed</span>}
          </div>
        </div>
        {actions('-mr-2 -mt-1 flex lg:hidden')}
      </div>

      <div className="flex items-center gap-4 pl-7 lg:justify-end lg:pl-0">
        <dl className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          <div className="text-left lg:text-right">
            <dt className="text-xs text-muted-foreground">Qty</dt>
            <dd className="font-medium tabular-nums">{it.quantity ?? 1}</dd>
          </div>
          <div className="text-left lg:text-right lg:min-w-[6.5rem]">
            <dt className="text-xs text-muted-foreground">Replacement</dt>
            <dd className="font-medium tabular-nums whitespace-nowrap">{it.replacementCost != null ? money(it.replacementCost) : '—'}</dd>
          </div>
          <div className="lg:min-w-[5.5rem]">
            <dt className="sr-only">Condition</dt>
            <dd>{it.currentCondition ? <StatusBadge status={it.currentCondition} /> : <span className="text-muted-foreground">—</span>}</dd>
          </div>
        </dl>
        {actions('hidden lg:flex')}
      </div>
    </li>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="space-y-3">
      <legend className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function EmptyState({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="border-0 shadow-sm py-0 gap-0">
      <CardContent className="flex flex-col items-center gap-3 px-6 py-14 text-center">
        <div className="rounded-full bg-emerald-50 p-4">
          <Icon className="h-7 w-7 text-emerald-700" />
        </div>
        <div>
          <p className="font-semibold">{title}</p>
          <p className="mt-1 text-sm text-muted-foreground">{text}</p>
        </div>
        {action}
      </CardContent>
    </Card>
  );
}

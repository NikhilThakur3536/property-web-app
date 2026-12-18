'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Loader2, Pencil, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { AppDispatch, RootState } from '@/redux/store';
import {
  addInventoryTemplate,
  createChecklist,
  editInventoryTemplate,
  getInventorySettings,
  getInventoryTemplate,
  listChecklists,
  listInventoryTemplates,
  removeInventoryTemplate,
  updateInventorySettings,
  type Checklist,
  type InventorySettings,
  type InventoryTemplate,
  type TemplateItem,
} from '@/redux/actions/domain/inventory';
import {
  ActionDialog,
  Field,
  NativeSelect,
  PageHeader,
  Pager,
  StatusBadge,
  TableSkeleton,
  fmtDate,
  humanize,
  personName,
  today,
  tr,
  unitName,
  useIsAdmin,
  useLang,
  useOptions,
  useRun,
} from '@/components/rent-inventory/shared';
import { EmptyState, FilterBar, StatusPills } from '@/components/rent-inventory/rent-ui';
import { TopbarActions } from '@/components/DashBoardLayout/PageTitle';
import { CHECKLIST_STATUSES, ROOM_AREAS } from '@/components/rent-inventory/inventory-components';

const PER_PAGE = 10;

export default function InventoryPage() {
  const isAdmin = useIsAdmin();
  const [tab, setTab] = useState('checklists');
  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader title="Inventory Checklists" subtitle="Move-in and move-out condition reports, signed by the tenant" />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="h-auto w-full justify-start gap-1 rounded-none border-b bg-transparent p-0">
          {[
            ['checklists', 'Checklists'],
            ['templates', 'Templates'],
            ...(isAdmin ? [['settings', 'Settings']] : []),
          ].map(([v, l]) => (
            <TabsTrigger
              key={v}
              value={v}
              className="-mb-px flex-none rounded-none border-0 border-b-2 border-transparent bg-transparent px-3 py-2.5 text-muted-foreground shadow-none data-[state=active]:border-emerald-600 data-[state=active]:bg-transparent data-[state=active]:text-emerald-700 data-[state=active]:shadow-none"
            >
              {l}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="checklists" className="pt-3">
          <Checklists />
        </TabsContent>
        <TabsContent value="templates" className="pt-3">
          {tab === 'templates' && <Templates isAdmin={isAdmin} />}
        </TabsContent>
        {isAdmin && (
          <TabsContent value="settings" className="pt-3">
            {tab === 'settings' && <SettingsPanel />}
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}

/* ---------------- Checklists ---------------- */

function Checklists() {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();
  const run = useRun();
  const lang = useLang();
  const { checklists, checklistCount, checklistsLoading } = useSelector((s: RootState) => s.inventory);
  const [page, setPage] = useState(1);
  const [f, setF] = useState({ buildingId: '', checklistType: '', status: '', includeHistory: false });
  const [createOpen, setCreateOpen] = useState(false);
  const [n, setN] = useState({ buildingId: '', propertyId: '', checklistType: 'MOVE_IN', tenantId: '', inspectionDate: today() });
  const buildings = useOptions('building');
  const units = useOptions('property', { buildingId: n.buildingId || undefined }, createOpen);
  const tenants = useOptions('tenant', { buildingId: n.buildingId || undefined }, createOpen);

  const load = useCallback(() => {
    dispatch(
      listChecklists({
        limit: PER_PAGE,
        offset: (page - 1) * PER_PAGE,
        buildingId: f.buildingId || undefined,
        checklistType: f.checklistType as any,
        status: f.status as any,
        includeHistory: f.includeHistory || undefined,
      })
    );
  }, [dispatch, page, f]);
  useEffect(() => setPage(1), [f]);
  useEffect(load, [load]);

  return (
    <div className="space-y-4">
      <TopbarActions>
        <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> New checklist
        </Button>
      </TopbarActions>
      <FilterBar active={!!(f.buildingId || f.checklistType || f.status || f.includeHistory)} onClear={() => setF({ buildingId: '', checklistType: '', status: '', includeHistory: false })}>
        <NativeSelect value={f.buildingId} options={buildings} placeholder="All buildings" onChange={(v) => setF({ ...f, buildingId: v })} className="sm:w-56" />
        <NativeSelect value={f.checklistType} options={['MOVE_IN', 'MOVE_OUT']} placeholder="Move-in and move-out" onChange={(v) => setF({ ...f, checklistType: v })} className="sm:w-52" />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={f.includeHistory} onChange={(e) => setF({ ...f, includeHistory: e.target.checked })} />
          Include older versions
        </label>
        <div className="w-full">
          <StatusPills value={f.status} onChange={(v) => setF({ ...f, status: v })} options={CHECKLIST_STATUSES} allLabel="All checklists" />
        </div>
      </FilterBar>
      <div className="overflow-x-auto rounded-lg border bg-white">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Checklist</TableHead>
              <TableHead>Unit</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Tenant</TableHead>
              <TableHead>Inspection</TableHead>
              <TableHead>Tenant response</TableHead>
              <TableHead>Version</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {checklistsLoading ? (
              <TableSkeleton cols={8} />
            ) : checklists.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8}>
                  <EmptyState title="No checklists found" text="Create a checklist for a unit, or change the filters." />
                </TableCell>
              </TableRow>
            ) : (
              checklists.map((c: Checklist) => (
                <TableRow key={c.id}>
                  <TableCell>
                    <Link href={`/inventory/checklists/${c.id}`} className="font-medium text-emerald-700 hover:underline whitespace-nowrap">
                      {c.checklistNumber || c.id.slice(0, 8)}
                    </Link>
                  </TableCell>
                  <TableCell>
                    <div className="font-medium">{unitName(c.property, lang, c.propertyId)}</div>
                    <div className="text-xs text-muted-foreground">{[c.property?.unit ? `Unit ${c.property.unit}` : '', c.building ? tr(c.building.name, lang) : ''].filter(Boolean).join(' · ')}</div>
                  </TableCell>
                  <TableCell>{humanize(c.checklistType)}</TableCell>
                  <TableCell>
                    <div>{personName(c.tenant, lang)}</div>
                    <div className="text-xs text-muted-foreground">{c.tenant?.email ?? ''}</div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{fmtDate(c.inspectionDate)}</TableCell>
                  <TableCell className="whitespace-nowrap">
                    {c.tenantRespondedAt ? (
                      fmtDate(c.tenantRespondedAt)
                    ) : c.sentToTenantAt ? (
                      <>
                        Awaiting
                        {c.tenantResponseDueAt && <div className="text-xs text-muted-foreground">due {fmtDate(c.tenantResponseDueAt)}</div>}
                      </>
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell>v{c.version ?? 1}</TableCell>
                  <TableCell>
                    <StatusBadge status={c.status} />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      <Pager page={page} total={checklistCount} perPage={PER_PAGE} onChange={setPage} />

      <ActionDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="New checklist"
        description="Items are copied from the unit's inventory list (or the default template). A move-out checklist uses the move-in one as its baseline."
        confirmLabel="Create"
        onConfirm={async () => {
          if (!n.propertyId) {
            toast.error('Choose a unit');
            return false;
          }
          const r = await run<Checklist>(
            createChecklist({
              propertyId: n.propertyId,
              checklistType: n.checklistType as any,
              tenantId: n.tenantId || undefined,
              inspectionDate: n.inspectionDate || undefined,
            }),
            'Checklist created'
          );
          if (!r.ok) return false;
          if (r.data?.id) router.push(`/inventory/checklists/${r.data.id}`);
          else load();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Building">
            <NativeSelect value={n.buildingId} options={buildings} placeholder="All buildings" onChange={(v) => setN({ ...n, buildingId: v, propertyId: '' })} />
          </Field>
          <Field label="Unit">
            <NativeSelect value={n.propertyId} options={units} placeholder="Select unit" onChange={(v) => setN({ ...n, propertyId: v })} />
          </Field>
          <Field label="Type">
            <NativeSelect value={n.checklistType} options={['MOVE_IN', 'MOVE_OUT']} onChange={(v) => setN({ ...n, checklistType: v })} />
          </Field>
          <Field label="Inspection date">
            <Input type="date" value={n.inspectionDate} onChange={(e) => setN({ ...n, inspectionDate: e.target.value })} />
          </Field>
          <Field label="Tenant" hint="Optional. Defaults to the unit's current tenant." className="sm:col-span-2">
            <NativeSelect value={n.tenantId} options={tenants} placeholder="Current tenant" onChange={(v) => setN({ ...n, tenantId: v })} />
          </Field>
        </div>
      </ActionDialog>
    </div>
  );
}

/* ---------------- Templates ---------------- */

const emptyItem = (): TemplateItem => ({ roomArea: 'LIVING_ROOM', category: 'OTHER', itemName: { en: '', ar: '' }, defaultQuantity: 1, isPhotoRequired: false });

function Templates({ isAdmin }: { isAdmin: boolean }) {
  const dispatch = useDispatch<AppDispatch>();
  const run = useRun();
  const lang = useLang();
  const { templates, templatesLoading } = useSelector((s: RootState) => s.inventory);
  const buildings = useOptions('building');
  const [edit, setEdit] = useState<{ id?: string; name: string; nameAr: string; buildingId: string; isDefault: boolean; items: TemplateItem[] } | null>(null);
  const [remove, setRemove] = useState<InventoryTemplate | null>(null);

  const load = useCallback(() => {
    dispatch(listInventoryTemplates({ limit: 100 }));
  }, [dispatch]);
  useEffect(load, [load]);

  const openEdit = async (t?: InventoryTemplate) => {
    if (!t) return setEdit({ name: '', nameAr: '', buildingId: '', isDefault: false, items: [emptyItem()] });
    const r = await run<InventoryTemplate>(getInventoryTemplate(t.id));
    const full = r.ok && r.data ? r.data : t;
    setEdit({
      id: full.id,
      name: full.name?.en ?? '',
      nameAr: full.name?.ar ?? '',
      buildingId: full.buildingId ?? '',
      isDefault: !!full.isDefault,
      items: (full.items ?? []).map((i) => ({ ...i, itemName: { en: i.itemName?.en ?? '', ar: i.itemName?.ar ?? '' } })),
    });
  };

  const upItem = (i: number, p: Partial<TemplateItem>) => edit && setEdit({ ...edit, items: edit.items.map((it, j) => (j === i ? { ...it, ...p } : it)) });

  return (
    <div className="space-y-4">
      {isAdmin && (
        <TopbarActions>
          <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => openEdit()}>
            <Plus className="h-4 w-4 mr-1" /> New template
          </Button>
        </TopbarActions>
      )}
      {!isAdmin && <p className="text-sm text-muted-foreground">Templates are managed by your domain admin.</p>}
      <div className="overflow-x-auto rounded-lg border bg-white">
        <Table>
          <TableHeader className="bg-gray-100">
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Scope</TableHead>
              <TableHead>Created</TableHead>
              <TableHead>Default</TableHead>
              {isAdmin && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {templatesLoading ? (
              <TableSkeleton cols={isAdmin ? 6 : 5} />
            ) : templates.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6}>
                  <EmptyState title="No templates yet" text="Templates pre-fill the item list of new checklists." />
                </TableCell>
              </TableRow>
            ) : (
              templates.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>
                    <div className="font-medium">{tr(t.name, lang) || '—'}</div>
                    {t.name?.ar && t.name.ar !== t.name.en && lang !== 'ar' && <div className="text-xs text-muted-foreground" dir="rtl">{t.name.ar}</div>}
                  </TableCell>
                  <TableCell className="max-w-xs truncate text-muted-foreground">{tr(t.description, lang) || '—'}</TableCell>
                  <TableCell>
                    {t.buildingId ? buildings.find((b) => b.value === t.buildingId)?.label || 'One building' : 'All buildings'}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{fmtDate(t.createdAt)}</TableCell>
                  <TableCell>{t.isDefault ? <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">Default</span> : '—'}</TableCell>
                  {isAdmin && (
                    <TableCell className="text-right space-x-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(t)} aria-label="Edit" title="Edit">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" onClick={() => setRemove(t)} aria-label="Delete" title="Delete">
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </TableCell>
                  )}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <ActionDialog
        open={!!edit}
        onOpenChange={(o) => !o && setEdit(null)}
        title={edit?.id ? 'Edit template' : 'New template'}
        confirmLabel="Save template"
        wide
        onConfirm={async () => {
          if (!edit) return;
          if (!edit.name.trim()) {
            toast.error('Name is required');
            return false;
          }
          const items = edit.items
            .filter((i) => i.itemName.en.trim())
            .map(({ id, ...i }) => ({ ...i, itemName: { en: i.itemName.en, ar: i.itemName.ar || i.itemName.en }, defaultQuantity: Number(i.defaultQuantity ?? 1) }));
          const body = { name: { en: edit.name, ar: edit.nameAr || edit.name }, buildingId: edit.buildingId || null, isDefault: edit.isDefault, items };
          const r = edit.id
            ? await run(editInventoryTemplate({ templateId: edit.id, ...body }), 'Template saved')
            : await run(addInventoryTemplate(body), 'Template created');
          if (!r.ok) return false;
          load();
        }}
      >
        {edit && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name (EN)" required>
                <Input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
              </Field>
              <Field label="Name (AR)">
                <Input dir="rtl" value={edit.nameAr} onChange={(e) => setEdit({ ...edit, nameAr: e.target.value })} />
              </Field>
              <Field label="Building">
                <NativeSelect value={edit.buildingId} options={buildings} placeholder="All buildings" onChange={(v) => setEdit({ ...edit, buildingId: v })} />
              </Field>
              <label className="flex items-center gap-2 text-sm pt-6">
                <input type="checkbox" checked={edit.isDefault} onChange={(e) => setEdit({ ...edit, isDefault: e.target.checked })} />
                Default template
              </label>
            </div>
            <div className="space-y-2">
              <p className="text-sm font-medium">Items</p>
              {edit.items.map((it, i) => (
                <div key={i} className="grid grid-cols-2 md:grid-cols-12 gap-2 items-end border rounded-lg p-2">
                  <Field label="Room" className="md:col-span-3">
                    <NativeSelect value={it.roomArea} options={ROOM_AREAS} onChange={(v) => upItem(i, { roomArea: v })} />
                  </Field>
                  <Field label="Item (EN)" className="md:col-span-3">
                    <Input value={it.itemName.en} onChange={(e) => upItem(i, { itemName: { ...it.itemName, en: e.target.value } })} />
                  </Field>
                  <Field label="Item (AR)" className="md:col-span-3">
                    <Input dir="rtl" value={it.itemName.ar ?? ''} onChange={(e) => upItem(i, { itemName: { ...it.itemName, ar: e.target.value } })} />
                  </Field>
                  <Field label="Qty" className="md:col-span-1">
                    <Input type="number" min={1} value={it.defaultQuantity ?? 1} onChange={(e) => upItem(i, { defaultQuantity: Number(e.target.value) })} />
                  </Field>
                  <div className="md:col-span-2 flex items-center justify-between h-9">
                    <label className="flex items-center gap-1 text-xs">
                      <input type="checkbox" checked={!!it.isPhotoRequired} onChange={(e) => upItem(i, { isPhotoRequired: e.target.checked })} />
                      Photo
                    </label>
                    <Button size="icon" variant="ghost" onClick={() => setEdit({ ...edit, items: edit.items.filter((_, j) => j !== i) })} aria-label="Delete" title="Delete">
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>
              ))}
              <Button size="sm" variant="outline" onClick={() => setEdit({ ...edit, items: [...edit.items, emptyItem()] })}>
                <Plus className="h-4 w-4 mr-1" /> Add item
              </Button>
            </div>
          </div>
        )}
      </ActionDialog>

      <ActionDialog
        open={!!remove}
        onOpenChange={(o) => !o && setRemove(null)}
        title="Delete template"
        description={`Delete "${tr(remove?.name, lang)}"? Units that already used it keep their items.`}
        destructive
        confirmLabel="Delete"
        onConfirm={async () => {
          if (!remove) return;
          const r = await run(removeInventoryTemplate(remove.id), 'Template deleted');
          if (!r.ok) return false;
          load();
        }}
      />
    </div>
  );
}

/* ---------------- Settings ---------------- */

function SettingsPanel() {
  const dispatch = useDispatch<AppDispatch>();
  const run = useRun();
  const { settings } = useSelector((s: RootState) => s.inventory);
  const [form, setForm] = useState<InventorySettings>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    dispatch(getInventorySettings());
  }, [dispatch]);
  useEffect(() => {
    if (settings) setForm(settings);
  }, [settings]);

  const toggle = (k: keyof InventorySettings, label: string) => (
    <label className="flex items-center gap-3 text-sm">
      <input type="checkbox" className="h-4 w-4" checked={!!form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.checked })} />
      {label}
    </label>
  );
  const num = (k: keyof InventorySettings) => ({
    type: 'number',
    min: 0,
    value: (form[k] as number | null | undefined) ?? '',
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value === '' ? null : Number(e.target.value) }),
  });

  return (
    <Card className="border-0 shadow-sm max-w-2xl">
      <CardHeader>
        <CardTitle className="text-base">Inventory settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {toggle('isEnabled', 'Inventory module enabled')}
        {toggle('requireMoveInChecklist', 'Require a move-in checklist')}
        {toggle('requireMoveOutChecklistBeforeApproval', 'Block move-out approval until the move-out checklist is closed')}
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Tenant response days">
            <Input {...num('tenantResponseDays')} />
          </Field>
          <Field label="Auto-accept after days" hint="Empty = never">
            <Input {...num('autoAcceptAfterDays')} />
          </Field>
          <Field label="Min photos per item">
            <Input {...num('minPhotosPerItem')} />
          </Field>
        </div>
        <div className="flex justify-end">
          <Button
            className="bg-emerald-600 hover:bg-emerald-700"
            disabled={saving}
            onClick={async () => {
              setSaving(true);
              const r = await run(updateInventorySettings(form), 'Inventory settings saved');
              setSaving(false);
              if (r.ok) dispatch(getInventorySettings());
            }}
          >
            {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />} Save
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

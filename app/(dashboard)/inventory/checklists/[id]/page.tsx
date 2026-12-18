'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft,
  Ban,
  Camera,
  FileText,
  Gauge,
  GitCompare,
  Loader2,
  PenLine,
  Plus,
  RotateCcw,
  Save,
  Scale,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { AppDispatch, RootState } from '@/redux/store';
import {
  applyDamageCharges,
  attachChecklistMedia,
  cancelChecklist,
  compareMoveOut,
  countersignChecklist,
  getChecklist,
  openChecklistDocument,
  removeChecklistItems,
  removeChecklistMedia,
  reopenChecklist,
  resolveChecklist,
  sendChecklist,
  updateChecklist,
  upsertChecklistItems,
  uploadChecklistPhotos,
  type Checklist,
  type ChecklistItem,
  type ChecklistMedia,
  type Condition,
} from '@/redux/actions/domain/inventory';
import {
  ActionDialog,
  Field,
  NativeSelect,
  PageHeader,
  StatusBadge,
  fmtDate,
  humanize,
  money,
  personName,
  tr,
  unitName,
  useLang,
  useRun,
} from '@/components/rent-inventory/shared';
import { CONDITIONS, KEY_TYPES, METERS, RESOLUTIONS, ROOM_AREAS, groupByRoom } from '@/components/rent-inventory/inventory-components';

type Edit = { condition?: Condition | ''; actualQuantity?: number; adminNotes?: string };
type Resolve = { resolution: string; condition?: Condition | ''; resolutionNote?: string };
type Kind = 'send' | 'resolve' | 'noResponse' | 'countersign' | 'reopen' | 'cancel' | 'details' | 'addItem' | 'photo' | 'damages' | null;

const mediaUrl = (m: ChecklistMedia) => m.url ?? m.media?.url;

export default function ChecklistDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const dispatch = useDispatch<AppDispatch>();
  const run = useRun();
  const lang = useLang();
  const { checklist: c, checklistLoading, comparison, comparisonLoading } = useSelector((s: RootState) => s.inventory);
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const [resolves, setResolves] = useState<Record<string, Resolve>>({});
  const [dialog, setDialog] = useState<Kind>(null);
  const [saving, setSaving] = useState(false);
  const [resend, setResend] = useState(true);
  const [photoTarget, setPhotoTarget] = useState<{ itemId?: string; roomArea?: string; label: string } | null>(null);
  const [showCompare, setShowCompare] = useState(false);

  const load = useCallback(() => {
    dispatch(getChecklist(id));
  }, [dispatch, id]);
  useEffect(load, [load]);
  useEffect(() => {
    setEdits({});
    setResolves({});
  }, [c?.id, c?.status, c?.version]);

  const act = async (action: any, msg: string, after?: (data: any) => void) => {
    const r = await run(action, msg);
    if (!r.ok) return false;
    after ? after(r.data) : load();
  };

  if (!c || c.id !== id) {
    return (
      <div className="p-6">{checklistLoading ? <Skeleton className="h-96 w-full" /> : <p className="text-muted-foreground">Checklist not found.</p>}</div>
    );
  }

  const editable = c.status === 'DRAFT' || c.status === 'RESOLVED';
  const items = c.items ?? [];
  const disputed = items.filter((i) => i.tenantItemStatus === 'DISPUTED');
  const dirty = Object.keys(edits).length > 0;
  const isMoveOut = c.checklistType === 'MOVE_OUT';
  const canReopen = c.status === 'CLOSED' || c.status === 'TENANT_CONFIRMED';

  const saveEdits = async () => {
    const payload = Object.entries(edits).map(([itemId, e]) => ({
      id: itemId,
      ...(e.condition ? { condition: e.condition as Condition } : {}),
      ...(e.actualQuantity != null ? { actualQuantity: Number(e.actualQuantity) } : {}),
      ...(e.adminNotes != null ? { adminNotes: e.adminNotes } : {}),
    }));
    setSaving(true);
    const r = await run(upsertChecklistItems({ checklistId: c.id, items: payload }), 'Items saved');
    setSaving(false);
    if (r.ok) {
      setEdits({});
      load();
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <PageHeader
        inTopbar
        title={`${humanize(c.checklistType)} checklist${c.checklistNumber ? ` ${c.checklistNumber}` : ""}`}
        subtitle={`${unitName(c.property, lang, c.propertyId)} · ${personName(c.tenant, lang)} · v${c.version ?? 1}`}
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/inventory">
                <ArrowLeft className="h-4 w-4 mr-1" /> Back
              </Link>
            </Button>
            <Button variant="outline" onClick={() => openChecklistDocument(c.id).catch((e) => toast.error(e.message))}>
              <FileText className="h-4 w-4 mr-1" /> Document
            </Button>
            {isMoveOut && (
              <Button
                variant="outline"
                onClick={() => {
                  setShowCompare(true);
                  dispatch(compareMoveOut(c.id));
                }}
              >
                <GitCompare className="h-4 w-4 mr-1" /> Compare with move-in
              </Button>
            )}
            {editable && (
              <Button className="bg-emerald-600 hover:bg-emerald-700" disabled={dirty} title={dirty ? 'Save item changes first' : ''} onClick={() => setDialog('send')}>
                <Send className="h-4 w-4 mr-1" /> Send to tenant
              </Button>
            )}
            {c.status === 'TENANT_DISPUTED' && (
              <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('resolve')}>
                <Scale className="h-4 w-4 mr-1" /> Resolve dispute
              </Button>
            )}
            {c.status === 'SENT_TO_TENANT' && (
              <Button variant="outline" onClick={() => setDialog('noResponse')}>
                Close without response
              </Button>
            )}
            {c.status === 'TENANT_CONFIRMED' && (
              <Button className="bg-emerald-600 hover:bg-emerald-700" onClick={() => setDialog('countersign')}>
                <PenLine className="h-4 w-4 mr-1" /> Countersign
              </Button>
            )}
            {canReopen && (
              <Button variant="outline" onClick={() => setDialog('reopen')}>
                <RotateCcw className="h-4 w-4 mr-1" /> Reopen
              </Button>
            )}
            {c.status !== 'CLOSED' && c.status !== 'CANCELLED' && (
              <Button variant="destructive" onClick={() => setDialog('cancel')}>
                <Ban className="h-4 w-4 mr-1" /> Cancel
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="border-0 shadow-sm">
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              Status <StatusBadge status={c.status} />
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <Row k="Inspection" v={fmtDate(c.inspectionDate, true)} />
            <Row k="Items" v={`${items.length}${disputed.length ? ` · ${disputed.length} disputed` : ''}`} />
            {isMoveOut && <Row k="Move-in baseline" v={c.hasBaseline === false ? 'None signed' : 'Linked'} />}
            {c.sentAt && <Row k="Sent" v={fmtDate(c.sentAt, true)} />}
            {c.tenantSignedAt && <Row k="Tenant signed" v={`${fmtDate(c.tenantSignedAt, true)}${c.tenantSignedName ? ` · ${c.tenantSignedName}` : ''}`} />}
            {c.countersignedAt && <Row k="Countersigned" v={fmtDate(c.countersignedAt, true)} />}
            {c.tenantComment && <Row k="Tenant comment" v={c.tenantComment} />}
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base flex items-center gap-2">
              <Gauge className="h-4 w-4" /> Meters, keys and notes
            </CardTitle>
            {editable && (
              <Button size="sm" variant="outline" onClick={() => setDialog('details')}>
                Edit
              </Button>
            )}
          </CardHeader>
          <CardContent className="grid gap-4 text-sm sm:grid-cols-2">
            <div className="space-y-1">
              {METERS.map((m) => (
                <Row key={m} k={humanize(m)} v={c.meterReadings?.[m]?.value ?? '—'} />
              ))}
            </div>
            <div className="space-y-1">
              {(c.keysHandedOver ?? []).length === 0 ? (
                <p className="text-muted-foreground">No keys recorded</p>
              ) : (
                c.keysHandedOver!.map((k, i) => <Row key={i} k={humanize(k.type)} v={k.count} />)
              )}
            </div>
            {c.generalNotes && <p className="sm:col-span-2 text-muted-foreground whitespace-pre-wrap">{c.generalNotes}</p>}
          </CardContent>
        </Card>
      </div>

      {showCompare && (
        <ComparePanel
          loading={comparisonLoading}
          data={comparison}
          onClose={() => setShowCompare(false)}
          onApply={() => setDialog('damages')}
        />
      )}

      <Card className="border-0 shadow-sm">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">Items</CardTitle>
          {editable && (
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => setDialog('addItem')}>
                <Plus className="h-4 w-4 mr-1" /> Add item
              </Button>
              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" disabled={!dirty || saving} onClick={saveEdits}>
                {saving ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />} Save changes
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent className="space-y-6">
          {items.length === 0 && <p className="text-sm text-muted-foreground">No items on this checklist yet.</p>}
          {groupByRoom(items).map(([room, list]) => {
            const roomPhotos = (c.roomPhotos ?? []).filter((p: any) => p.roomArea === room);
            return (
              <div key={room} className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">{tr(list[0]?.roomLabel, lang) || humanize(room)}</h3>
                  {editable && (
                    <Button size="sm" variant="ghost" onClick={() => (setPhotoTarget({ roomArea: room, label: humanize(room) }), setDialog('photo'))}>
                      <Camera className="h-4 w-4 mr-1" /> Room photo
                    </Button>
                  )}
                </div>
                {roomPhotos.length > 0 && <Photos media={roomPhotos} editable={editable} onRemove={(mid) => act(removeChecklistMedia({ checklistId: c.id, ids: [mid] }), 'Photo removed')} />}
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader className="bg-gray-50">
                      <TableRow>
                        <TableHead className="min-w-40">Item</TableHead>
                        <TableHead>Qty</TableHead>
                        <TableHead>Condition</TableHead>
                        <TableHead className="min-w-48">Notes</TableHead>
                        <TableHead>Tenant</TableHead>
                        <TableHead className="min-w-32">Photos</TableHead>
                        {editable && <TableHead />}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {list.map((it) => (
                        <ItemRow
                          key={it.id}
                          it={it}
                          editable={editable}
                          edit={edits[it.id]}
                          onEdit={(e) => setEdits((p) => ({ ...p, [it.id]: { ...p[it.id], ...e } }))}
                          onPhoto={() => (setPhotoTarget({ itemId: it.id, label: tr(it.itemName, lang) }), setDialog('photo'))}
                          onRemovePhoto={(mid) => act(removeChecklistMedia({ checklistId: c.id, ids: [mid] }), 'Photo removed')}
                          onRemove={() => act(removeChecklistItems({ checklistId: c.id, itemIds: [it.id] }), 'Item removed')}
                        />
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* ---------- dialogs ---------- */}

      <ActionDialog
        open={dialog === 'send'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Send to tenant"
        description="The tenant can accept or dispute each item and then sign. The checklist is locked while they review."
        confirmLabel="Send"
        onConfirm={() => act(sendChecklist(c.id), 'Sent to tenant')}
      />

      <ActionDialog
        open={dialog === 'resolve'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Resolve disputed items"
        description="Choose an outcome for each item the tenant disputed."
        confirmLabel="Resolve"
        reasonLabel="Note to tenant (optional)"
        wide
        onConfirm={(note) => {
          const payload = disputed.map((it) => {
            const r = resolves[it.id] ?? { resolution: 'ACCEPTED_TENANT' };
            return {
              id: it.id,
              resolution: r.resolution,
              ...(r.resolution === 'ADJUSTED' && r.condition ? { condition: r.condition as Condition } : {}),
              ...(r.resolutionNote ? { resolutionNote: r.resolutionNote } : {}),
            };
          });
          if (payload.some((p) => p.resolution === 'ADJUSTED' && !p.condition)) {
            toast.error('Pick a condition for adjusted items');
            return false;
          }
          return act(resolveChecklist({ checklistId: c.id, items: payload, note: note || undefined, resend }), 'Dispute resolved');
        }}
      >
        <div className="space-y-3">
          {disputed.map((it) => {
            const r = resolves[it.id] ?? { resolution: 'ACCEPTED_TENANT' };
            const set = (p: Partial<Resolve>) => setResolves((s) => ({ ...s, [it.id]: { ...r, ...p } }));
            return (
              <div key={it.id} className="rounded-lg border p-3 space-y-2">
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <span className="font-medium">{tr(it.itemName, lang)}</span>
                  <span className="text-muted-foreground">yours</span> <StatusBadge status={it.condition} />
                  <span className="text-muted-foreground">tenant says</span> <StatusBadge status={it.tenantCondition} />
                </div>
                {it.tenantComment && <p className="text-xs text-muted-foreground">“{it.tenantComment}”</p>}
                <div className="grid gap-2 sm:grid-cols-3">
                  <NativeSelect value={r.resolution} options={RESOLUTIONS} onChange={(v) => set({ resolution: v })} />
                  {r.resolution === 'ADJUSTED' && (
                    <NativeSelect value={r.condition ?? ''} options={CONDITIONS} placeholder="New condition" onChange={(v) => set({ condition: v as Condition })} />
                  )}
                  <Input placeholder="Note" value={r.resolutionNote ?? ''} onChange={(e) => set({ resolutionNote: e.target.value })} />
                </div>
              </div>
            );
          })}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={resend} onChange={(e) => setResend(e.target.checked)} /> Re-send to tenant for confirmation
          </label>
        </div>
      </ActionDialog>

      <ActionDialog
        open={dialog === 'noResponse'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Close without tenant response"
        description="Use when the tenant did not respond in time. The checklist is accepted as you recorded it."
        reasonLabel="Note (optional)"
        confirmLabel="Close"
        onConfirm={(note) => act(resolveChecklist({ checklistId: c.id, noResponse: true, note: note || undefined }), 'Checklist closed')}
      />

      <ActionDialog
        open={dialog === 'countersign'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Countersign checklist"
        description="Closes the checklist. Its items become the unit's baseline."
        confirmLabel="Countersign"
        onConfirm={() => act(countersignChecklist(c.id), 'Checklist closed')}
      />

      <ActionDialog
        open={dialog === 'reopen'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Reopen checklist"
        description="Creates a new draft version. The signed version is kept in history."
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Reopen"
        onConfirm={(reason) =>
          act(reopenChecklist({ checklistId: c.id, reason }), 'New version created', (d: Checklist) => {
            if (d?.id && d.id !== c.id) router.push(`/inventory/checklists/${d.id}`);
            else load();
          })
        }
      />

      <ActionDialog
        open={dialog === 'cancel'}
        onOpenChange={(o) => !o && setDialog(null)}
        title="Cancel checklist"
        destructive
        reasonLabel="Reason"
        reasonRequired
        confirmLabel="Cancel checklist"
        onConfirm={(reason) => act(cancelChecklist({ checklistId: c.id, reason }), 'Checklist cancelled')}
      />

      <DetailsDialog open={dialog === 'details'} onOpenChange={(o) => !o && setDialog(null)} c={c} onSave={(body) => act(updateChecklist({ checklistId: c.id, ...body }), 'Details saved')} />

      <AddItemDialog
        open={dialog === 'addItem'}
        onOpenChange={(o) => !o && setDialog(null)}
        onSave={(item) => act(upsertChecklistItems({ checklistId: c.id, items: [item] }), 'Item added')}
      />

      <PhotoDialog
        open={dialog === 'photo'}
        onOpenChange={(o) => !o && setDialog(null)}
        label={photoTarget?.label ?? ''}
        onUpload={async (files, caption) => {
          let ids: string[];
          try {
            ids = await uploadChecklistPhotos(files);
          } catch (e: any) {
            toast.error(e.message);
            return false;
          }
          if (!ids.length) {
            toast.error('Upload returned no media');
            return false;
          }
          return act(
            attachChecklistMedia({
              checklistId: c.id,
              checklistItemId: photoTarget?.itemId,
              roomArea: photoTarget?.itemId ? undefined : photoTarget?.roomArea,
              mediaIds: ids,
              captions: caption ? Object.fromEntries(ids.map((i) => [i, caption])) : undefined,
              capturedAt: new Date().toISOString(),
            }),
            'Photos attached'
          );
        }}
      />

      <DamagesDialog
        open={dialog === 'damages'}
        onOpenChange={(o) => !o && setDialog(null)}
        rows={flattenCompare(comparison)}
        onApply={(items, target) =>
          act(applyDamageCharges({ checklistId: c.id, items, target }), target === 'INVOICE' ? 'Damage invoice created' : 'Deducted from deposit', () =>
            dispatch(compareMoveOut(c.id))
          )
        }
      />
    </div>
  );
}

/* ---------------- pieces ---------------- */

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{k}</span>
      <span className="text-right">{v}</span>
    </div>
  );
}

function Photos({ media, editable, onRemove }: { media: ChecklistMedia[]; editable: boolean; onRemove: (id: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {media.map((m) => {
        const url = mediaUrl(m);
        return (
          <div key={m.id} className="relative">
            {url ? (
              <a href={url} target="_blank" rel="noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={m.caption || 'photo'} className="h-12 w-12 rounded object-cover border" />
              </a>
            ) : (
              <div className="h-12 w-12 rounded border bg-gray-100" />
            )}
            {editable && (
              <button type="button" className="absolute -right-1 -top-1 rounded-full bg-red-600 p-0.5 text-white" onClick={() => onRemove(m.id)} title="Remove">
                <X className="h-3 w-3" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

function ItemRow({
  it,
  editable,
  edit,
  onEdit,
  onPhoto,
  onRemovePhoto,
  onRemove,
}: {
  it: ChecklistItem;
  editable: boolean;
  edit?: Edit;
  onEdit: (e: Edit) => void;
  onPhoto: () => void;
  onRemovePhoto: (id: string) => void;
  onRemove: () => void;
}) {
  const lang = useLang();
  const media = it.media ?? it.photos ?? [];
  const condition = edit?.condition ?? it.condition ?? '';
  return (
    <TableRow className={edit ? 'bg-amber-50' : ''}>
      <TableCell>
        <div className="font-medium">{tr(it.itemName, lang)}</div>
        <div className="text-xs text-muted-foreground">
          {humanize(it.category)}
          {it.baselineItemId && ' · from move-in'}
          {it.isPhotoRequired && ' · photo required'}
        </div>
      </TableCell>
      <TableCell>
        {editable ? (
          <Input type="number" min={0} className="w-16" value={edit?.actualQuantity ?? it.actualQuantity ?? it.expectedQuantity ?? ''} onChange={(e) => onEdit({ actualQuantity: Number(e.target.value) })} />
        ) : (
          `${it.actualQuantity ?? '—'} / ${it.expectedQuantity ?? '—'}`
        )}
      </TableCell>
      <TableCell>
        {editable ? (
          <NativeSelect value={condition} options={CONDITIONS} placeholder="Not set" className="w-32" onChange={(v) => onEdit({ condition: v as Condition })} />
        ) : (
          <StatusBadge status={it.condition} />
        )}
      </TableCell>
      <TableCell>
        {editable ? (
          <Input value={edit?.adminNotes ?? it.adminNotes ?? ''} onChange={(e) => onEdit({ adminNotes: e.target.value })} />
        ) : (
          <span className="text-sm">{it.adminNotes || '—'}</span>
        )}
      </TableCell>
      <TableCell>
        {it.tenantItemStatus ? (
          <div className="space-y-1">
            <StatusBadge status={it.tenantItemStatus} />
            {it.tenantCondition && it.tenantItemStatus === 'DISPUTED' && <div className="text-xs">says {humanize(it.tenantCondition)}</div>}
            {it.tenantComment && <div className="text-xs text-muted-foreground">“{it.tenantComment}”</div>}
            {it.resolution && <div className="text-xs text-emerald-700">{humanize(it.resolution)}</div>}
          </div>
        ) : (
          '—'
        )}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <Photos media={media} editable={editable} onRemove={onRemovePhoto} />
          {editable && (
            <Button size="icon" variant="ghost" onClick={onPhoto} title="Add photo">
              <Camera className="h-4 w-4" />
            </Button>
          )}
        </div>
      </TableCell>
      {editable && (
        <TableCell>
          <Button size="icon" variant="ghost" onClick={onRemove} title="Remove item" aria-label="Remove item">
            <Trash2 className="h-4 w-4 text-red-600" />
          </Button>
        </TableCell>
      )}
    </TableRow>
  );
}

function DetailsDialog({
  open,
  onOpenChange,
  c,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  c: Checklist;
  onSave: (body: { meterReadings: Record<string, { value: number }>; keysHandedOver: Array<{ type: string; count: number }>; generalNotes?: string; inspectionDate?: string }) => Promise<boolean | void>;
}) {
  const [meters, setMeters] = useState<Record<string, string>>({});
  const [keys, setKeys] = useState<Array<{ type: string; count: number }>>([]);
  const [notes, setNotes] = useState('');
  const [date, setDate] = useState('');
  useEffect(() => {
    if (!open) return;
    setMeters(Object.fromEntries(METERS.map((m) => [m, c.meterReadings?.[m]?.value != null ? String(c.meterReadings[m].value) : ''])));
    setKeys(c.keysHandedOver?.length ? c.keysHandedOver.map((k) => ({ ...k })) : [{ type: 'MAIN_DOOR', count: 1 }]);
    setNotes(c.generalNotes ?? '');
    setDate(c.inspectionDate ? new Date(c.inspectionDate).toISOString().slice(0, 16) : '');
  }, [open, c]);
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Meters, keys and notes"
      confirmLabel="Save"
      onConfirm={() => {
        const meterReadings = Object.fromEntries(
          Object.entries(meters)
            .filter(([, v]) => v !== '')
            .map(([k, v]) => [k, { value: Number(v) }])
        );
        return onSave({
          meterReadings,
          keysHandedOver: keys.filter((k) => k.count > 0),
          generalNotes: notes || undefined,
          inspectionDate: date ? new Date(date).toISOString() : undefined,
        });
      }}
    >
      <div className="grid grid-cols-3 gap-2">
        {METERS.map((m) => (
          <Field key={m} label={humanize(m)}>
            <Input type="number" value={meters[m] ?? ''} onChange={(e) => setMeters({ ...meters, [m]: e.target.value })} />
          </Field>
        ))}
      </div>
      <Field label="Keys handed over">
        <div className="space-y-2">
          {keys.map((k, i) => (
            <div key={i} className="flex gap-2">
              <NativeSelect value={k.type} options={KEY_TYPES} onChange={(v) => setKeys(keys.map((x, j) => (j === i ? { ...x, type: v } : x)))} />
              <Input type="number" min={0} className="w-20" value={k.count} onChange={(e) => setKeys(keys.map((x, j) => (j === i ? { ...x, count: Number(e.target.value) } : x)))} />
              <Button size="icon" variant="ghost" onClick={() => setKeys(keys.filter((_, j) => j !== i))} aria-label="Delete" title="Delete">
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </div>
          ))}
          <Button size="sm" variant="outline" onClick={() => setKeys([...keys, { type: 'OTHER', count: 1 }])}>
            <Plus className="h-4 w-4 mr-1" /> Add key
          </Button>
        </div>
      </Field>
      <Field label="Inspection date">
        <Input type="datetime-local" value={date} onChange={(e) => setDate(e.target.value)} />
      </Field>
      <Field label="General notes">
        <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </Field>
    </ActionDialog>
  );
}

function AddItemDialog({
  open,
  onOpenChange,
  onSave,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  onSave: (item: { roomArea: string; itemName: { en: string; ar: string }; condition?: Condition; actualQuantity: number; adminNotes?: string; saveToMasterList: boolean }) => Promise<boolean | void>;
}) {
  const [n, setN] = useState({ room: 'LIVING_ROOM', name: '', nameAr: '', condition: 'GOOD', qty: '1', notes: '', save: true });
  useEffect(() => {
    if (open) setN({ room: 'LIVING_ROOM', name: '', nameAr: '', condition: 'GOOD', qty: '1', notes: '', save: true });
  }, [open]);
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add item"
      confirmLabel="Add"
      onConfirm={() => {
        if (!n.name.trim()) {
          toast.error('Item name is required');
          return false;
        }
        return onSave({
          roomArea: n.room,
          itemName: { en: n.name, ar: n.nameAr || n.name },
          condition: (n.condition || undefined) as Condition | undefined,
          actualQuantity: Number(n.qty || 1),
          adminNotes: n.notes || undefined,
          saveToMasterList: n.save,
        });
      }}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Room">
          <NativeSelect value={n.room} options={ROOM_AREAS} onChange={(v) => setN({ ...n, room: v })} />
        </Field>
        <Field label="Condition">
          <NativeSelect value={n.condition} options={CONDITIONS} onChange={(v) => setN({ ...n, condition: v })} />
        </Field>
        <Field label="Item (EN)" required>
          <Input value={n.name} onChange={(e) => setN({ ...n, name: e.target.value })} />
        </Field>
        <Field label="Item (AR)">
          <Input dir="rtl" value={n.nameAr} onChange={(e) => setN({ ...n, nameAr: e.target.value })} />
        </Field>
        <Field label="Quantity">
          <Input type="number" min={0} value={n.qty} onChange={(e) => setN({ ...n, qty: e.target.value })} />
        </Field>
        <Field label="Notes">
          <Input value={n.notes} onChange={(e) => setN({ ...n, notes: e.target.value })} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={n.save} onChange={(e) => setN({ ...n, save: e.target.checked })} /> Also save to the unit&apos;s inventory list
      </label>
    </ActionDialog>
  );
}

function PhotoDialog({
  open,
  onOpenChange,
  label,
  onUpload,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  label: string;
  onUpload: (files: File[], caption: string) => Promise<boolean | void>;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [caption, setCaption] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (open) {
      setFiles([]);
      setCaption('');
    }
  }, [open]);
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title={`Add photos · ${label}`}
      confirmLabel="Upload"
      onConfirm={() => {
        if (!files.length) {
          toast.error('Choose at least one photo');
          return false;
        }
        return onUpload(files, caption);
      }}
    >
      <input ref={ref} type="file" accept="image/*" multiple capture="environment" className="block w-full text-sm" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} />
      {files.length > 0 && <p className="text-xs text-muted-foreground">{files.length} file(s) selected</p>}
      <Field label="Caption (optional)">
        <Input value={caption} onChange={(e) => setCaption(e.target.value)} />
      </Field>
    </ActionDialog>
  );
}

/* ---------------- move-out comparison ---------------- */

interface CompareRow {
  id: string;
  name: string;
  room: string;
  baseline?: string;
  current?: string;
  suggested?: number;
  changed?: boolean;
  charged?: number;
}

function flattenCompare(data: any): CompareRow[] {
  const rows: CompareRow[] = [];
  for (const room of data?.rooms ?? []) {
    const roomName = tr(room.roomLabel) || humanize(room.roomArea);
    for (const it of room.items ?? []) {
      rows.push({
        id: it.id ?? it.checklistItemId ?? it.moveOutItemId,
        name: tr(it.itemName) || it.name || '—',
        room: roomName,
        baseline: it.baselineCondition ?? it.moveIn?.condition ?? it.moveInCondition,
        current: it.condition ?? it.moveOut?.condition ?? it.moveOutCondition,
        suggested: it.suggestedCharge != null ? Number(it.suggestedCharge) : undefined,
        changed: it.changed ?? it.isChanged ?? it.worsened,
        charged: it.damageCharge != null ? Number(it.damageCharge) : undefined,
      });
    }
  }
  return rows;
}

function ComparePanel({ data, loading, onClose, onApply }: { data: any; loading: boolean; onClose: () => void; onApply: () => void }) {
  const rows = flattenCompare(data);
  const lang = useLang();
  const s = data?.summary ?? {};
  return (
    <Card className="border-0 shadow-sm border-l-4 border-l-emerald-600">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-base">Move-out vs move-in</CardTitle>
        <div className="flex gap-2">
          {rows.some((r) => r.changed || r.suggested) && (
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700" onClick={onApply}>
              Apply damage charges
            </Button>
          )}
          <Button size="icon" variant="ghost" onClick={onClose} aria-label="Close" title="Close">
            <X className="h-4 w-4" />
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {loading ? (
          <Skeleton className="h-32 w-full" />
        ) : !data ? (
          <p className="text-sm text-muted-foreground">No comparison available.</p>
        ) : (
          <>
            {Object.keys(s).length > 0 && (
              <div className="flex flex-wrap gap-4 text-sm">
                {Object.entries(s).map(([k, v]) => (
                  <span key={k}>
                    <span className="text-muted-foreground">{humanize(k.replace(/([a-z])([A-Z])/g, '$1_$2'))}:</span>{' '}
                    <b>{typeof v === 'number' && /charge|amount|cost/i.test(k) ? money(v) : String(v)}</b>
                  </span>
                ))}
              </div>
            )}
            <div className="rounded-md border overflow-x-auto">
              <Table>
                <TableHeader className="bg-gray-50">
                  <TableRow>
                    <TableHead>Room</TableHead>
                    <TableHead>Item</TableHead>
                    <TableHead>Move-in</TableHead>
                    <TableHead>Move-out</TableHead>
                    <TableHead className="text-right">Suggested charge</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((r) => (
                    <TableRow key={r.id} className={r.changed ? 'bg-red-50' : ''}>
                      <TableCell>{r.room}</TableCell>
                      <TableCell>{r.name}</TableCell>
                      <TableCell>
                        <StatusBadge status={r.baseline} />
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={r.current} />
                      </TableCell>
                      <TableCell className="text-right">{r.suggested != null ? money(r.suggested) : '—'}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            {(data.unmatched?.length ?? 0) > 0 && (
              <div className="text-sm">
                <p className="font-medium">Not on the move-in checklist</p>
                <ul className="list-disc pl-5 text-muted-foreground">
                  {data.unmatched.map((u: any, i: number) => (
                    <li key={u.id ?? i}>
                      {tr(u.itemName, lang) || u.name} {u.condition && `(${humanize(u.condition)})`}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function DamagesDialog({
  open,
  onOpenChange,
  rows,
  onApply,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  rows: CompareRow[];
  onApply: (items: Array<{ id: string; damageCharge: number; chargeToTenant: boolean }>, target: 'INVOICE' | 'DEPOSIT') => Promise<boolean | void>;
}) {
  const [target, setTarget] = useState<'INVOICE' | 'DEPOSIT'>('INVOICE');
  const [charges, setCharges] = useState<Record<string, { amount: string; charge: boolean }>>({});
  const candidates = rows.filter((r) => r.changed || r.suggested);
  useEffect(() => {
    if (!open) return;
    setCharges(Object.fromEntries(candidates.map((r) => [r.id, { amount: String(r.charged ?? r.suggested ?? 0), charge: true }])));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  return (
    <ActionDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Apply damage charges"
      description="An invoice can be raised once per checklist. Deposit deductions are recorded against the security deposit."
      confirmLabel="Apply"
      wide
      onConfirm={() => {
        const items = Object.entries(charges).map(([id, v]) => ({ id, damageCharge: Number(v.amount || 0), chargeToTenant: v.charge }));
        if (!items.some((i) => i.chargeToTenant && i.damageCharge > 0)) {
          toast.error('Nothing to charge');
          return false;
        }
        return onApply(items, target);
      }}
    >
      <Field label="Charge to">
        <NativeSelect value={target} options={[{ value: 'INVOICE', label: 'New damage invoice' }, { value: 'DEPOSIT', label: 'Security deposit' }]} onChange={(v) => setTarget(v as any)} />
      </Field>
      <div className="space-y-2">
        {candidates.map((r) => {
          const v = charges[r.id] ?? { amount: '0', charge: true };
          return (
            <div key={r.id} className="grid grid-cols-12 items-center gap-2 text-sm">
              <span className="col-span-6">
                {r.name} <span className="text-muted-foreground">· {r.room}</span>
              </span>
              <Input className="col-span-4" type="number" min={0} step="0.01" value={v.amount} onChange={(e) => setCharges({ ...charges, [r.id]: { ...v, amount: e.target.value } })} />
              <label className="col-span-2 flex items-center gap-1 text-xs">
                <input type="checkbox" checked={v.charge} onChange={(e) => setCharges({ ...charges, [r.id]: { ...v, charge: e.target.checked } })} /> Charge
              </label>
            </div>
          );
        })}
      </div>
    </ActionDialog>
  );
}

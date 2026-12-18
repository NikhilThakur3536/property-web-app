'use client';

import { useState } from 'react';
import { FileText, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { get, post, uploadMedia } from '@/lib/finance/http';
import { attempt, useQuery } from '@/components/finance/ui';
import { ActionDialog, Field, NativeSelect, fmtDate } from './shared';

const DOC_TYPES = [
  { value: 'CONTRACT', label: 'Contract' },
  { value: 'ID_COPY', label: 'ID copy' },
  { value: 'ADDENDUM', label: 'Addendum' },
  { value: 'OTHER', label: 'Other' },
];

interface AgreementDocument {
  id: string;
  title: string;
  docType: string;
  url: string | null;
  createdAt?: string;
}

async function listDocuments(agreementId: string): Promise<AgreementDocument[]> {
  const r: any = await get(`/rent/agreement/${encodeURIComponent(agreementId)}/documents`);
  return (Array.isArray(r) ? r : r?.rows ?? r?.documents ?? []).map((d: any) => ({
    id: d.id ?? d.documentId,
    title: d.title || d.media?.fileName || d.media?.originalName || 'Document',
    docType: d.docType ?? 'OTHER',
    url: d.url ?? d.fileUrl ?? d.media?.url ?? null,
    createdAt: d.createdAt,
  }));
}

/** Files attached to a rent agreement (signed contract, ID copies, addenda). */
export function AgreementDocuments({ agreementId }: { agreementId: string }) {
  const { data, loading, reload } = useQuery(() => listDocuments(agreementId), [agreementId]);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<AgreementDocument | null>(null);
  const [docType, setDocType] = useState('CONTRACT');
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const typeLabel = (v: string) => DOC_TYPES.find((d) => d.value === v)?.label ?? v;

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle className="text-base">Documents</CardTitle>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setDocType('CONTRACT');
            setTitle('');
            setFile(null);
            setAdding(true);
          }}
        >
          <Plus className="mr-1 h-4 w-4" /> Add document
        </Button>
      </CardHeader>
      <CardContent className="text-sm">
        {loading ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : !data?.length ? (
          <p className="text-muted-foreground">No documents attached.</p>
        ) : (
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {data.map((d) => (
              <li key={d.id} className="flex items-center gap-3 rounded-lg border p-3">
                <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  {d.url ? (
                    <a href={d.url} target="_blank" rel="noreferrer" className="block truncate font-medium text-emerald-700 hover:underline">
                      {d.title}
                    </a>
                  ) : (
                    <span className="block truncate font-medium">{d.title}</span>
                  )}
                  <span className="text-xs text-muted-foreground">
                    {typeLabel(d.docType)}
                    {d.createdAt ? ` · ${fmtDate(d.createdAt)}` : ''}
                  </span>
                </div>
                <Button size="icon" variant="ghost" className="text-red-600" title="Remove" onClick={() => setRemoving(d)} aria-label="Delete">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <ActionDialog
        open={adding}
        onOpenChange={setAdding}
        title="Add document"
        confirmLabel="Upload"
        onConfirm={async () => {
          if (!file) {
            toast.error('Choose a file');
            return false;
          }
          const ok = await attempt(async () => {
            const media = await uploadMedia(file);
            await post('/rent/agreement/document/add', { rentAgreementId: agreementId, mediaId: media.id, docType, title: title.trim() || file.name });
            return true;
          }, 'Document added');
          if (!ok) return false;
          reload();
        }}
      >
        <Field label="Type">
          <NativeSelect value={docType} onChange={setDocType} options={DOC_TYPES} />
        </Field>
        <Field label="Title">
          <Input value={title} placeholder={file?.name ?? 'Signed contract'} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Field label="File">
          <Input type="file" accept=".pdf,image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </Field>
      </ActionDialog>

      <ActionDialog
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="Remove document"
        description={`Remove "${removing?.title ?? ''}" from this agreement?`}
        confirmLabel="Remove"
        destructive
        onConfirm={async () => {
          if (!removing) return false;
          const ok = await attempt(async () => {
            await post('/rent/agreement/document/remove', { documentId: removing.id });
            return true;
          }, 'Document removed');
          if (!ok) return false;
          reload();
        }}
      />
    </Card>
  );
}

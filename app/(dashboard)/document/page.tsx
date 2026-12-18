'use client';

import { enumLabel } from '@/lib/format';
import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { debounce } from 'lodash';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Plus, Edit, Trash2, FileText, CheckCircle2, XCircle, Eye } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { addDocument, editDocument,removeDocument,listDocuments,clearDocumentError } from '@/redux/slices/documentsSlice';
import { AppDispatch, RootState } from '@/redux/store';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';

const ITEMS_PER_PAGE = 10;

export default function DomainDocumentsPage() {
  const dispatch = useDispatch<AppDispatch>();

  const { documents = [], totalDocuments = 0, loading, error } = useSelector(
    (state: RootState) => state.domainDocument || {}
  );

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const totalPages = Math.max(1, Math.ceil(totalDocuments / ITEMS_PER_PAGE));

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    nameEn: '',
    nameAr: '',
    descriptionEn: '',
    descriptionAr: '',
    type: '' as '' | 'IDENTITY' | 'ADDRESS' | 'OTHER',
    isFrontRequired: true,
    isBackRequired: false,
    isRequired: true,
  });

  const requiredCount = Array.isArray(documents)
  ? documents.filter((d: any) => d.isRequired === true).length
  : 0;

  const getDisplayName = (doc: any) =>
    currentLang === 'ar' && doc.name?.ar ? doc.name.ar : doc.name?.en || '—';

  const docToDelete = deleteId ? documents.find((d: any) => d.id === deleteId) : null;
  const targetConfirmationText = docToDelete ? getDisplayName(docToDelete) : '';

  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      dispatch(
        listDocuments({
          searchKey: term.trim() || undefined,
          offset: 0,
          limit: ITEMS_PER_PAGE,
        })
      );
    }, 500),
    [dispatch]
  );

  const fetchDocuments = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listDocuments({
          searchKey: search?.trim() || undefined,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          limit: ITEMS_PER_PAGE,
        })
      );
    },
    [dispatch]
  );

  useEffect(() => {
    fetchDocuments(page, searchTerm);
  }, [page, fetchDocuments]);

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchDocuments(page);
    }
    return () => debouncedSearch.cancel();
  }, [searchTerm, debouncedSearch, page, fetchDocuments]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearDocumentError());
    }
  }, [error, dispatch]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({
      nameEn: '',
      nameAr: '',
      descriptionEn: '',
      descriptionAr: '',
      type: '',
      isFrontRequired: true,
      isBackRequired: false,
      isRequired: true,
    });
    setErrors({});
    setOpen(true);
  };

  const handleOpenEdit = (doc: any) => {
    setIsEditMode(true);
    setEditingId(doc.id);
    setFormData({
      nameEn: doc.name?.en || '',
      nameAr: doc.name?.ar || '',
      descriptionEn: doc.description?.en || '',
      descriptionAr: doc.description?.ar || '',
      type: doc.type || 'IDENTITY',
      isFrontRequired: doc.isFrontRequired ?? false,
      isBackRequired: doc.isBackRequired ?? false,
      isRequired: doc.isRequired ?? false,
    });
    setErrors({});
    setOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.nameEn.trim()) newErrors.nameEn = 'Name (English) is required';
    if (!formData.nameAr.trim()) newErrors.nameAr = 'Name (Arabic) is required';
    if (!formData.type) newErrors.type = 'Document type is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix all errors');
      return;
    }

    const payload = {
      name: { en: formData.nameEn.trim(), ar: formData.nameAr.trim() },
      type: formData.type,
      description: {
        en: formData.descriptionEn.trim(),
        ar: formData.descriptionAr.trim(),
      },
      isFrontRequired: formData.isFrontRequired,
      isBackRequired: formData.isBackRequired,
      isRequired: formData.isRequired,
    };

    let result;

    if (isEditMode && editingId) {
      result = await dispatch(editDocument({ documentid: editingId, ...payload }));
    } else {
      result = await dispatch(addDocument(payload));
    }

    if (addDocument.fulfilled.match(result) || editDocument.fulfilled.match(result)) {
      setOpen(false);
      fetchDocuments(page, searchTerm);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await dispatch(removeDocument(deleteId));
    setDeleteId(null);
    setConfirmText('');
    if (documents.length === 1 && page > 1) setPage((p) => p - 1);
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Documents</p>
              <span className="text-2xl font-bold mt-2">
                {loading ? <Skeleton className="h-10 w-24" /> : documents.length}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-100">
              <FileText className="h-6 w-6 text-indigo-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Required</p>
              <span className="text-2xl font-bold mt-2">
                {loading ? <Skeleton className="h-10 w-20" /> : requiredCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-teal-100">
              <CheckCircle2 className="h-6 w-6 text-teal-700" />
            </div>
          </CardContent>
        </Card>

        {/* <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Optional</p>
              <span className="text-2xl font-bold mt-2">
                {loading ? <Skeleton className="h-10 w-24" /> : totalDocuments - requiredCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-100">
              <XCircle className="h-6 w-6 text-amber-700" />
            </div>
          </CardContent>
        </Card> */}
      </div>

      {/* Main Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Domain Documents</CardTitle>
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search documents..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Add Document
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Document' : 'Add New Document'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-4 py-4">
                    {/* Name */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label>Name (English) *</Label>
                        <Input
                          value={formData.nameEn}
                          onChange={(e) => setFormData((prev) => ({ ...prev, nameEn: e.target.value }))}
                          placeholder="Passport"
                          className={errors.nameEn ? 'border-red-500' : ''}
                        />
                        {errors.nameEn && <p className="text-sm text-red-500">{errors.nameEn}</p>}
                      </div>
                      <div className="grid gap-2">
                        <Label>Name (Arabic) *</Label>
                        <Input
                          value={formData.nameAr}
                          onChange={(e) => setFormData((prev) => ({ ...prev, nameAr: e.target.value }))}
                          placeholder="جواز سفر"
                          dir="rtl"
                          className={errors.nameAr ? 'border-red-500' : ''}
                        />
                        {errors.nameAr && <p className="text-sm text-red-500">{errors.nameAr}</p>}
                      </div>
                    </div>

                    {/* Description */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label>Description (English)</Label>
                        <Input
                          value={formData.descriptionEn}
                          onChange={(e) => setFormData((prev) => ({ ...prev, descriptionEn: e.target.value }))}
                          placeholder="Government issued passport"
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label>Description (Arabic)</Label>
                        <Input
                          value={formData.descriptionAr}
                          onChange={(e) => setFormData((prev) => ({ ...prev, descriptionAr: e.target.value }))}
                          placeholder="جواز سفر صادر عن الحكومة"
                          dir="rtl"
                        />
                      </div>
                    </div>

                    {/* Type & Switches */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="grid gap-2">
                        <Label>Type *</Label>
                        <select
                          value={formData.type}
                          onChange={(e) =>
                            setFormData((prev) => ({ ...prev, type: e.target.value as any }))
                          }
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        >
                          <option value="">Select type</option>
                          <option value="IDENTITY">Identity</option>
                          <option value="ADDRESS">Address</option>
                          <option value="OTHER">Other</option>
                        </select>
                        {errors.type && <p className="text-sm text-red-500">{errors.type}</p>}
                      </div>

                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <Label>Required for user</Label>
                          <Switch
                            checked={formData.isRequired}
                            onCheckedChange={(checked) =>
                              setFormData((prev) => ({ ...prev, isRequired: checked }))
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label>Front side required</Label>
                          <Switch
                            checked={formData.isFrontRequired}
                            onCheckedChange={(checked) =>
                              setFormData((prev) => ({ ...prev, isFrontRequired: checked }))
                            }
                          />
                        </div>
                        <div className="flex items-center justify-between">
                          <Label>Back side required</Label>
                          <Switch
                            checked={formData.isBackRequired}
                            onCheckedChange={(checked) =>
                              setFormData((prev) => ({ ...prev, isBackRequired: checked }))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleSubmit}
                      disabled={loading}
                      className="bg-emerald-600 hover:bg-emerald-700"
                    >
                      {loading ? 'Saving...' : isEditMode ? 'Update' : 'Create'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-lg border overflow-hidden">
            <Table>
  <TableHeader className="bg-muted/50">
    <TableRow>
      <TableHead>Document Name</TableHead>
      <TableHead>Type</TableHead>
      <TableHead>Required</TableHead>
      <TableHead>Front / Back</TableHead>
      <TableHead className="text-right">Actions</TableHead>
    </TableRow>
  </TableHeader>

  <TableBody>
    {loading ? (
      // ── Loading state ───────────────────────────────
      Array.from({ length: 6 }).map((_, i) => (
        <TableRow key={i}>
          <TableCell><Skeleton className="h-5 w-48" /></TableCell>
          <TableCell><Skeleton className="h-5 w-32" /></TableCell>
          <TableCell><Skeleton className="h-5 w-20" /></TableCell>
          <TableCell><Skeleton className="h-5 w-40" /></TableCell>
          <TableCell><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
        </TableRow>
      ))
    ) : !Array.isArray(documents) ? (
      // ── Safety guard: data is broken ────────────────
      <TableRow>
        <TableCell colSpan={5} className="text-center py-8 text-red-600 font-medium">
          Data error: documents is not an array
        </TableCell>
      </TableRow>
    ) : documents.length === 0 ? (
      // ── Empty state ──────────────────────────────────
      <TableRow>
        <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
          No documents found
        </TableCell>
      </TableRow>
    ) : (
      // ── Normal data rendering ────────────────────────
      documents.map((doc) => (
        <TableRow key={doc.id}>
          <TableCell className="font-medium">{getDisplayName(doc)}</TableCell>
          <TableCell className="text-muted-foreground">{enumLabel(doc.type)}</TableCell>
          <TableCell>
            <Badge variant={doc.isRequired ? 'default' : 'secondary'}>
              {doc.isRequired ? 'Yes' : 'No'}
            </Badge>
          </TableCell>
          <TableCell>
            {doc.isFrontRequired ? 'Front' : '—'}
            {doc.isBackRequired
              ? doc.isFrontRequired
                ? ' + Back'
                : 'Back'
              : ''}
          </TableCell>
          <TableCell className="text-right space-x-2">
            <Button
              size="icon"
              variant="ghost"
              className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
              onClick={() => handleOpenEdit(doc)} aria-label="Edit" title="Edit">
              <Edit className="h-4 w-4" color="white" />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="bg-red-600/70 hover:bg-red-700 rounded-xl"
              onClick={() => setDeleteId(doc.id)} aria-label="Delete" title="Delete">
              <Trash2 className="h-4 w-4" color="white" />
            </Button>
          </TableCell>
        </TableRow>
      ))
    )}
  </TableBody>
</Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-4 flex justify-center">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page > 1) setPage(page - 1);
                      }}
                      className={page === 1 ? 'pointer-events-none opacity-50' : ''}
                    />
                  </PaginationItem>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <PaginationItem key={p}>
                      <PaginationLink
                        href="#"
                        isActive={p === page}
                        onClick={(e) => {
                          e.preventDefault();
                          setPage(p);
                        }}
                      >
                        {p}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (page < totalPages) setPage(page + 1);
                      }}
                      className={page === totalPages ? 'pointer-events-none opacity-50' : ''}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl">Delete Document?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. Users will no longer be able to upload this document type.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {docToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  To confirm, type the document name exactly:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2 break-all">
                  {targetConfirmationText}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-input">Enter name to continue:</Label>
                <Input
                  id="confirm-input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type the document name..."
                  className="font-mono"
                  autoFocus
                />
              </div>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setDeleteId(null);
                setConfirmText('');
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={!isDeleteConfirmed || loading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {loading ? 'Deleting...' : 'Delete Document'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
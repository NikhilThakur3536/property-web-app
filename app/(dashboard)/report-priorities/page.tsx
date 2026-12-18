'use client';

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
import { Search, Plus, Edit, Trash2, AlertCircle, CheckCircle, CircleX } from 'lucide-react';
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
import { toast } from 'sonner';
import {
  listReportPriorities,
  addReportPriority,
  editReportPriority,
  removeReportPriority,
} from '@/redux/actions/domain/reportPriority';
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

export default function ReportPrioritiesTable() {
  const dispatch = useDispatch<AppDispatch>(); // Fixed: Correct AppDispatch type

  const { list, loading, error } = useSelector((state: RootState) => state.reportPriority || {});
  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const priorities = list?.rows || [];
  const total = list?.count || 0;
  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [openDialog, setOpenDialog] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [confirmText, setConfirmText] = useState('');
  const [confirmError, setConfirmError] = useState('');

  const [formData, setFormData] = useState({
    nameEn: '',
    nameAr: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const getDisplayName = (name: { en: string; ar?: string }): string => {
    return currentLang === 'ar' && name.ar ? name.ar : name.en;
  };
  const fetchPriorities = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listReportPriorities({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
        })
      );
    },
    [dispatch]
  );

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchPriorities(1, term);
    }, 500),
    [fetchPriorities]
  );

  const priorityToDelete = deleteId
    ? priorities.find((p: any) => p.id === deleteId)
    : null;

  const targetConfirmationText = priorityToDelete
    ? getDisplayName(priorityToDelete.name)
    : '';

  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchPriorities(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchPriorities]);

  // Handle errors
  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error, dispatch]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.nameEn.trim()) newErrors.nameEn = 'English name is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({ nameEn: '', nameAr: '', status: 'ACTIVE' });
    setErrors({});
    setOpenDialog(true);
  };

  const handleOpenEdit = (priority: any) => {
    setIsEditMode(true);
    setEditingId(priority.id);
    setFormData({
      nameEn: priority.name.en || '',
      nameAr: priority.name.ar || '',
      status: priority.status,
    });
    setErrors({});
    setOpenDialog(true);
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors');
      return;
    }

    const payload = {
      name: {
        en: formData.nameEn.trim(),
        ...(formData.nameAr.trim() && { ar: formData.nameAr.trim() }),
      },
      status: formData.status,
    };

    let result;
    if (isEditMode && editingId) {
      result = await dispatch(editReportPriority({ reportPriorityId: editingId, ...payload }));
    } else {
      result = await dispatch(addReportPriority(payload));
    }

    const success = isEditMode
      ? editReportPriority.fulfilled.match(result)
      : addReportPriority.fulfilled.match(result);

    if (success) {
      toast.success(isEditMode ? 'Priority updated!' : 'Priority added!');
      setOpenDialog(false);
    } else {
      const msg = String((result as any).payload || 'Could not save. This name may already exist.');
      setErrors(p => ({ ...p, nameEn: msg }));
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const result = await dispatch(removeReportPriority({ reportPriorityId: deleteId }));

    if (removeReportPriority.fulfilled.match(result)) {
      toast.success('Priority deleted successfully');
      if (priorities.length === 1 && page > 1) {
        setPage(page - 1);
      }
    }
    setDeleteId(null);
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Priorities</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : total}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-purple-100">
              <AlertCircle className="h-6 w-6 text-purple-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Active</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : priorities.filter(p => p.status === 'ACTIVE').length}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-green-100">
              <CheckCircle className="h-6 w-6 text-green-700"/>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Inactive</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : priorities.filter(p => p.status === 'INACTIVE').length}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-red-100">
              <CircleX className="h-6 w-6 text-red-700"/>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Report Priorities</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search priorities..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Add Priority
                  </Button>
                </DialogTrigger>

                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Priority' : 'Add New Priority'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    <div>
                      <Label>Name (English) *</Label>
                      <Input
                        value={formData.nameEn}
                        maxLength={100}
                        onChange={(e) => setFormData(p => ({ ...p, nameEn: e.target.value }))}
                        placeholder="High"
                        className={errors.nameEn ? 'border-red-500' : ''}
                      />
                      {errors.nameEn && <p className="text-xs text-red-500 mt-1">{errors.nameEn}</p>}
                    </div>

                    <div>
                      <Label>Name (Arabic)</Label>
                      <Input
                        value={formData.nameAr}
                        onChange={(e) => setFormData(p => ({ ...p, nameAr: e.target.value }))}
                        placeholder="عالية"
                        dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                      />
                    </div>

                    <div>
                      <Label>Status</Label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData(p => ({ ...p, status: e.target.value as 'ACTIVE' | 'INACTIVE' }))}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                      </select>
                    </div>
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setOpenDialog(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleSubmit} disabled={loading}>
                      {loading ? 'Saving...' : isEditMode ? 'Update' : 'Create'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right space-x-2">
                        <Skeleton className="h-8 w-8 inline-block" />
                        <Skeleton className="h-8 w-8 inline-block" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : priorities.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                      No report priorities found
                    </TableCell>
                  </TableRow>
                ) : (
                  priorities.map((priority) => (
                    <TableRow key={priority.id}>
                      <TableCell className="font-medium">
                        {getDisplayName(priority.name)}
                      </TableCell>
                      <TableCell>
                        <Badge variant={priority.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {priority.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleOpenEdit(priority)}
                          className="bg-emerald-600 rounded-xl hover:bg-emerald-700" aria-label="Edit" title="Edit">
                          <Edit className="h-4 w-4 text-white" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setDeleteId(priority.id)}
                          className="bg-red-600/70 hover:bg-red-700 rounded-xl" aria-label="Delete" title="Delete">
                          <Trash2 className="h-4 w-4 text-white" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>

        {/* Pagination */}
        <div className="px-4 pb-4">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  href="#"
                  onClick={(e) => { e.preventDefault(); if (page > 1) setPage(page - 1); }}
                  className={page === 1 ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>

              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <PaginationItem key={p}>
                  <PaginationLink
                    href="#"
                    isActive={p === page}
                    onClick={(e) => { e.preventDefault(); setPage(p); }}
                  >
                    {p}
                  </PaginationLink>
                </PaginationItem>
              ))}

              <PaginationItem>
                <PaginationNext
                  href="#"
                  onClick={(e) => { e.preventDefault(); if (page < totalPages) setPage(page + 1); }}
                  className={page === totalPages ? 'pointer-events-none opacity-50' : ''}
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </Card>

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl">Permanently Delete Report Priority?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the priority
              and may affect existing reports.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {priorityToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  To confirm deletion, type the priority name exactly as shown:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2 break-all">
                  {targetConfirmationText}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-priority-input">
                  Enter the name above to continue:
                </Label>
                <Input
                  id="confirm-priority-input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type the priority name..."
                  className="font-mono"
                  autoFocus
                />
                {confirmError && (
                  <p className="text-sm text-red-600">{confirmError}</p>
                )}
              </div>
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setDeleteId(null);
                setConfirmText('');
                setConfirmError('');
              }}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={!isDeleteConfirmed || loading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {loading ? 'Deleting...' : 'Delete Priority'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
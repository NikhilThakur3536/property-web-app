'use client';

import { useState, useCallback, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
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
  listServiceProviderDepartments,
  addServiceProviderDepartment,
  editServiceProviderDepartment,
  removeServiceProviderDepartment,
} from '@/redux/actions/domain/serviceProviderDepartment';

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

export default function ServiceProviderDepartmentsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { list: departments = [], totalCount = 0, loading, error } = useSelector(
    (state: RootState) => state.serviceProviderDepartment || {}
  );

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [openDialog, setOpenDialog] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [confirmText, setConfirmText] = useState('');

  const [formData, setFormData] = useState({
    nameEn: '',
    nameAr: '',
    code: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  const getDisplayName = (name: { en: string; ar?: string }) => {
    return currentLang === 'ar' && name.ar ? name.ar : name.en;
  };

  const fetchDepartments = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listServiceProviderDepartments({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
        })
      );
    },
    [dispatch]
  );

  useEffect(() => {
    const delay = searchTerm.trim() === '' ? 0 : 500; 

    const timer = setTimeout(() => {
      setPage(1);
      fetchDepartments(1, searchTerm);
    }, delay);

    return () => clearTimeout(timer);
  }, [searchTerm, fetchDepartments]);

  useEffect(() => {
    if (searchTerm.trim() === '') {
      fetchDepartments(page);
    } else {
      fetchDepartments(page, searchTerm);
    }
  }, [page]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.nameEn.trim()) newErrors.nameEn = 'English name is required';
    if (!formData.code.trim()) newErrors.code = 'Code is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({ nameEn: '', nameAr: '', code: '', status: 'ACTIVE' });
    setErrors({});
    setOpenDialog(true);
  };

  const handleOpenEdit = (dept: any) => {
    setIsEditMode(true);
    setEditingId(dept.id);
    setFormData({
      nameEn: dept.name.en || '',
      nameAr: dept.name.ar || '',
      code: dept.code || '',
      status: dept.status,
    });
    setErrors({});
    setOpenDialog(true);
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the form errors');
      return;
    }

    const payload = {
      name: {
        en: formData.nameEn.trim(),
        ...(formData.nameAr.trim() && { ar: formData.nameAr.trim() }),
      },
      code: formData.code.trim(),
      ...(isEditMode && { status: formData.status }),
    };

    const result = isEditMode && editingId
      ? await dispatch(editServiceProviderDepartment({ serviceProviderDepartmentId: editingId, ...payload }))
      : await dispatch(addServiceProviderDepartment(payload));

    const success = isEditMode
      ? editServiceProviderDepartment.fulfilled.match(result)
      : addServiceProviderDepartment.fulfilled.match(result);

    if (success) {
      toast.success(isEditMode ? 'Department updated!' : 'Department added!');
      setOpenDialog(false);
      fetchDepartments(page, searchTerm); 
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const result = await dispatch(
      removeServiceProviderDepartment({ serviceProviderDepartmentId: deleteId })
    );

    if (removeServiceProviderDepartment.fulfilled.match(result)) {
      toast.success('Department deleted');
      if (departments.length === 1 && page > 1) setPage(page - 1);
      else fetchDepartments(page, searchTerm);
    }

    setDeleteId(null);
    setConfirmText('');
  };

  const departmentToDelete = departments.find((d) => d.id === deleteId);
  const targetConfirmationText = departmentToDelete ? getDisplayName(departmentToDelete.name) : '';
  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Departments</p>
              <p className="text-2xl font-bold">{loading ? <Skeleton className="h-10 w-20" /> : totalCount}</p>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-100">
              <AlertCircle className="h-6 w-6 text-blue-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Active</p>
              <p className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : departments.filter(d => d.status === 'ACTIVE').length}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-green-100">
              <CheckCircle className="h-6 w-6 text-green-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Inactive</p>
              <p className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : departments.filter(d => d.status === 'INACTIVE').length}
              </p>
            </div>
            <div className="p-2.5 rounded-xl bg-red-100">
              <CircleX className="h-6 w-6 text-red-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Service Provider Departments</CardTitle>

            <div className="flex flex-wrap items-center gap-4">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search departments..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Add Department
                  </Button>
                </DialogTrigger>

                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Department' : 'Add New Department'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    <div>
                      <Label>Name (English) *</Label>
                      <Input
                        value={formData.nameEn}
                        onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                        placeholder="Maintenance"
                        className={errors.nameEn ? 'border-red-500' : ''}
                      />
                      {errors.nameEn && <p className="text-xs text-red-500 mt-1">{errors.nameEn}</p>}
                    </div>

                    <div>
                      <Label>Name (Arabic)</Label>
                      <Input
                        value={formData.nameAr}
                        onChange={(e) => setFormData({ ...formData, nameAr: e.target.value })}
                        placeholder="صيانة"
                        dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                      />
                    </div>

                    <div>
                      <Label>Code *</Label>
                      <Input
                        value={formData.code}
                        onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                        placeholder="MTN001"
                        className={errors.code ? 'border-red-500' : ''}
                      />
                      {errors.code && <p className="text-xs text-red-500 mt-1">{errors.code}</p>}
                    </div>

                    {isEditMode && (
                      <div>
                        <Label>Status</Label>
                        <select
                          value={formData.status}
                          onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                        >
                          <option value="ACTIVE">Active</option>
                          <option value="INACTIVE">Inactive</option>
                        </select>
                      </div>
                    )}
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
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-5 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-16 inline-block" /></TableCell>
                    </TableRow>
                  ))
                ) : departments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-8 text-muted-foreground">
                      No departments found
                    </TableCell>
                  </TableRow>
                ) : (
                  departments.map((dept) => (
                    <TableRow key={dept.id}>
                      <TableCell className="font-medium">{getDisplayName(dept.name)}</TableCell>
                      <TableCell>
                        <code className="text-sm font-mono bg-muted px-2 py-1 rounded">
                          {dept.code}
                        </code>
                      </TableCell>
                      <TableCell>
                        <Badge variant={dept.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {dept.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleOpenEdit(dept)}
                          className="hover:bg-emerald-100" aria-label="Edit" title="Edit">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setDeleteId(dept.id)}
                          className="hover:bg-red-100" aria-label="Delete" title="Delete">
                          <Trash2 className="h-4 w-4 text-red-600" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="mt-4 flex justify-center">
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
        </CardContent>
      </Card>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Department?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the department.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {departmentToDelete && (
            <div className="my-4 p-4 bg-orange-50 border border-orange-200 rounded-lg">
              <p className="text-sm">
                Type <strong className="font-mono">{targetConfirmationText}</strong> to confirm:
              </p>
              <Input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="Enter name..."
                className="mt-2 font-mono"
                autoFocus
              />
            </div>
          )}

          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setDeleteId(null);
              setConfirmText('');
            }}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={!isDeleteConfirmed || loading}
              className="bg-destructive hover:bg-destructive/90"
            >
              {loading ? 'Deleting...' : 'Delete Department'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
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
import { Search, Plus, Edit, Trash2, Building, CheckCircle2, Users } from 'lucide-react';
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
import { normalizePhone } from '@/lib/format';
import api from '@/lib/axiosInstance';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  listServiceProviders,
  addServiceProvider,
  editServiceProvider,
  removeServiceProvider,
} from '@/redux/actions/domain/serviceProvider';
import { listHomeServices } from '@/redux/actions/domain/homeService';
import { AppDispatch, RootState } from '@/redux/store';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';
import { listServiceProviderDepartments } from '@/redux/actions/domain/serviceProviderDepartment';

const ITEMS_PER_PAGE = 10;

export default function ServiceProvidersTable() {
  const dispatch = useDispatch<AppDispatch>();

  const {
    list,
    count,
    loading,
    error,
    addLoading,
    addError,
    editLoading,
    editError,
    removeLoading,
    removeError,
  } = useSelector((state: RootState) => state.serviceProvider || {});

  const currentLang = useSelector(
    (state: RootState) => (state.language?.code || 'en') as 'en' | 'ar'
  );

  const { list: departments = [], totalCount = 0, loading:departmentLoading, error:deepartmnetError } = useSelector(
    (state: RootState) => state.serviceProviderDepartment || {}
  );

  const { list:homeServiceList, loading:homeServiceLoading, error:homeServiceError, addSuccess, editSuccess, removeSuccess } = useSelector(
    (state: RootState) => state.homeService || {}
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [confirmText, setConfirmText] = useState('');
  const [confirmError, setConfirmError] = useState('');

  const [formData, setFormData] = useState({
    serviceId: '', 
    departmentId:'',       
    nameEn: '',
    nameAr: '',
    phone: '',
    email: '',
  });

  // Counters come from the full dataset (not just the current page) and refresh after every change.
  const [statusTotals, setStatusTotals] = useState<{ total: number; active: number } | null>(null);
  const refreshTotals = useCallback(async () => {
    try {
      const res = await api.post('/service/provider/list', { limit: 1000, offset: 0 });
      const rows: any[] = res.data?.data?.rows ?? [];
      setStatusTotals({ total: res.data?.data?.count ?? rows.length, active: rows.filter((r) => r.status === 'ACTIVE').length });
    } catch {
      setStatusTotals(null);
    }
  }, []);
  useEffect(() => {
    refreshTotals();
  }, [refreshTotals, count]);
  const activeCount = statusTotals?.active ?? (list?.filter((sp: any) => sp.status === 'ACTIVE').length || 0);
  const totalAll = statusTotals?.total ?? count;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  useEffect(()=>{
    if(open){
      dispatch(listHomeServices({limit:20,offset:0}))
      dispatch(listServiceProviderDepartments({limit:20,offset:0}))
    }  
  },[open])


  const fetchProviders = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listServiceProviders({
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
      fetchProviders(1, term);
    }, 500),
    [fetchProviders]
  );

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchProviders(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchProviders]);

  useEffect(() => {
    if (error) toast.error(error);
    if (addError) toast.error(addError);
    if (editError) toast.error(editError);
    if (removeError) toast.error(removeError);
  }, [error, addError, editError, removeError, dispatch]);

  const getDisplayName = (provider: any): string => {
    return currentLang === 'ar' && provider.name?.ar
      ? provider.name.ar
      : provider.name?.en || '—';
  };

  const providerToDelete = deleteId
    ? list?.find((p: any) => p.id === deleteId)
    : null;

  const targetConfirmationText = providerToDelete
    ? getDisplayName(providerToDelete)
    : '';

  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({ serviceId: '', nameEn: '', nameAr: '', phone: '', email: '',departmentId:"" });
    setErrors({});
    setOpen(true);
  };

  const handleOpenEdit = (provider: any) => {
    setIsEditMode(true);
    setEditingId(provider.id);
    setFormData({
      serviceId: provider.serviceId || '',
      nameEn: provider.name?.en || '',
      nameAr: provider.name?.ar || '',
      phone: provider.phone || '',
      email: provider.email || '',
      departmentId:provider.departmentId || ''
    });
    setErrors({});
    setOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.serviceId) newErrors.serviceId = 'Please select a service';
    if (!formData.nameEn.trim()) newErrors.nameEn = 'Name (English) is required';
    if (!formData.phone.trim()) newErrors.phone = 'Phone is required';
    else if (!/^\+?(?=(?:.*\d){7})[0-9 ()-]{7,20}$/.test(formData.phone.trim())) newErrors.phone = 'Enter a valid phone number (7-20 characters, at least 7 digits)';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) newErrors.email = 'Enter a valid email address';
    if (!formData.departmentId) newErrors.departmentId = 'Please select a department';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    const payload = {
      serviceId: formData.serviceId, 
      name: {
        en: formData.nameEn.trim(),
        ...(formData.nameAr.trim() && { ar: formData.nameAr.trim() }),
      },
      phone: normalizePhone(formData.phone),
      email: formData.email.trim(),
      departmentId:formData.departmentId
    };

    let result;
    if (isEditMode && editingId) {
      result = await dispatch(editServiceProvider({ serviceProviderId: editingId, ...payload }));
    } else {
      result = await dispatch(addServiceProvider(payload));
    }

    const success = isEditMode
      ? editServiceProvider.fulfilled.match(result)
      : addServiceProvider.fulfilled.match(result);

    if (success) {
      toast.success(isEditMode ? 'Provider updated!' : 'Provider added!');
      setOpen(false);
      fetchProviders(page, searchTerm);
      refreshTotals();
    } else {
      const msg = String((result as any).payload || 'Could not save this provider.');
      setErrors((p) => ({ ...p, ...(/email/i.test(msg) ? { email: msg } : /phone/i.test(msg) ? { phone: msg } : {}) }));
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const result = await dispatch(removeServiceProvider({ serviceProviderId: deleteId }));

    if (removeServiceProvider.fulfilled.match(result)) {
      toast.success('Provider deleted successfully');
      if (list.length === 1 && page > 1) setPage(page - 1);
      else fetchProviders(page, searchTerm);
    }
    setDeleteId(null);
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Providers</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-purple-100">
              <Building className="h-6 w-6 text-purple-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Active</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : activeCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-teal-100">
              <CheckCircle2 className="h-6 w-6 text-teal-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Inactive</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : totalAll - activeCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-gray-100">
              <Users className="h-6 w-6 text-gray-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Service Providers</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search providers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Add Provider
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Provider' : 'Add New Provider'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    <div className='flex gap-52'>
                    <div>
                      <Label>Service *</Label>
                      <Select
                        value={formData.serviceId}
                        onValueChange={(v) => setFormData(p => ({ ...p, serviceId: v }))}
                      >
                        <SelectTrigger className={errors.serviceId ? 'border-red-500' : ''}>
                          <SelectValue placeholder="Select a home service" />
                        </SelectTrigger>
                        <SelectContent>
                          {homeServiceList?.rows?.map((svc) => (
                            <SelectItem key={svc.id} value={svc.id}>
                              {(currentLang === 'ar' ? svc.title.ar : svc.title.en)}{(svc as any).building?.name?.en ? ` — ${(svc as any).building.name.en}` : (svc as any).buildingTower?.name?.en ? ` — ${(svc as any).buildingTower.name.en}` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.serviceId && <p className="text-xs text-red-500 mt-1">{errors.serviceId}</p>}
                    </div>
                    <div>
                      <Label>Department *</Label>
                      <Select
                        value={formData.departmentId}
                        onValueChange={(v) => setFormData(p => ({ ...p, departmentId: v }))}
                      >
                        <SelectTrigger className={errors.departmentId ? 'border-red-500' : ''}>
                          <SelectValue placeholder="Select a department" />
                        </SelectTrigger>
                        <SelectContent>
                          {departments?.map((dep) => (
                            <SelectItem key={dep.id} value={dep.id}>
                              {currentLang === 'ar' ? dep.name.ar : dep.name.en}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.departmentId && <p className="text-xs text-red-500 mt-1">{errors.departmentId}</p>}
                    </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Name (English) *</Label>
                        <Input
                          value={formData.nameEn}
                          maxLength={100}
                          onChange={(e) => setFormData(p => ({ ...p, nameEn: e.target.value }))}
                          placeholder="ABC Cleaning Co."
                          className={errors.nameEn ? 'border-red-500' : ''}
                        />
                        {errors.nameEn && <p className="text-xs text-red-500 mt-1">{errors.nameEn}</p>}
                      </div>
                      <div>
                        <Label>Name (Arabic)</Label>
                        <Input
                          value={formData.nameAr}
                          onChange={(e) => setFormData(p => ({ ...p, nameAr: e.target.value }))}
                          placeholder="شركة تنظيف أبك"
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>

                    <div>
                      <Label>Phone *</Label>
                      <Input
                        value={formData.phone}
                        onChange={(e) => setFormData(p => ({ ...p, phone: e.target.value }))}
                        placeholder="+971 50 123 4567"
                        className={errors.phone ? 'border-red-500' : ''}
                      />
                      {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
                    </div>

                    <div>
                      <Label>Email *</Label>
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
                        placeholder="contact@abccleaning.com"
                        className={errors.email ? 'border-red-500' : ''}
                      />
                      {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                    </div>
                    
                  </div>

                  <DialogFooter>
                    <Button onClick={handleSubmit} disabled={addLoading || editLoading}>
                      {addLoading || editLoading ? 'Saving...' : isEditMode ? 'Update' : 'Create'}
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
                  <TableHead>Service</TableHead>
                  <TableHead>Provider Name</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-64" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : list?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      No service providers found
                    </TableCell>
                  </TableRow>
                ) : (
                  list?.map((provider: any) => (
                    <TableRow key={provider.id}>
                      <TableCell className="font-medium">
                        {provider.homeService?.title?.[currentLang]}
                      </TableCell>  
                      <TableCell className="font-medium">{getDisplayName(provider)}</TableCell>
                      <TableCell>{provider.phone || '—'}</TableCell>
                      <TableCell>{provider.email || '—'}</TableCell>
                      <TableCell>
                        <Badge variant={provider.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {provider.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                          onClick={() => handleOpenEdit(provider)} aria-label="Edit" title="Edit">
                          <Edit className="h-4 w-4 text-white" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                          onClick={() => setDeleteId(provider.id)} aria-label="Delete" title="Delete">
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
            <AlertDialogTitle className="text-xl">Permanently Delete Service Provider?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the provider
              and remove them from all service assignments.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {providerToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  To confirm deletion, type the provider name exactly as shown:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2 break-all">
                  {targetConfirmationText}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-provider-input">
                  Enter the name above to continue:
                </Label>
                <Input
                  id="confirm-provider-input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type the provider name..."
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
              disabled={!isDeleteConfirmed || removeLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {removeLoading ? 'Deleting...' : 'Delete Provider'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
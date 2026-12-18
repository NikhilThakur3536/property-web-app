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
import { Users, Search, UserPlus, Edit, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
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
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  listBuildingManagers,
  addBuildingManager,
  editBuildingManager,
  removeBuildingManager,
  type BuildingManager,
  type ListBuildingManagersPayload,
} from '@/redux/actions/buildingManager';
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

export default function BuildingManagersTable() {
  const dispatch = useDispatch<AppDispatch>();
  const { buildingManagers, count, loading, actionLoading } = useSelector(
    (state: RootState) => state.buildingManager
  );

  const currentLang = useSelector((state: RootState) => state.language.code || 'en') as 'en' | 'ar';

  console.log("current lang",currentLang)

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmText, setConfirmText] = useState('');
  const [confirmError, setConfirmError] = useState('');

  const managerToDelete = deleteId
    ? buildingManagers.find(m => m.id === deleteId)
    : null;

  const targetText = managerToDelete
    ? (managerToDelete.email || 
      `${managerToDelete.firstName?.[currentLang] || managerToDelete.firstName?.en || ''} ${
        managerToDelete.lastName?.[currentLang] || managerToDelete.lastName?.en || ''
      }`.trim())
    : '';

  const isDeleteConfirmed = confirmText.trim() === managerToDelete?.email?.trim() || confirmText.trim() === targetText.trim();

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    homeAddress: '',
    deliveryAddress: '',
    password: '',
  });

  const activeCount = buildingManagers.filter(m => m.status === 'ACTIVE').length;
  const inactiveCount = buildingManagers.filter(m => m.status === 'INACTIVE').length;
  const totalPages = Math.max(1, Math.ceil((count || 0) / ITEMS_PER_PAGE));

  const fetchBuildingManagers = useCallback((currentPage: number, search?: string) => {
    const payload: ListBuildingManagersPayload = {
      limit: ITEMS_PER_PAGE,
      offset: (currentPage - 1) * ITEMS_PER_PAGE,
      searchKey: search || undefined,
    };
    dispatch(listBuildingManagers(payload));
  }, [dispatch]);

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchBuildingManagers(1, term);
    }, 500),
    [fetchBuildingManagers]
  );

  useEffect(() => {
    if (searchTerm.trim()) debouncedSearch(searchTerm.trim());
    else {
      setPage(1);
      fetchBuildingManagers(1);
    }
  }, [searchTerm]);

  useEffect(() => {
    fetchBuildingManagers(page, searchTerm.trim() || undefined);
  }, [page]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({
      firstName: '',
      lastName: '',
      email: '',
      phoneNumber: '',
      homeAddress: '',
      deliveryAddress: '',
      password: '',
    });
    setErrors({});
    setOpen(true);
  };

  const handleOpenEdit = (manager: BuildingManager) => {
    setIsEditMode(true);
    setEditingId(manager.id);

    setFormData({
      firstName: manager.firstName?.[currentLang] || manager.firstName?.en || '',
      lastName: manager.lastName?.[currentLang] || manager.lastName?.en || '',
      email: manager.email || '',
      phoneNumber: manager.phoneNumber || '',
      homeAddress: manager.homeAddress?.city || '',
      deliveryAddress: manager.deliveryAddress?.city || '',
      password: '',
    });
    setOpen(true);
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    const payload: any = {
      firstName: { [currentLang]: formData.firstName.trim() },
      lastName: { [currentLang]: formData.lastName.trim() },
      email: formData.email.trim(),
      phoneNumber: `+971${formData.phoneNumber.trim()}`,
      homeAddress: { city: formData.homeAddress.trim() },
      deliveryAddress: { city: formData.deliveryAddress.trim() },
    };

    if (!isEditMode) {
      payload.password = formData.password;
    }

    const result = isEditMode
      ? await dispatch(editBuildingManager({ buildingManagerId: editingId!, ...payload }))
      : await dispatch(addBuildingManager({ ...payload, password: formData.password }));

    if (result.meta.requestStatus === 'fulfilled') {
      toast.success(isEditMode ? 'Manager updated!' : 'Manager added!');
      setOpen(false);
      fetchBuildingManagers(page, searchTerm);
    } else {
      const errMessage=result.payload;
      toast.error(errMessage as string||'Operation failed');
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!formData.firstName.trim()) newErrors.firstName = 'First Name is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Invalid email format';
    if (!formData.phoneNumber.trim()) newErrors.phoneNumber = 'Phone number is required';
    else if (!/^\d{9}$/.test(formData.phoneNumber.trim())) newErrors.phoneNumber = 'Must be 9 digits';
    if (!isEditMode && !formData.password.trim()) newErrors.password = 'Password is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const result = await dispatch(removeBuildingManager({ buildingManagerId: deleteId }));
    if (removeBuildingManager.fulfilled.match(result)) {
      toast.success('Deleted successfully');
      fetchBuildingManagers(page, searchTerm);
    } else {
      toast.error('Delete failed');
    }
    setDeleteId(null);
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Managers</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-100">
              <Users className="h-6 w-6 text-rose-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Active Managers</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : activeCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-teal-100">
              <Users className="h-6 w-6 text-teal-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Inactive Managers</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : inactiveCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-fuchsia-100">
              <Users className="h-6 w-6 text-fuchsia-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Building Managers</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600">
                    <UserPlus className="h-4 w-4" /> Add Manager
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit' : 'Add'} Building Manager
                    </DialogTitle>
                    <p className="text-sm text-muted-foreground">
                      Editing in: <strong>{currentLang === 'ar' ? 'Arabic' : 'English'}</strong>
                    </p>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>First Name *</Label>
                        <Input
                          value={formData.firstName}
                          onChange={(e) => setFormData(p => ({ ...p, firstName: e.target.value }))}
                          placeholder={currentLang === 'ar' ? 'الاسم الأول' : 'First Name'}
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                          className={errors.firstName ? 'border-red-500' : ''}
                        />
                        {errors.firstName && <p className="text-xs text-red-500 mt-1">{errors.firstName}</p>}
                      </div>
                      <div>
                        <Label>Last Name</Label>
                        <Input
                          value={formData.lastName}
                          onChange={(e) => setFormData(p => ({ ...p, lastName: e.target.value }))}
                          placeholder={currentLang === 'ar' ? 'اسم العائلة' : 'Last Name'}
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>

                    <div>
                      <Label>Email *</Label>
                      <Input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
                        className={errors.email ? 'border-red-500' : ''}
                      />
                      {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                    </div>

                    <div>
                      <Label>Phone Number *</Label>
                        <div className="flex">
                          <div className="inline-flex items-center px-3 text-gray-700 bg-gray-100 border border-r-0 border-gray-300 rounded-l-md text-sm font-medium">
                            +971
                          </div>
                          <Input
                            type="tel"
                            value={formData.phoneNumber}
                            onChange={(e) => {
                              const value = e.target.value.replace(/\D/g, '').slice(0, 9);
                              setFormData(prev => ({ ...prev, phoneNumber: value }));
                            }}
                            placeholder="501234567"
                            className={`rounded-l-none border-l-0 focus-visible:ring-0 focus-visible:ring-offset-0 ${
                              errors.phoneNumber ? 'border-red-500' : ''
                            }`}
                            maxLength={9}
                          />
                        </div>
                    </div>

                    {!isEditMode && (
                      <div>
                        <Label>Password *</Label>
                        <Input
                          type="password"
                          value={formData.password}
                          onChange={(e) => setFormData(p => ({ ...p, password: e.target.value }))}
                          className={errors.password ? 'border-red-500' : ''}
                        />
                        {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
                      </div>
                    )}

                    <div>
                      <Label>Home Address (City)</Label>
                      <Textarea
                        value={formData.homeAddress}
                        onChange={(e) => setFormData(p => ({ ...p, homeAddress: e.target.value }))}
                        placeholder="e.g. Al Ain, UAE"
                      />
                    </div>

                    <div>
                      <Label>Delivery Address (City)</Label>
                      <Textarea
                        value={formData.deliveryAddress}
                        onChange={(e) => setFormData(p => ({ ...p, deliveryAddress: e.target.value }))}
                        placeholder="e.g. Al Ain, UAE"
                      />
                    </div>
                  </div>

                  <DialogFooter>
                    <Button onClick={handleSubmit} disabled={actionLoading}>
                      {actionLoading ? 'Saving...' : isEditMode ? 'Update' : 'Create'}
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
              <TableHeader className='bg-gray-100'>
                <TableRow>
                  <TableHead>Building Manager</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : buildingManagers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      {searchTerm.trim() ? 'No results match your search' : 'No building managers found'}
                    </TableCell>
                  </TableRow>
                ) : buildingManagers.map((manager) => (
                  <TableRow key={manager.id}>
                    <TableCell className="font-medium">
                      {manager.firstName?.[currentLang] || manager.firstName?.en || '—'}{' '}
                      {manager.lastName?.[currentLang] || manager.lastName?.en || ''}
                    </TableCell>
                    <TableCell>{manager.email}</TableCell>
                    <TableCell>{manager.phoneNumber}</TableCell>
                    <TableCell>
                      <Badge variant={manager.status === 'ACTIVE' ? 'default' : 'secondary'}>
                        {manager.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button size="icon" variant="ghost" className='bg-emerald-600 rounded-xl' onClick={() => handleOpenEdit(manager)} aria-label="Edit" title="Edit">
                        <Edit className="h-4 w-4" color='white' />
                      </Button>
                      <Button size="icon" variant="ghost" className='bg-red-600/70 rounded-xl' onClick={() => setDeleteId(manager.id)} aria-label="Delete" title="Delete">
                        <Trash2 className="h-4 w-4" color='white' />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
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

      {/* GitHub-style Delete Confirmation Dialog */}
<AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
  <AlertDialogContent className="max-w-md">
    <AlertDialogHeader>
      <AlertDialogTitle className="text-xl">Delete Building Manager</AlertDialogTitle>
      <AlertDialogDescription>
        This action <strong>cannot be undone</strong>. This will permanently delete the building manager
        and remove them from all associated buildings.
      </AlertDialogDescription>
    </AlertDialogHeader>

    {deleteId && (
      <div className="space-y-4 py-4">
        <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
          <p className="text-sm font-medium text-orange-900">
            To confirm deletion, type the manager's full name or email below:
          </p>
          <p className="text-sm text-orange-800 mt-1 font-mono">
            {buildingManagers.find(m => m.id === deleteId)?.email ||
             `${buildingManagers.find(m => m.id === deleteId)?.firstName?.[currentLang] || ''} ${
               buildingManagers.find(m => m.id === deleteId)?.lastName?.[currentLang] || ''
             }`.trim()}
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirm-delete-input">
            Enter the email or name above to continue:
          </Label>
          <Input
            id="confirm-delete-input"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Type here to confirm..."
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
      <AlertDialogCancel onClick={() => {
        setDeleteId(null);
        setConfirmText('');
        setConfirmError('');
      }}>
        Cancel
      </AlertDialogCancel>
      <AlertDialogAction
        onClick={handleDelete}
        disabled={!isDeleteConfirmed || actionLoading}
        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
      >
        {actionLoading ? 'Deleting...' : 'Delete Manager'}
      </AlertDialogAction>
    </AlertDialogFooter>
  </AlertDialogContent>
</AlertDialog>
    </div>
  );
}
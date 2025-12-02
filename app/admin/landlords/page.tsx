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
import { UserCheck, Search, Plus, Edit, Trash2 } from 'lucide-react';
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
  listLandlords,
  addLandlord,
  editLandlord,
  removeLandlord,
} from '@/redux/actions/domain/landlord';
import { AppDispatch, RootState } from '@/redux/store';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const ITEMS_PER_PAGE = 10;

export default function LandlordsTable() {
  const dispatch = useDispatch<AppDispatch>();

  // Correct Redux state from landlord slice
  const { landlords, count, loading, actionLoading, error } = useSelector(
    (state: RootState) => state.landlord || {}
  );

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  // Local state
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    firstNameEn: '',
    firstNameAr: '',
    lastNameEn: '',
    lastNameAr: '',
    email: '',
    phoneNumber: '',
    homeAddressCity: '',
    homeAddressArea: '',
    homeAddressStreet: '',
    deliveryAddressCity: '',
    deliveryAddressArea: '',
    deliveryAddressStreet: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
  });

  const activeCount = landlords.filter((l: any) => l.status === 'ACTIVE').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  // Fetch landlords with pagination and search
  const fetchLandlords = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listLandlords({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
        })
      );
    },
    [dispatch]
  );

  // Debounced search
  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchLandlords(1, term);
    }, 500),
    [fetchLandlords]
  );

  // Initial load + pagination + search effect
  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchLandlords(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchLandlords]);

  // Show error toast if any
  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({
      firstNameEn: '',
      firstNameAr: '',
      lastNameEn: '',
      lastNameAr: '',
      email: '',
      phoneNumber: '',
      homeAddressCity: '',
      homeAddressArea: '',
      homeAddressStreet: '',
      deliveryAddressCity: '',
      deliveryAddressArea: '',
      deliveryAddressStreet: '',
      status: 'ACTIVE',
    });
    setErrors({});
    setOpen(true);
  };

  const handleOpenEdit = (landlord: any) => {
    setIsEditMode(true);
    setEditingId(landlord.id);
    setFormData({
      firstNameEn: landlord.firstName?.en || '',
      firstNameAr: landlord.firstName?.ar || '',
      lastNameEn: landlord.lastName?.en || '',
      lastNameAr: landlord.lastName?.ar || '',
      email: landlord.email || '',
      phoneNumber: landlord.phoneNumber || '',
      homeAddressCity: landlord.homeAddress?.city || '',
      homeAddressArea: landlord.homeAddress?.area || '',
      homeAddressStreet: landlord.homeAddress?.street || '',
      deliveryAddressCity: landlord.deliveryAddress?.city || '',
      deliveryAddressArea: landlord.deliveryAddress?.area || '',
      deliveryAddressStreet: landlord.deliveryAddress?.street || '',
      status: landlord.status,
    });
    setErrors({});
    setOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.firstNameEn.trim()) newErrors.firstNameEn = 'First name (EN) is required';
    if (!formData.lastNameEn.trim()) newErrors.lastNameEn = 'Last name (EN) is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email))
      newErrors.email = 'Invalid email format';
    if (!formData.phoneNumber.trim()) newErrors.phoneNumber = 'Phone number is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    const payload = {
      firstName: {
        en: formData.firstNameEn.trim(),
        ...(formData.firstNameAr.trim() && { ar: formData.firstNameAr.trim() }),
      },
      lastName: {
        en: formData.lastNameEn.trim(),
        ...(formData.lastNameAr.trim() && { ar: formData.lastNameAr.trim() }),
      },
      email: formData.email.trim(),
      phoneNumber: formData.phoneNumber.trim(),
      homeAddress: {
        city: formData.homeAddressCity.trim(),
        ...(formData.homeAddressArea.trim() && { area: formData.homeAddressArea.trim() }),
        ...(formData.homeAddressStreet.trim() && { street: formData.homeAddressStreet.trim() }),
      },
      deliveryAddress: {
        city: formData.deliveryAddressCity.trim(),
        ...(formData.deliveryAddressArea.trim() && { area: formData.deliveryAddressArea.trim() }),
        ...(formData.deliveryAddressStreet.trim() && { street: formData.deliveryAddressStreet.trim() }),
      },
    };

    let result;
    if (isEditMode && editingId) {
      result = await dispatch(editLandlord({ landLordId: editingId, ...payload }));
    } else {
      result = await dispatch(addLandlord(payload));
    }

    if (addLandlord.fulfilled.match(result) || editLandlord.fulfilled.match(result)) {
      toast.success(isEditMode ? 'Landlord updated successfully!' : 'Landlord added successfully!');
      setOpen(false);
      fetchLandlords(page, searchTerm);
    } else {
      toast.error(result.payload || 'Operation failed');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const result = await dispatch(removeLandlord({ landLordId: deleteId }));

    if (removeLandlord.fulfilled.match(result)) {
      toast.success('Landlord deleted successfully');
      if (landlords.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        fetchLandlords(page, searchTerm);
      }
    } else {
      toast.error(result.payload || 'Failed to delete landlord');
    }
    setDeleteId(null);
  };

  const getFullName = (landlord: any): string => {
    const first = currentLang === 'ar' && landlord.firstName?.ar ? landlord.firstName.ar : landlord.firstName?.en || '';
    const last = currentLang === 'ar' && landlord.lastName?.ar ? landlord.lastName.ar : landlord.lastName?.en || '';
    return `${first} ${last}`.trim() || '—';
  };

  return (
    <div className="space-y-8 p-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Landlords</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-blue-100">
              <UserCheck className="h-8 w-8 text-blue-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Active</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : activeCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-teal-100">
              <UserCheck className="h-8 w-8 text-teal-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Inactive</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count - activeCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-orange-100">
              <UserCheck className="h-8 w-8 text-orange-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="p-4">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold">Landlords</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search landlords..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Add Landlord
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Landlord' : 'Add New Landlord'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    {/* First & Last Name */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>First Name (English) *</Label>
                        <Input
                          value={formData.firstNameEn}
                          onChange={(e) => setFormData((p) => ({ ...p, firstNameEn: e.target.value }))}
                          placeholder="John"
                          className={errors.firstNameEn ? 'border-red-500' : ''}
                        />
                        {errors.firstNameEn && <p className="text-xs text-red-500 mt-1">{errors.firstNameEn}</p>}
                      </div>
                      <div>
                        <Label>First Name (Arabic)</Label>
                        <Input
                          value={formData.firstNameAr}
                          onChange={(e) => setFormData((p) => ({ ...p, firstNameAr: e.target.value }))}
                          placeholder="جون"
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Last Name (English) *</Label>
                        <Input
                          value={formData.lastNameEn}
                          onChange={(e) => setFormData((p) => ({ ...p, lastNameEn: e.target.value }))}
                          placeholder="Doe"
                          className={errors.lastNameEn ? 'border-red-500' : ''}
                        />
                        {errors.lastNameEn && <p className="text-xs text-red-500 mt-1">{errors.lastNameEn}</p>}
                      </div>
                      <div>
                        <Label>Last Name (Arabic)</Label>
                        <Input
                          value={formData.lastNameAr}
                          onChange={(e) => setFormData((p) => ({ ...p, lastNameAr: e.target.value }))}
                          placeholder="دو"
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>

                    {/* Contact */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Email *</Label>
                        <Input
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                          placeholder="john@example.com"
                          className={errors.email ? 'border-red-500' : ''}
                        />
                        {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                      </div>
                      <div>
                        <Label>Phone Number *</Label>
                        <Input
                          value={formData.phoneNumber}
                          onChange={(e) => setFormData((p) => ({ ...p, phoneNumber: e.target.value }))}
                          placeholder="+966 50 123 4567"
                          className={errors.phoneNumber ? 'border-red-500' : ''}
                        />
                        {errors.phoneNumber && <p className="text-xs text-red-500 mt-1">{errors.phoneNumber}</p>}
                      </div>
                    </div>

                    {/* Addresses - Simplified for usability */}
                    <div className="space-y-4">
                      <div>
                        <Label>Home Address - City *</Label>
                        <Input
                          value={formData.homeAddressCity}
                          onChange={(e) => setFormData((p) => ({ ...p, homeAddressCity: e.target.value }))}
                          placeholder="Riyadh"
                        />
                      </div>
                      <div>
                        <Label>Delivery Address - City *</Label>
                        <Input
                          value={formData.deliveryAddressCity}
                          onChange={(e) => setFormData((p) => ({ ...p, deliveryAddressCity: e.target.value }))}
                          placeholder="Jeddah"
                        />
                      </div>
                    </div>

                    <div>
                      <Label>Status</Label>
                      <Select
                        value={formData.status}
                        onValueChange={(v: 'ACTIVE' | 'INACTIVE') =>
                          setFormData((p) => ({ ...p, status: v }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ACTIVE">Active</SelectItem>
                          <SelectItem value="INACTIVE">Inactive</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <DialogFooter>
                    <Button onClick={handleSubmit} disabled={actionLoading}>
                      {actionLoading ? 'Saving...' : isEditMode ? 'Update Landlord' : 'Create Landlord'}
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
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : landlords.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                      No landlords found
                    </TableCell>
                  </TableRow>
                ) : (
                  landlords.map((landlord: any) => (
                    <TableRow key={landlord.id}>
                      <TableCell className="font-medium">{getFullName(landlord)}</TableCell>
                      <TableCell>{landlord.email || '—'}</TableCell>
                      <TableCell>{landlord.phoneNumber || '—'}</TableCell>
                      <TableCell>
                        <Badge variant={landlord.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {landlord.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                          onClick={() => handleOpenEdit(landlord)}
                        >
                          <Edit className="h-4 w-4 text-white" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                          onClick={() => setDeleteId(landlord.id)}
                        >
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
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Landlord?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the landlord and all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
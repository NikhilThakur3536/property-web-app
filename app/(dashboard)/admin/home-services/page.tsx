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
import { Search, Plus, Edit, Trash2, Home, DollarSign, CheckCircle2 } from 'lucide-react';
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
  listHomeServices,
  addHomeService,
  editHomeService,
  removeHomeService,
} from '@/redux/actions/domain/homeService';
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

export default function HomeServicesTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { list, loading, error, addSuccess, editSuccess, removeSuccess } = useSelector(
    (state: RootState) => state.homeService || {}
  );

  const currentLang = useSelector(
    (state: RootState) => (state.language?.code || 'en') as 'en' | 'ar'
  );

  const services = list?.rows || [];
  const count = list?.count || 0;

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    buildingId: '',
    titleEn: '',
    mediaId: '',
  });

  const activeCount = services.filter((s: any) => s.status === 'ACTIVE').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  // Fetch services
  const fetchServices = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listHomeServices({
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
      fetchServices(1, term);
    }, 500),
    [fetchServices]
  );

  // Load data on mount, page change, or search
  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchServices(page);
    }

    return () => {
      debouncedSearch.cancel();
    };
  }, [page, searchTerm, debouncedSearch, fetchServices]);

//   // Toast notifications
//   useEffect(() => {
//     if (error) {
//       toast.error(error);
//       dispatch(clearMessages());
//     }
//     if (addSuccess) {
//       toast.success('Home service added successfully!');
//       dispatch(clearMessages());
//     }
//     if (editSuccess) {
//       toast.success('Home service updated successfully!');
//       dispatch(clearMessages());
//     }
//     if (removeSuccess) {
//       toast.success('Home service removed successfully!');
//       dispatch(clearMessages());
//     }
//   }, [error, addSuccess, editSuccess, removeSuccess, dispatch]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({ buildingId: '', titleEn: '', mediaId: '' });
    setErrors({});
    setOpen(true);
  };

  const handleOpenEdit = (service: any) => {
    setIsEditMode(true);
    setEditingId(service.id);
    setFormData({
      buildingId: service.buildingId || '',
      titleEn: service.title?.en || '',
      mediaId: service.mediaId || '',
    });
    setErrors({});
    setOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.titleEn.trim()) {
      newErrors.titleEn = 'Title (English) is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    const payload = {
      buildingId: formData.buildingId,
      title: { en: formData.titleEn.trim() },
      ...(formData.mediaId && { mediaId: formData.mediaId }),
    };

    let result;
    if (isEditMode && editingId) {
      result = await dispatch(
        editHomeService({ homeServiceId: editingId, ...payload })
      );
    } else {
      result = await dispatch(addHomeService(payload));
    }

    if (
      addHomeService.fulfilled.match(result) ||
      editHomeService.fulfilled.match(result)
    ) {
      setOpen(false);
      fetchServices(page, searchTerm);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const result = await dispatch(
      removeHomeService({ homeServiceId: deleteId })
    );

    if (removeHomeService.fulfilled.match(result)) {
      if (services.length === 1 && page > 1) {
        setPage((prev) => prev - 1);
      } else {
        fetchServices(page, searchTerm);
      }
    }
    setDeleteId(null);
  };

  const getDisplayTitle = (service: any): string => {
    return currentLang === 'ar' && service.title?.ar
      ? service.title.ar
      : service.title?.en || '—';
  };

  const getBuildingName = (service: any): string => {
    const name = service.building?.name || service.buildingTower?.name;
    return currentLang === 'ar' && name?.ar ? name.ar : name?.en || '—';
  };

  return (
    <div className="space-y-8 p-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Services</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-purple-100">
              <Home className="h-8 w-8 text-purple-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Active</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : activeCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-teal-100">
              <CheckCircle2 className="h-8 w-8 text-teal-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Avg Price</span>
              <span className="text-4xl font-bold">
                {loading ? (
                  <Skeleton className="h-10 w-24" />
                ) : services.length > 0 ? (
                  `SAR ${Math.round(
                    services.reduce(
                      (acc: number, s: any) => acc + (s.price || 0),
                      0
                    ) / services.length
                  )}`
                ) : (
                  'SAR 0'
                )}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-amber-100">
              <DollarSign className="h-8 w-8 text-amber-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="p-4">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold">Home Services</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search services..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button
                    onClick={handleOpenAdd}
                    className="gap-2 bg-emerald-600 hover:bg-emerald-700"
                  >
                    <Plus className="h-4 w-4" /> Add Service
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Home Service' : 'Add New Home Service'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    <div>
                      <Label>Title (English) *</Label>
                      <Input
                        value={formData.titleEn}
                        onChange={(e) =>
                          setFormData((prev) => ({ ...prev, titleEn: e.target.value }))
                        }
                        placeholder="Cleaning, Maintenance, etc."
                        className={errors.titleEn ? 'border-red-500' : ''}
                      />
                      {errors.titleEn && (
                        <p className="text-xs text-red-500 mt-1">{errors.titleEn}</p>
                      )}
                    </div>
                  </div>

                  <DialogFooter>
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
                  <TableHead>Service Title</TableHead>
                  <TableHead>Building / Tower</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right">
                        <Skeleton className="h-8 w-20 ml-auto" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : services.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                      No home services found
                    </TableCell>
                  </TableRow>
                ) : (
                  services.map((service: any) => (
                    <TableRow key={service.id}>
                      <TableCell className="font-medium">
                        {getDisplayTitle(service)}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {getBuildingName(service)}
                      </TableCell>
                      <TableCell>SAR {service.price ?? 0}</TableCell>
                      <TableCell>
                        <Badge
                          variant={service.status === 'ACTIVE' ? 'default' : 'secondary'}
                        >
                          {service.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                          onClick={() => handleOpenEdit(service)}
                        >
                          <Edit className="h-4 w-4 text-white" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                          onClick={() => setDeleteId(service.id)}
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

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Home Service?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The service will be permanently removed.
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
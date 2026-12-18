'use client';

import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { debounce } from 'lodash';
import { Select, SelectTrigger, SelectItem, SelectValue, SelectContent } from '@/components/ui/select';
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
import { listHomeServices } from '@/redux/actions/domain/homeService';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Plus, Edit, Trash2, Package, CheckCircle2, DollarSign } from 'lucide-react';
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
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import {
  listHomeServiceProducts,
  addHomeServiceProduct,
  editHomeServiceProduct,
  deleteHomeServiceProduct,
} from '@/redux/actions/domain/serviceProducts';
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

interface Props {
  homeServiceId?: string;
}

export default function HomeServiceProductsTable({ homeServiceId: propServiceId }: Props) {
  const dispatch = useDispatch<AppDispatch>();

  const {
    list: allProducts = [],
    count = 0,
    loading: productsLoading,
    error: productsError,
    addLoading,
    editLoading,
    deleteLoading,
    deleteError,
  } = useSelector((state: RootState) => state.homeServiceProduct || {});

  const { list: homeServiceListResponse, loading: servicesLoading } = useSelector(
    (state: RootState) => state.homeService || {}
  );

  const homeServices = homeServiceListResponse?.rows || [];

  const { buildings = [], loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || {}
  );

  const currentLang = useSelector(
    (state: RootState) => (state.language?.code || 'en') as 'en' | 'ar'
  );

  const [removedIds, setRemovedIds] = useState<string[]>([]);
  const products = (allProducts as any[]).filter((p) => !removedIds.includes(p.id));
  const [searchTerm, setSearchTerm] = useState('');
  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmText, setConfirmText] = useState('');
  const [selectedServiceId, setSelectedServiceId] = useState<string>('');

  const [formData, setFormData] = useState({
    nameEn: '',
    nameAr: '',
  });

  const activeCount = products.filter((p: any) => p.status === 'ACTIVE').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  // Auto-select first building
  useEffect(() => {
    if (!buildingsLoading && buildings.length > 0 && !filterBuildingId) {
      setFilterBuildingId(buildings[0].id);
    }
  }, [buildings, buildingsLoading, filterBuildingId]);

  // Fetch services when building changes
  useEffect(() => {
    if (filterBuildingId) {
      dispatch(listHomeServices({ limit: 100, offset: 0, buildingId: filterBuildingId }));
    }
  }, [dispatch, filterBuildingId]);

  // Fetch buildings
  useEffect(() => {
    dispatch(listDomainBuildings({ limit: 20, offset: 0 }));
  }, [dispatch]);

  // Auto-select first service
  useEffect(() => {
    if (
      !servicesLoading &&
      homeServices.length > 0 &&
      !selectedServiceId &&
      !propServiceId &&
      filterBuildingId
    ) {
      setSelectedServiceId(homeServices[0].id);
    }
  }, [homeServices, servicesLoading, selectedServiceId, propServiceId, filterBuildingId]);

  // Respect propServiceId
  useEffect(() => {
    if (propServiceId) {
      setSelectedServiceId(propServiceId);
    }
  }, [propServiceId]);

  const activeServiceId = selectedServiceId || propServiceId || '';

  const fetchProducts = useCallback(
    (currentPage: number = page, search?: string) => {
      if (!activeServiceId) return;

      dispatch(
        listHomeServiceProducts({
          homeServiceId: activeServiceId,
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
        })
      );
    },
    [dispatch, activeServiceId]
  );

  const getDisplayName = (item: any): string => {
    return currentLang === 'ar' && item.name?.ar
      ? item.name.ar
      : item.name?.en || '—';
  };

  const productToDelete = deleteId ? products.find((p: any) => p.id === deleteId) : null;
  const targetConfirmationText = productToDelete ? getDisplayName(productToDelete) : '';
  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchProducts(1, term);
    }, 500),
    [fetchProducts]
  );

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchProducts(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchProducts]);

  useEffect(() => {
    if (productsError) toast.error(productsError);
    if (deleteError) toast.error(deleteError);
  }, [productsError, deleteError]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({ nameEn: '', nameAr: '' });
    setErrors({});
    setOpen(true);
  };

  const handleOpenEdit = (product: any) => {
    setIsEditMode(true);
    setEditingId(product.id);
    setFormData({
      nameEn: product.name?.en || '',
      nameAr: product.name?.ar || '',
    });
    setErrors({});
    setOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.nameEn.trim()) {
      newErrors.nameEn = 'Name (English) is required';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    if (!activeServiceId) {
      toast.error('Please select a home service');
      return;
    }

    const payload = {
      homeServiceId: activeServiceId,
      name: {
        en: formData.nameEn.trim(),
        ...(formData.nameAr.trim() && { ar: formData.nameAr.trim() }),
      },
    };

    const result = isEditMode && editingId
      ? await dispatch(editHomeServiceProduct({ homeServiceProductId: editingId, ...payload }))
      : await dispatch(addHomeServiceProduct(payload));

    if (result.type.endsWith('/fulfilled')) {
      toast.success(isEditMode ? 'Product updated!' : 'Product added!');
      setOpen(false);
      fetchProducts(page, searchTerm); // Refresh list
    } else {
      toast.error(String((result as any).payload || 'Operation failed. A product with this name may already exist for this service.'));
    }
  };

  const handleDelete = async () => {
  if (!deleteId || !activeServiceId) return;
  const removingId = deleteId;

  try {
    const result = await dispatch(
      deleteHomeServiceProduct({ homeServiceProductId: deleteId })
    ).unwrap();

    toast.success('Product deleted successfully');
    setRemovedIds((r) => [...r, removingId]);

    const shouldStayOnPage = products.length > 1 || page === 1;
    const newPage = shouldStayOnPage ? page : Math.max(1, page - 1);

    fetchProducts(newPage, searchTerm);

    if (!shouldStayOnPage) {
      setPage(newPage);
    }

    setDeleteId(null);
    setConfirmText('');
  } catch (err: any) {
    setDeleteId(null);
    setConfirmText('');
  }
};

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Products</span>
              <span className="text-2xl font-bold">
                {productsLoading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-100">
              <Package className="h-6 w-6 text-indigo-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Active</span>
              <span className="text-2xl font-bold">
                {productsLoading ? <Skeleton className="h-10 w-20" /> : activeCount}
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
              <span className="text-sm text-muted-foreground">Avg Price</span>
              <span className="text-2xl font-bold">
                {productsLoading ? (
                  <Skeleton className="h-10 w-24" />
                ) : products.filter((p: any) => p.price > 0).length > 0 ? (
                  `AED ${Math.round(
                    products.reduce((a: number, p: any) => a + (p.price || 0), 0) /
                      products.filter((p: any) => p.price > 0).length
                  )}`
                ) : (
                  '—'
                )}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-100">
              <DollarSign className="h-6 w-6 text-amber-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Service Products</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              {/* Building Select */}
              <Select
                value={filterBuildingId}
                onValueChange={(val) => {
                  setFilterBuildingId(val);
                  setSelectedServiceId('');
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-56">
                  <SelectValue placeholder={buildingsLoading ? 'Loading...' : 'Select Building'} />
                </SelectTrigger>
                <SelectContent>
                  {buildings.map((building: any) => (
                    <SelectItem key={building.id} value={building.id}>
                      {building.name?.[currentLang] || building.name?.en || 'Unnamed Building'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Service Select */}
              <Select
                value={selectedServiceId}
                onValueChange={(val) => {
                  setSelectedServiceId(val);
                  setPage(1);
                }}
                disabled={servicesLoading || !!propServiceId || !filterBuildingId}
              >
                <SelectTrigger className="w-full sm:w-64">
                  <SelectValue
                    placeholder={
                      servicesLoading
                        ? 'Loading services...'
                        : !filterBuildingId
                        ? 'Select building first'
                        : homeServices.length === 0
                        ? 'No services'
                        : 'Select Service'
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {homeServices.map((service: any) => (
                    <SelectItem key={service.id} value={service.id}>
                      {service?.title?.[currentLang] || 'Untitled Service'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button
                    onClick={handleOpenAdd}
                    className="gap-2 bg-emerald-600 hover:bg-emerald-700"
                    disabled={!activeServiceId}
                  >
                    <Plus className="h-4 w-4" /> Add Product
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Product' : 'Add New Product'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Name (English) *</Label>
                        <Input
                          value={formData.nameEn}
                          maxLength={100}
                          onChange={(e) => setFormData((p) => ({ ...p, nameEn: e.target.value }))}
                          placeholder="Premium Cleaning"
                          className={errors.nameEn ? 'border-red-500' : ''}
                        />
                        {errors.nameEn && <p className="text-xs text-red-500 mt-1">{errors.nameEn}</p>}
                      </div>
                      <div>
                        <Label>Name (Arabic)</Label>
                        <Input
                          value={formData.nameAr}
                          onChange={(e) => setFormData((p) => ({ ...p, nameAr: e.target.value }))}
                          placeholder="تنظيف مميز"
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>
                  </div>

                  <DialogFooter>
                    <Button
                      onClick={handleSubmit}
                      disabled={addLoading || editLoading}
                    >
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
                  <TableHead>Product Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {productsLoading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-64" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : products.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                      {activeServiceId
                        ? 'No products found for this service'
                        : 'Please select a home service to view products'}
                    </TableCell>
                  </TableRow>
                ) : (
                  products.map((product: any) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">{getDisplayName(product)}</TableCell>
                      <TableCell>
                        <Badge variant={product.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {product.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                          onClick={() => handleOpenEdit(product)} aria-label="Edit" title="Edit">
                          <Edit className="h-4 w-4 text-white" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                          onClick={() => {
                            setDeleteId(product.id);
                            setConfirmText('');
                          }}
                          disabled={deleteLoading} aria-label="Delete" title="Delete">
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

        {count > ITEMS_PER_PAGE && (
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
        )}
      </Card>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && (setDeleteId(null), setConfirmText(''))}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl">Permanently Delete Product?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the product.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {productToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  Type the product name to confirm:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2 break-all">
                  {targetConfirmationText}
                </p>
              </div>
              <div className="space-y-2">
                <Label>Confirm by typing the name</Label>
                <Input
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type name here..."
                  className="font-mono"
                  autoFocus
                  disabled={deleteLoading}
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
              disabled={deleteLoading}
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={!isDeleteConfirmed || deleteLoading}
              className="bg-destructive"
            >
              {deleteLoading ? 'Deleting...' : 'Delete Product'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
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
import {
  listHomeServiceProducts,
  addHomeServiceProduct,
  editHomeServiceProduct,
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
  homeServiceId: string; // Required: this table is for products under a specific home service
}

export default function HomeServiceProductsTable({ homeServiceId }: Props) {
  const dispatch = useDispatch<AppDispatch>();

  const { list, count, loading, error, addLoading, editLoading } = useSelector(
    (state: RootState) => state.homeServiceProduct || {}
  );

  const currentLang = useSelector(
    (state: RootState) => (state.language?.code || 'en') as 'en' | 'ar'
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
    nameEn: '',
    nameAr: '',
  });

  const activeCount = list.filter((p: any) => p.status === 'ACTIVE').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  const fetchProducts = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listHomeServiceProducts({
          homeServiceId,
          limit: ITEMS_PER_PAGE,
          offset: ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
        })
      );
    },
    [dispatch, homeServiceId]
  );

   const getDisplayName = (product: any): string => {
    return currentLang === 'ar' && product.name?.ar
      ? product.name.ar
      : product.name?.en || '—';
  };


  const productToDelete = deleteId
    ? list.find((p: any) => p.id === deleteId)
    : null;

  const targetConfirmationText = productToDelete
    ? getDisplayName(productToDelete)
    : '';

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
    if (error) {
      toast.error(error);
    }
  }, [error, dispatch]);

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

    const payload: any = {
      homeServiceId,
      name: {
        en: formData.nameEn.trim(),
        ...(formData.nameAr.trim() && { ar: formData.nameAr.trim() }),
      },
    };

    let result;
    if (isEditMode && editingId) {
      result = await dispatch(
        editHomeServiceProduct({
          homeServiceProductId: editingId,
          ...payload,
        })
      );
    } else {
      result = await dispatch(addHomeServiceProduct(payload));
    }

    const success = isEditMode
      ? editHomeServiceProduct.fulfilled.match(result)
      : addHomeServiceProduct.fulfilled.match(result);

    if (success) {
      toast.success(isEditMode ? 'Product updated!' : 'Product added!');
      setOpen(false);
      fetchProducts(page, searchTerm);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    toast.info('Delete not implemented yet');
    setDeleteId(null);
  };

  return (
    <div className="space-y-8 p-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Products</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-indigo-100">
              <Package className="h-8 w-8 text-indigo-700" />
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
                ) : list.length > 0 ? (
                  `AED ${Math.round(
                    list.reduce((a: number, p: any) => a + (p.price || 0), 0) / list.length
                  )}`
                ) : (
                  'AED 0'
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
            <CardTitle className="text-2xl font-bold">Service Products</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search products..."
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
                          onChange={(e) =>
                            setFormData((p) => ({ ...p, nameEn: e.target.value }))
                          }
                          placeholder="Premium Cleaning"
                          className={errors.nameEn ? 'border-red-500' : ''}
                        />
                        {errors.nameEn && (
                          <p className="text-xs text-red-500 mt-1">{errors.nameEn}</p>
                        )}
                      </div>
                      <div>
                        <Label>Name (Arabic)</Label>
                        <Input
                          value={formData.nameAr}
                          onChange={(e) =>
                            setFormData((p) => ({ ...p, nameAr: e.target.value }))
                          }
                          placeholder="تنظيف مميز"
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>
                  </div>

                  <DialogFooter>
                    <Button
                      onClick={handleSubmit}
                      disabled={loading || addLoading || editLoading}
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
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-64" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : list.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                      No products found
                    </TableCell>
                  </TableRow>
                ) : (
                  list.map((product: any) => (
                    <TableRow key={product.id}>
                      <TableCell className="font-medium">
                        {getDisplayName(product)}
                      </TableCell>
                      <TableCell>AED {product.price ?? 0}</TableCell>
                      <TableCell>
                        <Badge
                          variant={product.status === 'ACTIVE' ? 'default' : 'secondary'}
                        >
                          {product.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                          onClick={() => handleOpenEdit(product)}
                        >
                          <Edit className="h-4 w-4 text-white" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                          onClick={() => setDeleteId(product.id)}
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

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl">Permanently Delete Product?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the product
              and remove it from all booking options.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {productToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  To confirm deletion, type the product name exactly as shown:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2">
                  {targetConfirmationText}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-product-input">
                  Enter the name above to continue:
                </Label>
                <Input
                  id="confirm-product-input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type the product name..."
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
              {loading ? 'Deleting...' : 'Delete Product'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
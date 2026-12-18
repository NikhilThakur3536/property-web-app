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
import { Tooltip,TooltipContent,TooltipProvider,TooltipTrigger } from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Building2, Search, Plus, Edit, Trash2 } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  listDomainBuildings,
  addDomainBuilding,
  editDomainBuilding,
  removeDomainBuilding,
  type Building,
} from '@/redux/actions/domainBuilding';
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

type BuildingType =
  | 'SOCIETY'
  | 'HOUSE'
  | 'APARTMENT'
  | 'OFFICE'
  | 'MIXED'
  | 'VILLA_GROUP'
  | 'BUILDING';

export default function BuildingsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const domainBuildingState = useSelector((state: RootState) => state.domainBuilding);
  const buildings = domainBuildingState?.buildings ?? [];
  const count = domainBuildingState?.totalCount ?? 0;
  const loading = domainBuildingState?.loading ?? false;
  const actionLoading = domainBuildingState?.loading ?? false;

  const currentLang = useSelector((state: RootState) => (state.language.code || 'en') as 'en' | 'ar');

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
    type: '' as BuildingType | '',
    totalArea: '',
    totalParking: '',
    status:'',
    addressEn: '',
    addressAr: '',
  });

  const activeCount = buildings.filter((b) => b.status === 'ACTIVE').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  const fetchBuildings = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listDomainBuildings({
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
      fetchBuildings(1, term);
    }, 500),
    [fetchBuildings]
  );

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    }
  }, [searchTerm, debouncedSearch]);

  useEffect(() => {
    fetchBuildings(page, searchTerm.trim() || undefined);
  }, [page, fetchBuildings, searchTerm]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({
      nameEn: '',
      nameAr: '',
      type: '',
      totalArea: '',
      status:"",
      totalParking: '',
      addressEn: '',
      addressAr: '',
    });
    setErrors({});
    setOpen(true);
  };

  const handleOpenEdit = (building: Building) => {
    setIsEditMode(true);
    setEditingId(building.id);

    setFormData({
      nameEn: building.name?.en || '',
      nameAr: building.name?.ar || '',
      type: building.type,
      status:building.status ||'',
      totalArea: building.totalArea?.toString() ?? '',
      totalParking: building.totalParking?.toString() ?? '',
      addressEn: building.address?.en || '',
      addressAr: building.address?.ar || '',
    });
    setErrors({});
    setOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (formData.totalArea !== '' && !(Number(formData.totalArea) > 0)) newErrors.totalArea = 'Total area must be greater than 0';
    if (formData.totalParking !== '' && !(Number.isInteger(Number(formData.totalParking)) && Number(formData.totalParking) >= 0)) newErrors.totalParking = 'Total parking must be a whole number, 0 or more';
    if (!formData.nameEn.trim()) newErrors.nameEn = 'English name is required';
    if (!formData.type) newErrors.type = 'Building type is required';
    if (!formData.status) newErrors.status = 'Status is required';
    if (!formData.addressEn.trim()) newErrors.addressEn = 'English address is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const getBuildingName = (building: Building): string => {
    return currentLang === 'ar' && building.name?.ar
      ? building.name.ar
      : building.name?.en || '—';
  };

  const buildingToDelete = deleteId
    ? buildings.find((b: any) => b.id === deleteId)
    : null;

  const targetConfirmationText = buildingToDelete
    ? getBuildingName(buildingToDelete)
    : '';

  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    const payload = {
      name: {
        en: formData.nameEn.trim(),
        ...(formData.nameAr.trim() && { ar: formData.nameAr.trim() }),
      },
      type: formData.type as BuildingType,
      ...(formData.totalArea && { totalArea: Number(formData.totalArea) || undefined }),
      ...(formData.totalParking && { totalParking: Number(formData.totalParking) || undefined }),
      address: {
        en: formData.addressEn.trim(),
        ...(formData.addressAr.trim() && { ar: formData.addressAr.trim() }),
      },
      status:formData.status
    };

    let result;
    try{
      if (isEditMode && editingId) {
      result = await dispatch(
        editDomainBuilding({
          buildingId: editingId,
          ...payload,
        })
      );
    } else {
      result = await dispatch(addDomainBuilding(payload));
    }
     toast.success(isEditMode ? 'Building updated!' : 'Building added!');
      setOpen(false);
      fetchBuildings(page, searchTerm);
    } catch (err:any){
      toast.error(err||"Operation Failed")
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const result = await dispatch(removeDomainBuilding({ buildingId: deleteId }));

    if (removeDomainBuilding.fulfilled.match(result)) {
      toast.success('Building deleted successfully');
      if (buildings.length === 1 && page > 1) {
        setPage((p) => p - 1);
      }
      fetchBuildings(page, searchTerm);
    } else {
      toast.error('Failed to delete building');
    }
    setDeleteId(null);
  };

  

  const getAddress = (building: Building): string => {
    return currentLang === 'ar' && building.address?.ar
      ? building.address.ar
      : building.address?.en || '—';
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Buildings</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-100">
              <Building2 className="h-6 w-6 text-indigo-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Active</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : activeCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-teal-100">
              <Building2 className="h-6 w-6 text-teal-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Inactive</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count - activeCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-orange-100">
              <Building2 className="h-6 w-6 text-orange-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Buildings</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search buildings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Add Building
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit' : 'Add'} Building
                    </DialogTitle>
                    <p className="text-sm text-muted-foreground">
                      Editing in: <strong>{currentLang === 'ar' ? 'Arabic' : 'English'}</strong> (both supported)
                    </p>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Name (English) *</Label>
                        <Input
                          value={formData.nameEn}
                          onChange={(e) => setFormData((p) => ({ ...p, nameEn: e.target.value }))}
                          placeholder="e.g. Al Reem Tower"
                          className={errors.nameEn ? 'border-red-500' : ''}
                        />
                        {errors.nameEn && <p className="text-xs text-red-500 mt-1">{errors.nameEn}</p>}
                      </div>
                      <div>
                        <Label>Name (Arabic)</Label>
                        <Input
                          value={formData.nameAr}
                          onChange={(e) => setFormData((p) => ({ ...p, nameAr: e.target.value }))}
                          placeholder="مثال: برج الريم"
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Total Area (sqm)</Label>
                        <Input
                          type="number"
                          min={1}
                          value={formData.totalArea}
                          onChange={(e) => setFormData((p) => ({ ...p, totalArea: e.target.value }))}
                          placeholder="5000"
                        />
                        {errors.totalArea && <p className="text-xs text-red-500 mt-1">{errors.totalArea}</p>}
                      </div>
                      <div>
                        <Label>Total Parking</Label>
                        <Input
                          type="number"
                          min={0}
                          step={1}
                          value={formData.totalParking}
                          onChange={(e) => setFormData((p) => ({ ...p, totalParking: e.target.value }))}
                          placeholder="150"
                        />
                        {errors.totalParking && <p className="text-xs text-red-500 mt-1">{errors.totalParking}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Address (English) *</Label>
                        <Textarea
                          value={formData.addressEn}
                          onChange={(e) => setFormData((p) => ({ ...p, addressEn: e.target.value }))}
                          placeholder="Al Ain, Abu Dhabi, UAE"
                          className={errors.addressEn ? 'border-red-500' : ''}
                        />
                        {errors.addressEn && <p className="text-xs text-red-500 mt-1">{errors.addressEn}</p>}
                      </div>
                      <div>
                        <Label>Address (Arabic)</Label>
                        <Textarea
                          value={formData.addressAr}
                          onChange={(e) => setFormData((p) => ({ ...p, addressAr: e.target.value }))}
                          placeholder="العين، أبوظبي، الإمارات"
                          dir="rtl"
                        />
                      </div>
                    </div>
                    <div className='flex gap-10'>
                    <div>
                      <Label>Building Type *</Label>
                      <Select
                        value={formData.type}
                        onValueChange={(value) => setFormData((p) => ({ ...p, type: value as BuildingType }))}
                      >
                        <SelectTrigger className={errors.type ? 'border-red-500' : ''}>
                          <SelectValue placeholder="Select type" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="SOCIETY">Society</SelectItem>
                          <SelectItem value="HOUSE">House</SelectItem>
                          <SelectItem value="APARTMENT">Apartment</SelectItem>
                          <SelectItem value="OFFICE">Office</SelectItem>
                          <SelectItem value="MIXED">Mixed</SelectItem>
                          <SelectItem value="VILLA_GROUP">Villa Group</SelectItem>
                          <SelectItem value="BUILDING">Building</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.type && <p className="text-xs text-red-500 mt-1">{errors.type}</p>}
                    </div>
                    <div>
                      <Label>Status *</Label>
                      <Select
                        value={formData.status}
                        onValueChange={(value) => setFormData((p) => ({ ...p, status: value  }))}
                      >
                        <SelectTrigger className={errors.status ? 'border-red-500' : ''}>
                          <SelectValue placeholder="Select status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ACTIVE">ACTIVE</SelectItem>
                          <SelectItem value="INACTIVE">INACTIVE</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.status && <p className="text-xs text-red-500 mt-1">{errors.status}</p>}
                    </div>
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
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead>Building</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Address</TableHead>
                  <TableHead>Area (sqm)</TableHead>
                  <TableHead>Parking</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-64" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : buildings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      {searchTerm.trim() ? 'No buildings match your search' : 'No buildings found'}
                    </TableCell>
                  </TableRow>
                ) : buildings.map((building) => (
                  <TableRow key={building.id} className='[scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
                    <TableCell className="font-medium">{getBuildingName(building)}</TableCell>
                    <TableCell>{enumLabel(building.type)}</TableCell>
                    <TableCell className="max-w-4 truncate"> 
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="block truncate cursor-help">
                              {getAddress(building)}
                            </span>
                          </TooltipTrigger>

                          <TooltipContent className="max-w-xs  p-2">
                            {getAddress(building)}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </TableCell>
                    <TableCell>{building.totalArea ?? '—'}</TableCell>
                    <TableCell>{building.totalParking ?? '—'}</TableCell>
                    <TableCell>
                      <Badge variant={building.status === 'ACTIVE' ? 'default' : 'secondary'}>
                        {building.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                        onClick={() => handleOpenEdit(building)} aria-label="Edit" title="Edit">
                        <Edit className="h-4 w-4 text-white" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                        onClick={() => setDeleteId(building.id)} aria-label="Delete" title="Delete">
                        <Trash2 className="h-4 w-4 text-white" />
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
            <AlertDialogTitle className="text-xl">Permanently Delete Building?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the building
              and all associated towers, units, tenants, and data.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {buildingToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  To confirm deletion, type the building name exactly as shown:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2 break-all">
                  {targetConfirmationText}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-building-input">
                  Enter the name above to continue:
                </Label>
                <Input
                  id="confirm-building-input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type the building name..."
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
              disabled={!isDeleteConfirmed || actionLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {actionLoading ? 'Deleting...' : 'Delete Building'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
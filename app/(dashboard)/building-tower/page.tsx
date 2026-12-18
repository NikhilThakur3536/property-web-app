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
import { toast } from 'sonner';
import {
  listDomainBuildingTowers,
  addDomainBuildingTower,
  editDomainBuildingTower,
  removeDomainBuildingTower,
  type BuildingTower,
} from '@/redux/actions/domainBuildingTower';
import {
  listDomainBuildings,
  type Building as DomainBuilding,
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

export default function BuildingTowersTable() {
  const dispatch = useDispatch<AppDispatch>();

  const towerState = useSelector((state: RootState) => state.domainBuildingTower);
  const buildingState = useSelector((state: RootState) => state.domainBuilding);

  const towers: BuildingTower[] = towerState?.towers ?? [];
  const count = towerState?.totalCount ?? 0;
  const loading = towerState?.loading ?? false;
  const actionLoading = towerState?.loading ?? false;

  const buildings: DomainBuilding[] = buildingState?.buildings ?? [];
  const currentLang = useSelector((state: RootState) => (state.language.code || 'en') as 'en' | 'ar');

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [formData, setFormData] = useState({
    nameEn: '',
    nameAr: '',
    totalUnits: '',
    floors: '',
    buildingId: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
  });

  const activeCount = towers.filter((t) => t.status === 'ACTIVE').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));
  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const [confirmText, setConfirmText] = useState('');
  const [confirmError, setConfirmError] = useState('');

  const fetchTowers = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listDomainBuildingTowers({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
          buildingId:filterBuildingId
        })
      );
    },
    [dispatch,filterBuildingId]
  );

useEffect(() => {
  if (buildings.length > 0 && !filterBuildingId) {
    const firstBuildingId = buildings[0].id;
    setFilterBuildingId(firstBuildingId);
  }
}, [buildings, filterBuildingId]);

  const getTowerName = (tower: BuildingTower): string => {
    return currentLang === 'ar' && tower.name?.ar
      ? tower.name.ar
      : tower.name?.en || '—';
  };

  useEffect(() => {
    dispatch(listDomainBuildings({ limit: 200, offset: 0 }));
  }, [dispatch]);

  const towerToDelete = deleteId
    ? towers.find((t) => t.id === deleteId)
    : null;

  const targetConfirmationText = towerToDelete
    ? getTowerName(towerToDelete)
    : '';

  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchTowers(1, term);
    }, 500),
    [fetchTowers]
  );

  useEffect(() => {
  if (searchTerm.trim()) {
    debouncedSearch(searchTerm.trim());
    return;
  }
  fetchTowers(page, undefined);
}, [page, searchTerm, debouncedSearch, fetchTowers]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({
      nameEn: '',
      nameAr: '',
      totalUnits: '',
      floors: '',
      buildingId: '',
      status: 'ACTIVE',
    });
    setErrors({});
    setOpen(true);
  };

  const handleOpenEdit = (tower: BuildingTower) => {
    setIsEditMode(true);
    setEditingId(tower.id);

    setFormData({
      nameEn: tower.name?.en || '',
      nameAr: tower.name?.ar || '',
      totalUnits: tower.totalUnits.toString(),
      floors: tower.floors.toString(),
      buildingId: tower.buildingId,
      status: tower.status,
    });
    setErrors({});
    setOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.nameEn.trim()) newErrors.nameEn = 'English name is required';
    if (!formData.buildingId) newErrors.buildingId = 'Building is required';
    if (!formData.totalUnits || Number(formData.totalUnits) <= 0)
      newErrors.totalUnits = 'Valid total units required';
    if (!formData.floors || Number(formData.floors) <= 0)
      newErrors.floors = 'Valid floors required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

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
      totalUnits: Number(formData.totalUnits),
      floors: Number(formData.floors),
      buildingId: formData.buildingId,
      status: formData.status,
    };

    let result;
    if (isEditMode && editingId) {
      result = await dispatch(
        editDomainBuildingTower({
          buildingTowerId: editingId,
          ...payload,
        })
      );
    } else {
      result = await dispatch(addDomainBuildingTower(payload));
    }

    if (result.meta.requestStatus === 'fulfilled') {
      toast.success(isEditMode ? 'Tower updated!' : 'Tower added!');
      setOpen(false);
      fetchTowers(page, searchTerm);
    } else {
      toast.error((result.payload as string) || 'Operation failed');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const result = await dispatch(removeDomainBuildingTower({ buildingTowerId: deleteId }));

    if (removeDomainBuildingTower.fulfilled.match(result)) {
      toast.success('Tower deleted successfully');
      if (towers.length === 1 && page > 1) {
        setPage((p) => p - 1);
      }
      fetchTowers(page, searchTerm);
    } else {
      toast.error('Failed to delete tower');
    }
    setDeleteId(null);
  };

  

  const getBuildingName = (buildingId: string): string => {
    const building = buildings.find((b) => b.id === buildingId);
    if (!building) return '—';
    return currentLang === 'ar' && building.name?.ar
      ? building.name.ar
      : building.name?.en || '—';
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Towers</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-rose-100">
              <Building2 className="h-6 w-6 text-rose-700" />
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
            <div className="p-2.5 rounded-xl bg-fuchsia-100">
              <Building2 className="h-6 w-6 text-fuchsia-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Building Towers</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search towers..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              <Select 
                value={filterBuildingId || 'all'} 
                onValueChange={(value) => {
                  setFilterBuildingId(value === 'all' ? '' : value);
                  setPage(1); 
                }}
              >
                <SelectTrigger className="w-full sm:w-56">
                  <SelectValue placeholder="All Buildings" />
                </SelectTrigger>
                <SelectContent>
                  {buildings.map((building) => (
                    <SelectItem key={building.id} value={building.id}>
                      {building.name?.[currentLang] || building.name?.en || 'Unnamed Building'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Add Tower
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit' : 'Add'} Tower
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Name (English) *</Label>
                        <Input
                          value={formData.nameEn}
                          onChange={(e) => setFormData((p) => ({ ...p, nameEn: e.target.value }))}
                          placeholder="e.g. Tower A"
                          className={errors.nameEn ? 'border-red-500' : ''}
                        />
                        {errors.nameEn && <p className="text-xs text-red-500 mt-1">{errors.nameEn}</p>}
                      </div>
                      <div>
                        <Label>Name (Arabic)</Label>
                        <Input
                          value={formData.nameAr}
                          onChange={(e) => setFormData((p) => ({ ...p, nameAr: e.target.value }))}
                          placeholder="مثال: البرج أ"
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>
                    <div className='flex gap-10'>
                    <div>
                      <Label>Building *</Label>
                      <Select
                        value={formData.buildingId}
                        onValueChange={(value) => setFormData((p) => ({ ...p, buildingId: value }))}
                      >
                        <SelectTrigger className={errors.buildingId ? 'border-red-500' : ''}>
                          <SelectValue placeholder="Select building" />
                        </SelectTrigger>
                        <SelectContent>
                          {buildings.map((building) => (
                            <SelectItem key={building.id} value={building.id}>
                              {building.name?.en || building.id}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.buildingId && <p className="text-xs text-red-500 mt-1">{errors.buildingId}</p>}
                    </div>
                    <div>
                      <Label>Status</Label>
                      <Select
                        value={formData.status}
                        onValueChange={(value: 'ACTIVE' | 'INACTIVE') =>
                          setFormData((p) => ({ ...p, status: value }))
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
                    <div>
                        <Label>Total Units *</Label>
                        <Input
                          type="number"
                          value={formData.totalUnits}
                          onChange={(e) => setFormData((p) => ({ ...p, totalUnits: e.target.value }))}
                          placeholder="120"
                          className={errors.totalUnits ? 'border-red-500' : ''}
                          style={{width:"150px"}}
                        />
                        {errors.totalUnits && <p className="text-xs text-red-500 mt-1">{errors.totalUnits}</p>}
                      </div>
                      <div>
                        <Label>Floors *</Label>
                        <Input
                          type="number"
                          value={formData.floors}
                          onChange={(e) => setFormData((p) => ({ ...p, floors: e.target.value }))}
                          placeholder="25"
                          className={errors.floors ? 'border-red-500' : ''}
                        />
                        {errors.floors && <p className="text-xs text-red-500 mt-1">{errors.floors}</p>}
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
                  <TableHead>Building Tower</TableHead>
                  <TableHead>Building</TableHead>
                  <TableHead>Units</TableHead>
                  <TableHead>Floors</TableHead>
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
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : towers.map((tower) => (
                  <TableRow key={tower.id}>
                    <TableCell className="font-medium">{getTowerName(tower)}</TableCell>
                    <TableCell>{getBuildingName(tower.buildingId)}</TableCell>
                    <TableCell>{tower.totalUnits}</TableCell>
                    <TableCell>{tower.floors}</TableCell>
                    <TableCell>
                      <Badge variant={tower.status === 'ACTIVE' ? 'default' : 'secondary'}>
                        {tower.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right space-x-1">
                      <Button
                        size="icon"
                        variant="ghost"
                        className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                        onClick={() => handleOpenEdit(tower)} aria-label="Edit" title="Edit">
                        <Edit className="h-4 w-4 text-white" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                        onClick={() => setDeleteId(tower.id)} aria-label="Delete" title="Delete">
                        <Trash2 className="h-4 w-4 text-white" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {!loading && towers.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              No towers found
            </div>
          )}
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
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl">Permanently Delete Tower?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the tower
              and all associated units, tenants, and data.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {towerToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  To confirm deletion, type the tower name exactly as shown:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2 break-all">
                  {targetConfirmationText}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-tower-input">
                  Enter the name above to continue:
                </Label>
                <Input
                  id="confirm-tower-input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type the tower name..."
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
              {actionLoading ? 'Deleting...' : 'Delete Tower'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
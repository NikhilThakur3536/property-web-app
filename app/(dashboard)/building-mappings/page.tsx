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
import { format } from 'date-fns';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Plus, Edit, Trash2, UserCheck } from 'lucide-react';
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
  listBuildingManagerMappings,
  addBuildingManagerMapping,
  editBuildingManagerMapping,
  removeBuildingManagerMapping,
} from '@/redux/actions/domain/buildingMapping';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { listBuildingManagers } from '@/redux/actions/buildingManager';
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

export default function BuildingManagerMappingsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { mappings = [], totalCount = 0, loading, error, actionLoading } = useSelector(
    (state: RootState) => state.buildingManagerMapping || {}
  );

  const { buildings = [], loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || {}
  );

  const { buildingManagers, count, loading:managerLoading, actionLoading:managerActionLoading } = useSelector(
    (state: RootState) => state.buildingManager
  );

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    userId: '',
    buildingId: '',
  });

  const [confirmText, setConfirmText] = useState('');
  const [confirmError, setConfirmError] = useState('');

  const activeCount = mappings.filter((m: any) => m.status === 'ACTIVE').length;
  const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));


  
  const fetchMappings = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listBuildingManagerMappings({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
        })
      );
    },
    [dispatch]
  );

  const getBuildingName = (mapping: any) => {
    const building = mapping.building;
    if (!building) return '—';
    return building.name?.[currentLang] || building.name?.en || 'Unnamed Building';
  };

  const getManagerName = (mapping: any) => {
    const user = mapping.user;
    if (!user) return '—';
    const first = currentLang === 'ar' && user.firstName?.ar ? user.firstName.ar : user.firstName?.en || '';
    const last = currentLang === 'ar' && user.lastName?.ar ? user.lastName.ar : user.lastName?.en || '';
    return `${first} ${last}`.trim() || user.email;
  };

  const mappingToDelete = deleteId
    ? mappings.find((m: any) => m.id === deleteId)
    : null;

  const getMappingDisplayText = (mapping: any) => {
    if (!mapping) return '';
    const managerName = getManagerName(mapping);
    const buildingName = getBuildingName(mapping);
    return `${managerName} → ${buildingName}`;
  };

  const targetConfirmationText = mappingToDelete
    ? getMappingDisplayText(mappingToDelete)
    : '';

  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchMappings(1, term);
    }, 500),
    [fetchMappings]
  );

  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed) {
      debouncedSearch(trimmed);
    } else {
      setPage(1);
      fetchMappings(1); 
    }
  }, [searchTerm, debouncedSearch, fetchMappings]);

  useEffect(() => {
    fetchMappings(page, searchTerm.trim() || undefined);
  }, [page, fetchMappings]);

  useEffect(() => {
    dispatch(listDomainBuildings({ limit: 500, offset: 0 }));
    dispatch(listBuildingManagers({ limit: 500, offset: 0 })); 
  }, [dispatch]);


  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({ userId: '', buildingId: '' });
    setOpen(true);
  };

  const handleOpenEdit = (mapping: any) => {
    setIsEditMode(true);
    setEditingId(mapping.id);
    setFormData({
      userId: mapping.userId,
      buildingId: mapping.buildingId,
    });
    setOpen(true);
  };

  const [submitted, setSubmitted] = useState(false);
  useEffect(() => { if (!open) setSubmitted(false); }, [open]);

  const handleSubmit = async () => {
    setSubmitted(true);
    if (!formData.userId || !formData.buildingId) {
      toast.error('Please select both a manager and a building');
      return;
    }

    let result;
    if (isEditMode && editingId) {
      result = await dispatch(
        editBuildingManagerMapping({
          buildingManagerMappingId: editingId,
          userId: formData.userId,
          buildingId: formData.buildingId,
        })
      );
    } else {
      result = await dispatch(
        addBuildingManagerMapping({
          userId: formData.userId,
          buildingId: formData.buildingId,
        })
      );
    }

    if (
      addBuildingManagerMapping.fulfilled.match(result) ||
      editBuildingManagerMapping.fulfilled.match(result)
    ) {
      toast.success(isEditMode ? 'Mapping updated successfully!' : 'Mapping added successfully!');
      setOpen(false);
      fetchMappings(page, searchTerm);
    } else {
      toast.error((result.payload as string) || 'Operation failed');
    }
  };

  const handleDelete = async () => {
    if (!deleteId || !isDeleteConfirmed) return;

    const result = await dispatch(
      removeBuildingManagerMapping({ buildingManagerMappingId: deleteId })
    );

    if (removeBuildingManagerMapping.fulfilled.match(result)) {
      toast.success('Mapping removed successfully');
      if (mappings.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        fetchMappings(page, searchTerm);
      }
    } else {
      toast.error((result.payload as string) || 'Failed to remove mapping');
    }

    setDeleteId(null);
    setConfirmText('');
    setConfirmError('');
  };


  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Mappings</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : totalCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-100">
              <UserCheck className="h-6 w-6 text-blue-700" />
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
              <UserCheck className="h-6 w-6 text-teal-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Inactive</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : totalCount - activeCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-orange-100">
              <UserCheck className="h-6 w-6 text-orange-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Building Manager Mappings</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search mappings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Add Mapping
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Mapping' : 'Add New Mapping'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid grid-cols-2 gap-4 py-4">
                    <div className="space-y-2">
                      <Label>Building Manager *</Label>
                      <Select
                        value={formData.userId}
                        onValueChange={(value) => setFormData((p) => ({ ...p, userId: value }))}
                        disabled={managerLoading}
                      >
                        <SelectTrigger className={submitted && !formData.userId ? 'border-red-500' : ''}>
                          <SelectValue placeholder={managerLoading ? 'Loading managers...' : 'Select a manager'} />
                        </SelectTrigger>
                        <SelectContent>
                          {buildingManagers.map((user: any) => (
                            <SelectItem key={user.id} value={user.id}>
                              {getManagerName({ user })}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {submitted && !formData.userId && <p className="text-xs text-red-500">Building manager is required</p>}
                    </div>

                    <div className="space-y-2">
                      <Label>Building *</Label>
                      <Select
                        value={formData.buildingId}
                        onValueChange={(value) => setFormData((p) => ({ ...p, buildingId: value }))}
                        disabled={buildingsLoading}
                      >
                        <SelectTrigger className={submitted && !formData.buildingId ? 'border-red-500' : ''}>
                          <SelectValue placeholder={buildingsLoading ? 'Loading buildings...' : 'Select a building'} />
                        </SelectTrigger>
                        <SelectContent>
                          {buildings.map((building: any) => (
                            <SelectItem key={building.id} value={building.id}>
                              {building.name?.[currentLang] || building.name?.en || 'Unnamed Building'}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {submitted && !formData.buildingId && <p className="text-xs text-red-500">Building is required</p>}
                    </div>
                  </div>

                  <DialogFooter>
                    <Button onClick={handleSubmit} disabled={actionLoading}>
                      {actionLoading ? 'Saving...' : isEditMode ? 'Update Mapping' : 'Create Mapping'}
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
                  <TableHead>Manager</TableHead>
                  <TableHead>Building</TableHead>
                  <TableHead>Email</TableHead>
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
                      <TableCell><Skeleton className="h-4 w-36" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : mappings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                      No mappings found
                    </TableCell>
                  </TableRow>
                ) : (
                  mappings.map((mapping: any) => (
                    <TableRow key={mapping.id}>
                      <TableCell className="font-medium">{getManagerName(mapping)}</TableCell>
                      <TableCell>{getBuildingName(mapping)}</TableCell>
                      <TableCell>{mapping.user?.email || '—'}</TableCell>
                      <TableCell>
                        <Badge variant={mapping.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {mapping.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                          onClick={() => handleOpenEdit(mapping)} aria-label="Edit" title="Edit">
                          <Edit className="h-4 w-4 text-white" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                          onClick={() => setDeleteId(mapping.id)} aria-label="Delete" title="Delete">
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

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl">Remove Manager from Building?</AlertDialogTitle>
            <AlertDialogDescription>
              This will detach the manager from the building. Both will remain active.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {mappingToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  To confirm removal, type the mapping exactly as shown:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2 break-all">
                  {targetConfirmationText}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-mapping-input">
                  Type the text above to confirm:
                </Label>
                <Input
                  id="confirm-mapping-input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Manager Name → Building Name"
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
              {actionLoading ? 'Removing...' : 'Remove Mapping'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
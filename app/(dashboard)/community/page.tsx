'use client';

import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { debounce } from 'lodash';
import { format } from 'date-fns';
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
import { Search, Plus, Edit, Trash2, Megaphone, Calendar, Newspaper } from 'lucide-react';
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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  listCommunityWalls,
  addCommunityWall,
  editCommunityWall,
  removeCommunityWall,
} from '@/redux/actions/domain/communityWalls';
import { AppDispatch, RootState } from '@/redux/store';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';

const ITEMS_PER_PAGE = 10;

type CommunityType = 'EVENT' | 'ANNOUNCEMENT' | 'NEWS_LETTER';

// One label map shared by the stat cards and the table.
const COMMUNITY_TYPE_LABELS: Record<CommunityType, string> = {
  EVENT: 'Event',
  ANNOUNCEMENT: 'Announcement',
  NEWS_LETTER: 'Newsletter',
};

export default function CommunityWallsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { list, loading, addLoading, editLoading, removeLoading, error, addError, editError, removeError } = useSelector(
    (state: RootState) => state.communityWall || {}
  );

  const { buildings, loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const walls = list?.rows || [];
  const total = list?.count || 0;
  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [openDialog, setOpenDialog] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);


  const [confirmText, setConfirmText] = useState('');
  const [confirmError, setConfirmError] = useState('');

  const [formData, setFormData] = useState({
    nameEn: '',
    nameAr: '',
    descriptionEn: '',
    descriptionAr: '',
    buildingId:'',
    communityType: 'ANNOUNCEMENT' as CommunityType,
  });

  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const getDisplayName = (name: { en: string; ar?: string }): string => {
    return currentLang === 'ar' && name.ar ? name.ar : name.en;
  };

  useEffect(()=>{
    dispatch(listDomainBuildings({limit:20,offset:0}))
  },[dispatch])

  const fetchWalls = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listCommunityWalls({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
        })
      );
    },
    [dispatch]
  );

  const wallToDelete = deleteId
    ? walls.find((w: any) => w.id === deleteId)
    : null;

  const targetConfirmationText = wallToDelete
    ? getDisplayName(wallToDelete.name)
    : '';

  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchWalls(1, term);
    }, 500),
    [fetchWalls]
  );

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchWalls(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchWalls]);

  useEffect(() => {
    const errors = [error, addError, editError, removeError].filter(Boolean);
    if (errors.length > 0) {
      errors.forEach(err => toast.error(err as string));
    }
  }, [error, addError, editError, removeError, dispatch]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.nameEn.trim()) errors.nameEn = 'English name is required';
    else if (formData.nameEn.trim().length > 100) errors.nameEn = 'Name must be 100 characters or fewer';
    if (!isEditMode && !formData.buildingId) errors.buildingId = 'Building is required';
    if (!formData.communityType) errors.communityType = 'Type is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({
      nameEn: '',
      nameAr: '',
      descriptionEn: '',
      descriptionAr: '',
      buildingId:'',
      communityType: 'ANNOUNCEMENT',
    });
    setFormErrors({});
    setOpenDialog(true);
  };

  const handleOpenEdit = (wall: any) => {
    setIsEditMode(true);
    setEditingId(wall.id);
    setFormData({
      nameEn: wall.name.en || '',
      nameAr: wall.name.ar || '',
      buildingId: wall.buildingId || wall.buildngId || '',
      descriptionEn: wall.description?.en || '',
      descriptionAr: wall.description?.ar || '',
      communityType: wall.communityType,
    });
    setFormErrors({});
    setOpenDialog(true);
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    const payload: any = {
      name: {
        en: formData.nameEn.trim(),
        ...(formData.nameAr.trim() && { ar: formData.nameAr.trim() }),
      },
      communityType: formData.communityType,
    };

    if (formData.descriptionEn.trim() || formData.descriptionAr.trim()) {
      payload.description = {
        en: formData.descriptionEn.trim(),
        ...(formData.descriptionAr.trim() && { ar: formData.descriptionAr.trim() }),
      };
    }

    let result;
    if (isEditMode && editingId) {
      result = await dispatch(editCommunityWall({ communityWallId: editingId, ...payload }));
    } else {
      result = await dispatch(addCommunityWall({ buildingId: formData.buildingId, ...payload })); // adjust buildingId as needed
    }

    const success = isEditMode
      ? editCommunityWall.fulfilled.match(result)
      : addCommunityWall.fulfilled.match(result);

    if (success) {
      toast.success(isEditMode ? 'Wall updated!' : 'Wall created!');
      setOpenDialog(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const result = await dispatch(removeCommunityWall({ communityWallId: deleteId }));

    if (removeCommunityWall.fulfilled.match(result)) {
      toast.success('Wall deleted successfully');
      if (walls.length === 1 && page > 1) setPage(page - 1);
    }
    setDeleteId(null);
  };

  const typeBgMap: Record<string, string> = {
  EVENT: "bg-green-100",
  ANNOUNCEMENT: "bg-yellow-100",
  NEWS_LETTER: "bg-purple-100",
};


  const getTypeIcon = (type: CommunityType) => {
    switch (type) {
      case 'EVENT':
        return <Calendar className="h-4 w-4" />;
      case 'ANNOUNCEMENT':
        return <Megaphone className="h-4 w-4" />;
      case 'NEWS_LETTER':
        return <Newspaper className="h-4 w-4" />;
    }
  };

  const getTypeBadge = (type: CommunityType) => {
    const variants: Record<CommunityType, string> = {
      EVENT: 'bg-purple-100 text-purple-800',
      ANNOUNCEMENT: 'bg-blue-100 text-blue-800',
      NEWS_LETTER: 'bg-emerald-100 text-emerald-800',
    };
    return <Badge className={`${variants[type]} flex items-center gap-1`}>
      {getTypeIcon(type)} {COMMUNITY_TYPE_LABELS[type]}
    </Badge>;
  };

  const formatDate = (date: string) => {
    try {
      return format(new Date(date), 'dd MMM yyyy');
    } catch {
      return '—';
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Walls</p>
              <span className="text-2xl font-bold">{loading ? <Skeleton className="h-10 w-20" /> : total}</span>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-100">
              <Megaphone className="h-10 w-10 text-blue-600 bg-blue-100 " />
            </div>
          </CardContent>
        </Card>
        {['EVENT', 'ANNOUNCEMENT', 'NEWS_LETTER'].map((type) => (
          <Card 
            key={type} 
            className="border-0 shadow-sm"
          >
            <CardContent className="flex items-center justify-between p-6">
              <div>
                <p className="text-sm text-muted-foreground">
                  {COMMUNITY_TYPE_LABELS[type as CommunityType]}s
                </p>

                <span className="text-2xl font-bold">
                  {loading 
                    ? <Skeleton className="h-10 w-16" /> 
                    : walls.filter(w => w.communityType === type).length
                  }
                </span>
              </div>

              <div className={`p-3 rounded-xl text-2xl  ${typeBgMap[type]}`}>
                {getTypeIcon(type as CommunityType)}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Community Walls</CardTitle>
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search walls..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              <Select value={filterBuildingId} onValueChange={(val) => setFilterBuildingId(val === 'all' ? '' : val)}>
                <SelectTrigger className="w-full sm:w-56">
                  <SelectValue placeholder="All Buildings" />
                </SelectTrigger>
                <SelectContent>
                  {buildings.map((building: any) => (
                    <SelectItem key={building.id} value={building.id}>
                      {building.name?.[currentLang] || building.name?.en || 'Unnamed Building'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
 
              <Dialog open={openDialog} onOpenChange={setOpenDialog} >
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" />Add Community Wall
                  </Button>
                </DialogTrigger>

                <DialogContent className="h-[90vh] overflow-y-auto sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Community Wall' : 'Create New Community Wall'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    <div>
                      <Label>Name (English) *</Label>
                      <Input
                        value={formData.nameEn}
                        maxLength={100}
                        onChange={(e) => setFormData(prev => ({ ...prev, nameEn: e.target.value }))}
                        placeholder="Monthly Meeting"
                        className={formErrors.nameEn ? 'border-red-500' : ''}
                      />
                      {formErrors.nameEn && <p className="text-xs text-red-500 mt-1">{formErrors.nameEn}</p>}
                    </div>

                    <div>
                      <Label>Name (Arabic)</Label>
                      <Input
                        value={formData.nameAr}
                        onChange={(e) => setFormData(prev => ({ ...prev, nameAr: e.target.value }))}
                        placeholder="الاجتماع الشهري"
                        dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                      />
                    </div>
                    <div className='flex gap-10'>
                    <div>
                      <Label>Type *</Label>
                      <Select
                        value={formData.communityType}
                        onValueChange={(v) => setFormData(prev => ({ ...prev, communityType: v as CommunityType }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="EVENT">Event</SelectItem>
                          <SelectItem value="ANNOUNCEMENT">Announcement</SelectItem>
                          <SelectItem value="NEWS_LETTER">News Letter</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Building *</Label>
                      <Select
                        value={formData.buildingId}
                        onValueChange={(v) => setFormData(prev => ({ ...prev, buildingId: v }))}
                        disabled={buildingsLoading}
                      >
                        <SelectTrigger className={formErrors.buildingId ? 'border-red-500' : ''}>
                          <SelectValue placeholder={buildingsLoading ? "Loading buildings..." : "Select building"} />
                        </SelectTrigger>
                        <SelectContent>
                          {buildings.map((b: any) => (
                            <SelectItem key={b.id} value={b.id}>
                              {currentLang === 'ar' && b.name?.ar ? b.name.ar : b.name?.en || b.id}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {formErrors.buildingId && <p className="text-xs text-red-500 mt-1">{formErrors.buildingId}</p>}
                    </div>
                    </div>

                    <div>
                      <Label>Description (English)</Label>
                      <textarea
                        rows={3}
                        value={formData.descriptionEn}
                        onChange={(e) => setFormData(prev => ({ ...prev, descriptionEn: e.target.value }))}
                        placeholder="Join us for the monthly community meeting..."
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
                      />
                    </div>

                    <div>
                      <Label>Description (Arabic)</Label>
                      <textarea
                        rows={3}
                        value={formData.descriptionAr}
                        onChange={(e) => setFormData(prev => ({ ...prev, descriptionAr: e.target.value }))}
                        placeholder="انضم إلينا في الاجتماع الشهري للمجتمع..."
                        dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm resize-none"
                      />
                    </div>
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setOpenDialog(false)}>Cancel</Button>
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
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-64" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-32 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell className="text-right space-x-2">
                        <Skeleton className="h-8 w-8 inline-block" />
                        <Skeleton className="h-8 w-8 inline-block" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : walls.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                      No community walls found
                    </TableCell>
                  </TableRow>
                ) : (
                  walls.map((wall) => (
                    <TableRow key={wall.id}>
                      <TableCell className="font-medium">
                        <div>{getDisplayName(wall.name)}</div>
                        {wall.description && (
                          <div className="text-sm text-muted-foreground mt-1">
                            {currentLang === 'ar' && wall.description.ar
                              ? wall.description.ar.slice(0, 60) + (wall.description.ar.length > 60 ? '...' : '')
                              : wall.description.en?.slice(0, 60) + (wall.description.en && wall.description.en.length > 60 ? '...' : '')}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>{getTypeBadge(wall.communityType)}</TableCell>
                      <TableCell>{formatDate(wall.createdAt)}</TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleOpenEdit(wall)}
                          className="bg-emerald-600 hover:bg-emerald-700 rounded-xl" aria-label="Edit" title="Edit">
                          <Edit className="h-4 w-4 text-white" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setDeleteId(wall.id)}
                          className="bg-red-600/70 hover:bg-red-700 rounded-xl" aria-label="Delete" title="Delete">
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
        <div className="px-6 pb-6">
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
            <AlertDialogTitle className="text-xl">Permanently Delete Community Wall?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the wall
              and all its posts/comments.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {wallToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  To confirm deletion, type the wall name exactly as shown:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2 break-all">
                  {targetConfirmationText}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-wall-input">
                  Enter the name above to continue:
                </Label>
                <Input
                  id="confirm-wall-input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type the wall name..."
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
              {removeLoading ? 'Deleting...' : 'Delete Wall'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
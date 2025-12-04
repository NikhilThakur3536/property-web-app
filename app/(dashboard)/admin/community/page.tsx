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

export default function CommunityWallsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { list, loading, addLoading, editLoading, removeLoading, error, addError, editError, removeError } = useSelector(
    (state: RootState) => state.communityWall || {}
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

  const [formData, setFormData] = useState({
    nameEn: '',
    nameAr: '',
    descriptionEn: '',
    descriptionAr: '',
    communityType: 'ANNOUNCEMENT' as CommunityType,
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  // Fetch walls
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

  // Show error toasts
  useEffect(() => {
    const errors = [error, addError, editError, removeError].filter(Boolean);
    if (errors.length > 0) {
      errors.forEach(err => toast.error(err as string));
    }
  }, [error, addError, editError, removeError, dispatch]);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    if (!formData.nameEn.trim()) errors.nameEn = 'English name is required';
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
      result = await dispatch(addCommunityWall({ buildingId: 'dummy', ...payload })); // adjust buildingId as needed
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

  const getDisplayName = (name: { en: string; ar?: string }): string => {
    return currentLang === 'ar' && name.ar ? name.ar : name.en;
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
      {getTypeIcon(type)} {type.replace('_', ' ')}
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
    <div className="space-y-8 p-6">
      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Walls</p>
              <span className="text-3xl font-bold">{loading ? <Skeleton className="h-10 w-20" /> : total}</span>
            </div>
            <Megaphone className="h-10 w-10 text-blue-600 opacity-20" />
          </CardContent>
        </Card>
        {['EVENT', 'ANNOUNCEMENT', 'NEWS_LETTER'].map((type) => (
          <Card key={type} className="border-0 shadow-sm">
            <CardContent className="flex items-center justify-between p-6">
              <div>
                <p className="text-sm text-muted-foreground">{type.replace('_', ' ')}s</p>
                <span className="text-3xl font-bold">
                  {loading ? <Skeleton className="h-10 w-16" /> : walls.filter(w => w.communityType === type).length}
                </span>
              </div>
              {getTypeIcon(type as CommunityType)}
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold">Community Walls</CardTitle>
            <div className="flex items-center gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search walls..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>

              <Dialog open={openDialog} onOpenChange={setOpenDialog}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Add Wall
                  </Button>
                </DialogTrigger>

                <DialogContent className="sm:max-w-lg">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Community Wall' : 'Create New Wall'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    <div>
                      <Label>Name (English) *</Label>
                      <Input
                        value={formData.nameEn}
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
                    <TableCell colSpan={4} className="text-center py-16 text-muted-foreground">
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
                          className="hover:bg-emerald-100"
                        >
                          <Edit className="h-4 w-4 text-emerald-600" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setDeleteId(wall.id)}
                          className="hover:bg-red-100"
                        >
                          <Trash2 className="h-4 w-4 text-red-600" />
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

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Community Wall?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This wall will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={removeLoading} className="bg-destructive">
              {removeLoading ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
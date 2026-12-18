'use client';

import { formatDate } from '@/lib/format';
import { useEffect, useState, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { debounce } from 'lodash';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import { Search, Plus, Megaphone, ImageIcon, Edit2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import {
  listAdvertisements,
  createAdvertisement,
  editAdvertisement,
  removeAdvertisement,
  AdvertisementEntity,
} from '@/redux/actions/domain/advertisement';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { uploadMediaDomain } from '@/redux/actions/domain/media';

import { AppDispatch, RootState } from '@/redux/store';

const ITEMS_PER_PAGE = 20;

type FormMode = 'create' | 'edit';
type AdStatus = 'ACTIVE' | 'INACTIVE';

export default function AdvertisementsPage() {
  const dispatch = useDispatch<AppDispatch>();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    advertisements = [],
    totalCount = 0,
    loading = false,
    creating = false,
    updating = false,
    deleting = false,
    error = null,
    hasMore = true,
  } = useSelector((state: RootState) => state.advertisement || {});

  const { buildings = [], loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || {}
  );

  const { files: uploadedMediaList = [], loading: mediaLoading } = useSelector(
    (state: RootState) => state.media || {}
  );

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const [searchTerm, setSearchTerm] = useState('');
  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [openDialog, setOpenDialog] = useState(false);
  const [mode, setMode] = useState<FormMode>('create');
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    id: '',
    buildingId: '',
    mediaFile: null as File | null,
    uploadedMediaId: '',
    currentImageUrl: '',
    priority: '1',
    title: '',
    description: '',
    entity: undefined as AdvertisementEntity | undefined,
    status: 'ACTIVE' as AdStatus,
  });

  const activeCount = advertisements.filter((ad) => ad.status === 'ACTIVE').length;

  useEffect(() => {
    dispatch(listDomainBuildings({ limit: 200, offset: 0 }));
  }, [dispatch]);

  useEffect(() => {
    if (uploadedMediaList.length > 0) {
      const latest = uploadedMediaList[uploadedMediaList.length - 1];
      setFormData((prev) => ({
        ...prev,
        uploadedMediaId: latest.id,
        mediaFile: null,
      }));
      toast.success('Image uploaded successfully!');
    }
  }, [uploadedMediaList]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFormData((prev) => ({
      ...prev,
      mediaFile: file,
      uploadedMediaId: '',
      currentImageUrl: URL.createObjectURL(file),
    }));

    dispatch(uploadMediaDomain({ files: [file] }));
  };

  const resetForm = () => {
    setFormData({
      id: '',
      buildingId: '',
      mediaFile: null,
      uploadedMediaId: '',
      currentImageUrl: '',
      priority: '1',
      title: '',
      description: '',
      entity: undefined,
      status: 'ACTIVE',
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const openCreateDialog = () => {
    resetForm();
    setMode('create');
    setOpenDialog(true);
  };

  const openEditDialog = (ad: any) => {
    setFormData({
      id: ad.id,
      buildingId: ad.buildingId,
      mediaFile: null,
      uploadedMediaId: ad.mediaId,
      currentImageUrl: ad.media?.url || '',
      priority: ad.priority.toString(),
      title: ad.title,
      description: ad.description || '',
      entity: ad.entityType || undefined,
      status: ad.status || 'INACTIVE',
    });
    setMode('edit');
    setOpenDialog(true);
  };

  const handleCreate = async () => {
    if (!formData.buildingId) return toast.error('Building is required');
    if (!formData.uploadedMediaId) return toast.error('Image is required');
    if (!formData.title.trim()) return toast.error('Title is required');
    if (!Number.isInteger(Number(formData.priority)) || Number(formData.priority) < 1)
      return toast.error('Priority must be a whole number of 1 or more');

    const result = await dispatch(
      createAdvertisement({
        buildingId: formData.buildingId,
        mediaId: formData.uploadedMediaId,
        priority: parseInt(formData.priority),
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        entityType: formData.entity,
        status: formData.status,
      })
    );

    if (createAdvertisement.fulfilled.match(result)) {
      toast.success('Advertisement created successfully!');
      setOpenDialog(false);
      resetForm();
      dispatch(listAdvertisements({ limit: 20, offset: 0 }));
    } else {
      // keep the dialog and the uploaded image; explain what went wrong
      toast.error(String((result as any).payload || 'Could not create the advertisement. Please check the details.'));
    }
  };

  const handleUpdate = async () => {
    if (!formData.title.trim()) return toast.error('Title is required');

    const result = await dispatch(
      editAdvertisement({
        advertisementId: formData.id,
        mediaId: formData.uploadedMediaId || undefined,
        priority: formData.priority ? parseInt(formData.priority) : undefined,
        title: formData.title.trim() || undefined,
        description: formData.description.trim() || undefined,
        buildingId: formData.buildingId || undefined,
        // '' clears the link (the API stores it as none)
        entityType: (formData.entity ?? '') as AdvertisementEntity,
        status: formData.status,
      })
    );

    if (editAdvertisement.fulfilled.match(result)) {
      toast.success('Advertisement updated successfully!');
      setOpenDialog(false);
      resetForm();
      dispatch(listAdvertisements({ limit: 20, offset: 0 }));
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const result = await dispatch(removeAdvertisement({ advertisementId: deleteId }));

    if (removeAdvertisement.fulfilled.match(result)) {
      toast.success('Advertisement deleted');
      setDeleteId(null);
      dispatch(listAdvertisements({ limit: 20, offset: 0 }));
    }
  };

  const fetchAdvertisements = useCallback(
    async (reset = false) => {
      const offset = reset ? 0 : advertisements.length;
      if (!reset && !hasMore) return;
      if (!reset) setIsLoadingMore(true);

      await dispatch(
        listAdvertisements({
          limit: ITEMS_PER_PAGE,
          offset,
          searchKey: searchTerm.trim() || undefined,
          buildingId: filterBuildingId || undefined,
        })
      );

      if (!reset) setIsLoadingMore(false);
    },
    [dispatch, advertisements.length, hasMore, searchTerm, filterBuildingId]
  );

  useEffect(() => {
    const debounced = debounce(() => fetchAdvertisements(true), 600);
    debounced();
    return () => debounced.cancel();
  }, [searchTerm, filterBuildingId]);

  useEffect(() => {
    fetchAdvertisements(true);
  }, [dispatch]);

  useEffect(() => {
    const handleScroll = () => {
      if (
        window.innerHeight + document.documentElement.scrollTop + 1000 >=
        document.documentElement.offsetHeight
      ) {
        if (!loading && !isLoadingMore && hasMore) {
          fetchAdvertisements();
        }
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loading, isLoadingMore, hasMore, fetchAdvertisements]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  return (
    <div className="space-y-4 p-4 sm:p-5 w-full mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Advertisements</h1>
          <p className="text-sm text-muted-foreground">Manage promotional banners and ads</p>
        </div>

        <div className="flex items-center gap-4 w-full sm:w-auto">
          <div className="relative flex-1 sm:flex-initial">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search title or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 w-full sm:w-80"
            />
          </div>

          <Select
            value={filterBuildingId || 'all'}
            onValueChange={(val) => setFilterBuildingId(val === 'all' ? '' : val)}
          >
            <SelectTrigger className="w-full sm:w-56">
              <SelectValue placeholder="All Buildings" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Buildings</SelectItem>
              {buildings.map((building: any) => (
                <SelectItem key={building.id} value={building.id}>
                  {building.name?.[currentLang] || building.name?.en || 'Unnamed Building'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button onClick={openCreateDialog} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
            <Plus className="h-4 w-4" />
            New Ad
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Total</p>
              <span className="text-2xl font-bold">
                {loading && advertisements.length === 0 ? <Skeleton className="h-10 w-20" /> : totalCount}
              </span>
            </div>
            <div className="p-4 rounded-xl bg-purple-100">
              <Megaphone className="h-6 w-6 text-purple-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Active</p>
              <p className="text-2xl font-bold text-green-600">{activeCount}</p>
            </div>
            <div className="p-4 rounded-xl bg-green-100">
              <Megaphone className="h-6 w-6 text-green-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Inactive</p>
              <p className="text-2xl font-bold text-gray-500">{totalCount - activeCount}</p>
            </div>
            <div className="p-4 rounded-xl bg-gray-100">
              <Megaphone className="h-6 w-6 text-gray-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && advertisements.length === 0 ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="overflow-hidden">
              <Skeleton className="aspect-video w-full" />
              <CardContent className="p-6 space-y-3">
                <Skeleton className="h-6 w-3/4" />
                <Skeleton className="h-4 w-full" />
              </CardContent>
            </Card>
          ))
        ) : advertisements.length === 0 ? (
          <div className="col-span-full text-center py-20">
            <Megaphone className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
            <p className="text-lg font-medium">No advertisements found</p>
            <p className="text-sm text-muted-foreground">
              {searchTerm.trim() || filterBuildingId
                ? 'No results match your search or filter.'
                : 'Create your first advertisement!'}
            </p>
          </div>
        ) : (
          advertisements.map((ad) => (
            <Card
              key={ad.id}
              className="overflow-hidden hover:shadow-xl transition-all duration-300 group relative group/card"
            >
              <div className="relative aspect-video">
                {ad.media?.url ? (
                  <img
                    src={ad.media.url}
                    alt={ad.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="flex items-center justify-center h-full bg-gray-200">
                    <ImageIcon className="h-16 w-16 text-gray-400" />
                  </div>
                )}

                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover/card:opacity-100 transition-opacity flex items-center justify-center gap-3">
                  <Button size="icon" variant="secondary" onClick={() => openEditDialog(ad)} aria-label="Edit" title="Edit">
                    <Edit2 className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="destructive" onClick={() => setDeleteId(ad.id)} aria-label="Delete" title="Delete">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>

                <Badge
                  className="absolute top-3 right-3"
                  variant={ad.status === 'ACTIVE' ? 'default' : 'secondary'}
                >
                  {ad.status}
                </Badge>
                <Badge variant="outline" className="absolute bottom-3 left-3 bg-white/90">
                  Priority {ad.priority}
                </Badge>
                {ad.entityType && (ad.entityType as string) !== 'None' && (
                  <Badge variant="outline" className="absolute bottom-3 right-3 bg-white/90 text-xs">
                    {ad.entityType === 'HomeServiceBooking' ? 'Home Services' : ad.entityType}
                  </Badge>
                )}
              </div>

              <CardContent className="p-6">
                <h3 className="font-semibold text-lg mb-2">{ad.title}</h3>
                {ad.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                    {ad.description}
                  </p>
                )}
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatDate(ad.createdAt)}</span>
                  <span>Building: {ad.building?.name?.[currentLang]}</span>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {isLoadingMore && (
        <div className="text-center py-8 text-muted-foreground">Loading more...</div>
      )}
      {!hasMore && advertisements.length > 0 && (
        <div className="text-center py-8 text-muted-foreground">No more advertisements</div>
      )}

      <Dialog
        open={openDialog}
        onOpenChange={(open) => {
          if (!open) resetForm();
          setOpenDialog(open);
        }}
      >
        <DialogContent className="max-w-2xl max-h-[95vh] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <DialogHeader>
            <DialogTitle>{mode === 'create' ? 'Create New' : 'Edit'} Advertisement</DialogTitle>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className='flex gap-10'>
            <div className="space-y-2">
              <Label>Status *</Label>
              <Select
                value={formData.status}
                onValueChange={(v) => setFormData((p) => ({ ...p, status: v as AdStatus }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                      Active
                    </span>
                  </SelectItem>
                  <SelectItem value="INACTIVE">
                    <span className="flex items-center gap-2">
                      <span className="w-2 h-2 bg-gray-400 rounded-full"></span>
                      Inactive
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Building *</Label>
              <Select
                value={formData.buildingId}
                onValueChange={(v) => setFormData((p) => ({ ...p, buildingId: v }))}
              >
                <SelectTrigger>
                  <SelectValue placeholder={buildingsLoading ? 'Loading...' : 'Select building'} />
                </SelectTrigger>
                <SelectContent>
                  {buildings.map((b: any) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name?.[currentLang] || b.name?.en || 'Unnamed Building'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Link To (Optional)</Label>
              <Select
                value={formData.entity ?? ''}
                onValueChange={(v) =>
                  setFormData((p) => ({
                    ...p,
                    entity: v === '' || v === 'None' ? undefined : (v as AdvertisementEntity),
                  }))
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="None (General banner)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="None">None</SelectItem>
                  <SelectItem value="Payments">Payments</SelectItem>
                  <SelectItem value="HomeServiceBooking">Home Services</SelectItem>
                  <SelectItem value="Community">Community</SelectItem>
                </SelectContent>
              </Select>
              {/* <p className="text-xs text-muted-foreground">
                Where should this ad redirect when clicked?
              </p> */}
            </div>
            </div>

            <div className="space-y-2">
              <Label>Image *</Label>
              <div className="border-2 border-dashed rounded-lg p-8 text-center">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="ad-media-upload"
                  disabled={mediaLoading}
                />
                <label htmlFor="ad-media-upload" className="cursor-pointer block">
                  {formData.mediaFile || formData.currentImageUrl ? (
                    <div className="space-y-4">
                      <img
                        src={
                          formData.mediaFile
                            ? URL.createObjectURL(formData.mediaFile)
                            : formData.currentImageUrl
                        }
                        alt="Preview"
                        className="mx-auto max-h-64 rounded-lg object-cover"
                      />
                      {formData.mediaFile && (
                        <p className="text-sm text-muted-foreground">{formData.mediaFile.name}</p>
                      )}
                    </div>
                  ) : (
                    <div>
                      <div className="mx-auto w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mb-4">
                        <ImageIcon className="h-6 w-6 text-gray-500" />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {mediaLoading ? 'Uploading...' : 'Click to upload image'}
                      </p>
                    </div>
                  )}
                </label>
              </div>
            </div>            

            {/* Priority */}
            <div className="space-y-2">
              <Label>Priority *</Label>
              <Select
                value={formData.priority}
                onValueChange={(v) => setFormData((p) => ({ ...p, priority: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5].map((p) => (
                    <SelectItem key={p} value={p.toString()}>
                      Priority {p} {p === 1 && '(Highest)'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Title */}
            <div className="space-y-2">
              <Label>Title *</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                placeholder="Enter title"
              />
            </div>

            {/* Description */}
            <div className="space-y-2">
              <Label>Description (Optional)</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                placeholder="Optional description..."
                rows={4}
              />
            </div>
          </div>

          <DialogFooter>
            {(() => {
              const missing = [mode === 'create' && !formData.buildingId && 'Building', !formData.uploadedMediaId && 'Image', !formData.title.trim() && 'Title'].filter(Boolean);
              return missing.length ? <p role="status" className="mr-auto text-xs text-amber-700">Required: {missing.join(', ')}</p> : null;
            })()}
            
            <Button
              variant="outline"
              onClick={() => {
                setOpenDialog(false);
                resetForm();
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={mode === 'create' ? handleCreate : handleUpdate}
              disabled={
                creating ||
                updating ||
                mediaLoading
              }
              className="bg-emerald-600 hover:bg-emerald-700"
            >
              {creating || updating ? 'Saving...' : mode === 'create' ? 'Create' : 'Update'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Advertisement?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The advertisement will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-600 hover:bg-red-700"
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
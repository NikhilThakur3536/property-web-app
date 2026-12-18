'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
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
import { Search, Plus, Edit, Trash2, Home, DollarSign, CheckCircle2, ImageIcon, X, Eye } from 'lucide-react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';

import {
  listHomeServices,
  addHomeService,
  editHomeService,
  removeHomeService,
} from '@/redux/actions/domain/homeService';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { uploadMediaDomain } from '@/redux/actions/domain/media';
import type { MediaFile } from '@/redux/actions/domain/media';
import { listServiceProviderDepartments } from '@/redux/actions/domain/serviceProviderDepartment';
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { list, loading, error, addSuccess, editSuccess, removeSuccess } = useSelector(
    (state: RootState) => state.homeService || {}
  );

  const { list: departments = [], totalCount = 0, loading:departmentLoading, error:departmentError } = useSelector(
    (state: RootState) => state.serviceProviderDepartment || {}
  );

  const { buildings, loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const mediaState = useSelector((state: RootState) => state.media || { files: [], loading: false, error: null });
  const { files: uploadedMediaList, loading: mediaLoading, error: mediaError } = mediaState;

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const count = list?.count || 0;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  const [confirmText, setConfirmText] = useState('');
  const [confirmError, setConfirmError] = useState('');

  const [searchTerm, setSearchTerm] = useState('');

  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const rawServices = list?.rows || [];
  const searchLower = searchTerm.trim().toLowerCase();
  const services = searchLower
    ? rawServices.filter((s: any) =>
        [s.title?.en, s.title?.ar, s.building?.name?.en, s.buildingTower?.name?.en, s.status]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(searchLower)
      )
    : rawServices;
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    buildingId: '',
    titleEn: '',
    price: '',
    departmentId:"",
    mediaFile: null as File | null,
    uploadedMedia: null as MediaFile | null,
  });

  const activeCount = services.filter((s: any) => s.status === 'ACTIVE').length;

  useEffect(() => {
    dispatch(listDomainBuildings({ limit: 1000 }));
  }, [dispatch]);

  const fetchServices = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listHomeServices({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          buildingId:filterBuildingId || undefined,
          searchKey: search?.trim() || undefined,
        })
      );
    },
    [dispatch,filterBuildingId]
  );

  useEffect(()=>{
    dispatch(listServiceProviderDepartments({limit:20,offset:0}))
  },[dispatch])

  const getDisplayTitle = (service: any) =>
    currentLang === 'ar' && service.title?.ar ? service.title.ar : service.title?.en || '—';

  const serviceToDelete = deleteId
    ? services.find((s: any) => s.id === deleteId)
    : null;

  const targetConfirmationText = serviceToDelete
    ? getDisplayTitle(serviceToDelete)
    : '';

  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

    useEffect(() => {
  if (!buildingsLoading && buildings.length > 0 && !filterBuildingId) {
    setFilterBuildingId(buildings[0].id);
  }
}, [buildings, buildingsLoading, filterBuildingId]);

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchServices(1, term);
    }, 500),
    [fetchServices]
  );

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchServices(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchServices]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
    if (mediaError) {
      toast.error(mediaError || 'Failed to upload image');
      setFormData(prev => ({ ...prev, mediaFile: null, uploadedMedia: null }));
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
    if (addSuccess) {
      toast.success('Home service added successfully!');
    }
    if (editSuccess) {
      toast.success('Home service updated successfully!');
    }
    if (removeSuccess) {
      toast.success('Home service deleted successfully!');
    }
  }, [error, mediaError, addSuccess, editSuccess, removeSuccess, dispatch]);

  useEffect(() => {
    if (uploadedMediaList.length > 0) {
      const latest = uploadedMediaList[uploadedMediaList.length - 1];
      setFormData(prev => ({ ...prev, uploadedMedia: latest }));
    }
  }, [uploadedMediaList]);

  useEffect(() => {
    if (!open) {
      setFormData(prev => ({
        ...prev,
        mediaFile: null,
        uploadedMedia: null,
      }));
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [open]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({
      buildingId: '',
      titleEn: '',
      departmentId:'',
      price: '',
      mediaFile: null,
      uploadedMedia: null,
    });
    setErrors({});
    setOpen(true);
  };

  const handleOpenEdit = (service: any) => {
    setIsEditMode(true);
    setEditingId(service.id);
    setFormData({
      buildingId: service.buildingId || '',
      titleEn: service.title?.en || '',
      departmentId: service.departmentId || service.department?.id || '',
      price: service.price ? service.price.toString() : '',
      mediaFile: null,
      uploadedMedia: service.media || null,
    });
    setErrors({});
    setOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file');
      e.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Image must be less than 5 MB');
      e.target.value = '';
      return;
    }

    setFormData(prev => ({
      ...prev,
      mediaFile: file,
      uploadedMedia: null,
    }));

    dispatch(uploadMediaDomain({ files: [file] }));
  };

  // Drop error messages as soon as the field they belong to becomes valid.
  useEffect(() => {
    setErrors((prev) => {
      const keys = Object.keys(prev);
      if (!keys.length) return prev;
      const now = buildErrors();
      const next: Record<string, string> = {};
      keys.forEach((k) => {
        if (now[k]) next[k] = now[k];
      });
      return keys.every((k) => next[k] === prev[k]) && Object.keys(next).length === keys.length ? prev : next;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData]);

  const buildErrors = (): Record<string, string> => {
    const newErrors: Record<string, string> = {};

    if (!formData.buildingId) newErrors.buildingId = 'Building is required';
    if (!formData.titleEn.trim()) newErrors.titleEn = 'Title (English) is required';
    else if (formData.titleEn.trim().length > 100) newErrors.titleEn = 'Title must be 100 characters or fewer';
    if (!formData.departmentId) newErrors.departmentId = 'Department is required';
    if (!formData.price || isNaN(Number(formData.price)) || Number(formData.price) <= 0) {
      newErrors.price = 'Valid price in AED is required';
    }
    if (!formData.uploadedMedia && !formData.mediaFile) {
      newErrors.media = 'Please upload an image';
    }

    return newErrors;
  };

  const validateForm = (): boolean => {
    const newErrors = buildErrors();
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix all errors');
      return;
    }

    const payload: any = {
      buildingId: formData.buildingId,
      title: { en: formData.titleEn.trim() },
      price: Number(formData.price),
      departmentId:formData.departmentId,
    };

    if (formData.uploadedMedia?.id) {
      payload.mediaId = formData.uploadedMedia.id;
    }

    const result = isEditMode && editingId
      ? await dispatch(editHomeService({ homeServiceId: editingId, ...payload }))
      : await dispatch(addHomeService(payload));

    if (addHomeService.fulfilled.match(result) || editHomeService.fulfilled.match(result)) {
      setOpen(false);
      fetchServices(page, searchTerm);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    await dispatch(removeHomeService({ homeServiceId: deleteId }));
    setDeleteId(null);
    if (services.length === 1 && page > 1) setPage(p => p - 1);
  };

  const getBuildingName = (service: any) => {
    const name = service.building?.name || service.buildingTower?.name || {};
    return currentLang === 'ar' && name.ar ? name.ar : name.en || '—';
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Total Services</p>
              <span className="text-2xl font-bold mt-2">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-purple-100">
              <Home className="h-6 w-6 text-purple-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Active</p>
              <span className="text-2xl font-bold mt-2">
                {loading ? <Skeleton className="h-10 w-20" /> : activeCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-teal-100">
              <CheckCircle2 className="h-6 w-6 text-teal-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-6">
            <div>
              <p className="text-sm text-muted-foreground">Average Price (AED)</p>
              <span className="text-2xl font-bold mt-2">
                {loading ? <Skeleton className="h-10 w-32" /> : services.length > 0
                  ? `AED ${Math.round(services.reduce((acc: number, s: any) => acc + (s.price || 0), 0) / services.length)}`
                  : 'AED 0'}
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
            <CardTitle className="text-lg font-semibold">Home Services</CardTitle>
            <div className="flex flex-wrap items-center gap-4">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search services..."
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

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Add Service
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Home Service' : 'Add New Home Service'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-4 py-4">
                    {/* Building */}
                    <div className="grid gap-2">
                      <Label>Building *</Label>
                      <Select
                        value={formData.buildingId}
                        onValueChange={(v) => setFormData(prev => ({ ...prev, buildingId: v }))}
                        disabled={buildingsLoading}
                      >
                        <SelectTrigger className={errors.buildingId ? 'border-red-500' : ''}>
                          <SelectValue placeholder={buildingsLoading ? "Loading..." : "Select building"} />
                        </SelectTrigger>
                        <SelectContent>
                          {buildings.map((b: any) => (
                            <SelectItem key={b.id} value={b.id}>
                              {currentLang === 'ar' && b.name?.ar ? b.name.ar : b.name?.en || b.id}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.buildingId && <p className="text-sm text-red-500">{errors.buildingId}</p>}
                    </div>
                    <div className="grid gap-2">
                      <Label>Department *</Label>
                      <Select
                        value={formData.departmentId}
                        onValueChange={(v) => setFormData(prev => ({ ...prev, departmentId: v }))}
                        disabled={departmentLoading}
                      >
                        <SelectTrigger className={errors.departmentId ? 'border-red-500' : ''}>
                          <SelectValue placeholder={departmentLoading ? "Loading..." : "Select department"} />
                        </SelectTrigger>
                        <SelectContent>
                          {departments.map((b: any) => (
                            <SelectItem key={b.id} value={b.id}>
                              {currentLang === 'ar' && b.name?.ar ? b.name.ar : b.name?.en || b.id}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {errors.departmentId && <p className="text-sm text-red-500">{errors.departmentId}</p>}
                    </div>

                    {/* Title */}
                    <div className="grid gap-2">
                      <Label>Title (English) *</Label>
                      <Input
                        value={formData.titleEn}
                        maxLength={100}
                        onChange={(e) => setFormData(prev => ({ ...prev, titleEn: e.target.value }))}
                        placeholder="e.g. Deep Cleaning, AC Maintenance"
                        className={errors.titleEn ? 'border-red-500' : ''}
                      />
                      {errors.titleEn && <p className="text-sm text-red-500">{errors.titleEn}</p>}
                    </div>

                    {/* Price */}
                    <div className="grid gap-2">
                      <Label>Price (AED) *</Label>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        value={formData.price}
                        onChange={(e) => setFormData(prev => ({ ...prev, price: e.target.value }))}
                        placeholder="250.00"
                        className={errors.price ? 'border-red-500' : ''}
                      />
                      {errors.price && <p className="text-sm text-red-500">{errors.price}</p>}
                    </div>

                    {/* Media Upload */}
                    <div className="grid gap-2">
                      <Label>Service Image *</Label>
                      <div className="border-2 border-dashed rounded-lg p-6 text-center">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                          id="serviceImage"
                          disabled={mediaLoading}
                        />
                        <label htmlFor="serviceImage" className="cursor-pointer block">
                          <div className="mx-auto w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mb-4">
                            {formData.mediaFile || formData.uploadedMedia ? (
                              <img
                                src={formData.uploadedMedia?.url || URL.createObjectURL(formData.mediaFile!)}
                                alt="Preview"
                                className="w-full h-full object-cover rounded-full"
                              />
                            ) : (
                              <ImageIcon className="h-6 w-6 text-gray-400" />
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {mediaLoading
                              ? 'Uploading...'
                              : formData.mediaFile
                              ? `Selected: ${formData.mediaFile.name}`
                              : formData.uploadedMedia
                              ? 'Image ready'
                              : 'Click to upload image'}
                            {' | '}
                            <span className="text-primary font-medium">Browse</span>
                          </p>
                        </label>
                      </div>
                      {errors.media && <p className="text-sm text-red-500">{errors.media}</p>}
                    </div>
                  </div>

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button
                      onClick={handleSubmit}
                      disabled={loading || mediaLoading}
                      className="bg-emerald-600 hover:bg-emerald-700"
                    >
                      {loading || mediaLoading ? 'Saving...' : isEditMode ? 'Update' : 'Create'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-lg border overflow-hidden">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  <TableHead>Service Title</TableHead>
                  <TableHead>Building</TableHead>
                  <TableHead>Price (AED)</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-12 w-12 rounded-lg" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-64" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-5 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-9 w-24 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : services.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      {searchLower ? 'No services match your search' : 'No home services found'}
                    </TableCell>
                  </TableRow>
                ) : (
                  services.map((service: any) => (
                    <TableRow key={service.id}>
                      {/* <TableCell>
                        {service.media?.url ? (
                          <button
                            onClick={() => setPreviewImage(service.media.url)}
                            className="p-1 rounded hover:bg-gray-100 transition"
                          >
                            <img src={service.media.url} alt={getDisplayTitle(service)} className="h-12 w-12 object-cover rounded-lg" />
                          </button>
                        ) : (
                          <div className="h-12 w-12 bg-gray-200 rounded-lg flex items-center justify-center">
                            <ImageIcon className="h-6 w-6 text-gray-400" />
                          </div>
                        )}
                      </TableCell> */}
                      <TableCell className="font-medium">{getDisplayTitle(service)}</TableCell>
                      <TableCell className="text-muted-foreground">{getBuildingName(service)}</TableCell>
                      <TableCell className="font-medium">AED {service.price ?? 0}</TableCell>
                      <TableCell>
                        <Badge variant={service.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {service.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        {service.media?.url && (
                          <Button size="icon" variant="ghost" onClick={() => setPreviewImage(service.media.url)} className="bg-blue-600 hover:bg-blue-700 rounded-xl" aria-label="View details" title="View details">
                            <Eye className="h-4 w-4" color='white'/>
                          </Button>
                        )}
                        <Button size="icon" variant="ghost" className="bg-emerald-600 hover:bg-emerald-700 rounded-xl" onClick={() => handleOpenEdit(service)} aria-label="Edit" title="Edit">
                          <Edit className="h-4 w-4" color='white' />
                        </Button>
                        <Button size="icon" variant="ghost" className="bg-red-600/70 hover:bg-red-700 rounded-xl" onClick={() => setDeleteId(service.id)} aria-label="Delete" title="Delete">
                          <Trash2 className="h-4 w-4" color='white'/>
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="mt-4 flex justify-center">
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
        </CardContent>
      </Card>

      {/* Full Image Preview */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-4xl p-0 bg-black/90 border-0">
          <div className="relative">
            <Button
              size="icon"
              variant="ghost"
              className="absolute right-4 top-4 z-10 bg-black/50 hover:bg-black/70"
              onClick={() => setPreviewImage(null)} aria-label="Close" title="Close">
              <X className="h-6 w-6 text-white" />
            </Button>
            {previewImage && (
              <img
                src={previewImage}
                alt="Service preview"
                className="w-full max-h-[85vh] object-contain"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl">Permanently Delete Home Service?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the service
              and remove it from all booking options.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {serviceToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  To confirm deletion, type the service title exactly as shown:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2 break-all">
                  {targetConfirmationText}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-service-input">
                  Enter the title above to continue:
                </Label>
                <Input
                  id="confirm-service-input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type the service title..."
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
              {loading ? 'Deleting...' : 'Delete Service'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
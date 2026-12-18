'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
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
import api from '@/lib/axiosInstance';
import { uploadMediaDomain } from '@/redux/actions/domain/media';
import { Search, Plus, Edit, Trash2, ImageIcon, Home, X, Eye } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogHeader,
  DialogTitle,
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
import { toast } from 'sonner';
import { listLandlords } from '@/redux/actions/domain/landlord';
import {
  listProperties,
  addProperty,
  editProperty,
  removeProperty,
} from '@/redux/actions/domain/property';
import { listDomainBuildingTowers } from '@/redux/actions/domainBuildingTower';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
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
import type { MediaFile } from '@/redux/actions/domain/media';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

const ITEMS_PER_PAGE = 10;

export default function PropertiesTable() {
  const dispatch = useDispatch<AppDispatch>();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const [filterTowerId, setFilterTowerId] = useState<string>('');
  // Summary counts come from the full filtered dataset, not just the visible page.
  const [stats, setStats] = useState<{ total: number; occupied: number; vacant: number } | null>(null);


  const {
    properties = [],
    totalCount = 0,
    loading: propertiesLoading = true,
    adding,
    editing,
    removing,
    error,
    addError,
    editError,
    removeError,
    removeSuccess,
  } = useSelector((state: RootState) => state.property ?? {});

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const landlordState = useSelector((state: RootState) => state.landlord);
  const landlords = landlordState.landlords;
  const landlordLoading = landlordState.loading;

  const mediaState = useSelector((state: RootState) => state.media || { files: [], loading: false, error: null });
  const { files: uploadedMediaList, loading: mediaLoading, error: mediaError } = mediaState;

  const { buildings, loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );
  const { towers, loading: towersLoading } = useSelector(
    (state: RootState) => state.domainBuildingTower || { rows: [] }
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const [confirmText, setConfirmText] = useState('');
  const [confirmError, setConfirmError] = useState('');

  const [formData, setFormData] = useState({
    nameEn: '',
    nameAr: '',
    locationEn: '',
    locationAr: '',
    internalArea:'',
    balconyArea:'',
    parkingLot:'',
    area: '',
    bedrooms: '',
    floor: '',
    noOfAdults: '',
    ownerId: '',
    buildingId: '',
    unit:'',
    buildingTowerId: '',
    propertyStatus:'',
    isHandedOver: false,
    mediaFile: null as File | null,
    uploadedMedia: null as MediaFile | null,
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFormData(prev => ({
      ...prev,
      mediaFile: file,
      uploadedMedia: null, 
    }));

    dispatch(uploadMediaDomain({ files: [file] }));
  };

  const getPropertyName = (property: any) =>
    currentLang === 'ar' && property.name?.ar ? property.name.ar : property.name?.en || '—';

  useEffect(() => {
      if (filterBuildingId || formData.buildingId) {
        dispatch(listDomainBuildingTowers({
          buildingId: filterBuildingId||formData?.buildingId,
          limit: 100,
          offset: 0,
        }));
      }
    }, [filterBuildingId, dispatch, formData.buildingId]);


    const propertyToDelete = deleteId
    ? properties.find((p: any) => p.id === deleteId)
    : null;

  const targetConfirmationText = propertyToDelete
    ? getPropertyName(propertyToDelete)
    : '';

  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();
    

  useEffect(() => {
    if (uploadedMediaList.length > 0) {
      const latestMedia = uploadedMediaList[uploadedMediaList.length - 1];
      setFormData(prev => ({ ...prev, uploadedMedia: latestMedia }));
    }
  }, [uploadedMediaList]);

  useEffect(() => {
    if (mediaError) {
      toast.error(mediaError || 'Failed to upload image');
      setFormData(prev => ({ ...prev, mediaFile: null, uploadedMedia: null }));
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  }, [mediaError]);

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

  const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));


  const fetchProperties = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listProperties({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
          buildingId:filterBuildingId || undefined,
          buildingTowerId:filterTowerId || undefined, 
        })
      );
    },
    [dispatch,filterBuildingId,filterTowerId]
  );

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const res = await api.post('/property/list', {
          limit: 1000,
          offset: 0,
          ...(searchTerm.trim() && { searchKey: searchTerm.trim() }),
          ...(filterBuildingId && { buildingId: filterBuildingId }),
          ...(filterTowerId && { buildingTowerId: filterTowerId }),
        });
        const rows: any[] = res.data?.data?.rows ?? [];
        const total = res.data?.data?.count ?? rows.length;
        const occupied = rows.filter((p) => p.isHandedOver).length;
        if (!cancelled) setStats({ total, occupied, vacant: rows.length - occupied });
      } catch {
        if (!cancelled) setStats(null);
      }
    }, 300);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [searchTerm, filterBuildingId, filterTowerId, properties.length, totalCount]);

  // Search changes go back to page 1; paging keeps the search term and filters.
  useEffect(() => {
    setPage(1);
  }, [searchTerm, filterBuildingId, filterTowerId]);

  useEffect(() => {
    const t = setTimeout(() => fetchProperties(page, searchTerm), searchTerm.trim() ? 500 : 0);
    return () => clearTimeout(t);
  }, [page, searchTerm, fetchProperties]);

  // If the current page runs past the last one (e.g. after a delete), step back.
  useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  useEffect(() => {
    dispatch(listLandlords({ limit: 100, offset: 0 }));
    dispatch(listDomainBuildingTowers({ limit: 100, offset: 0 }));
    dispatch(listDomainBuildings({ limit: 100, offset: 0 }));
  }, [dispatch]);

  useEffect(() => {
    if (error) toast.error(error);
    if (addError) toast.error(addError);
    if (editError) toast.error(editError);
    if (removeError) toast.error(removeError);
    if (removeSuccess) toast.success('Property deleted successfully');
  }, [error, addError, editError, removeError, removeSuccess]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({
      nameEn: '',
      nameAr: '',
      locationEn: '',
      locationAr: '',
      area: '',
      internalArea:'',
      balconyArea:'',
      parkingLot:'',
      bedrooms: '',
      floor: '',
      unit:'',
      noOfAdults: '',
      ownerId: '',
      buildingId: '',
      buildingTowerId: '',
      propertyStatus:"",
      isHandedOver: false,
      mediaFile: null,
      uploadedMedia: null,
    });
    setOpen(true);
  };

  const handleOpenEdit = (property: any) => {
    setIsEditMode(true);
    setEditingId(property.id);
    setFormData({
      nameEn: property.name?.en || '',
      nameAr: property.name?.ar || '',
      locationEn: property.location?.en || '',
      locationAr: property.location?.ar || '',
      area: property.area?.toString() || '',
      internalArea:property.internalArea?.toString() || '',
      balconyArea:property.balconyArea?.toString() || '',
      parkingLot: property.parkingLot || '',
      bedrooms: property.bedrooms?.toString() || '',
      floor: property.floor?.toString() || '',
      noOfAdults: property.noOfAdults?.toString() || '',
      ownerId: property.ownerId || '',
      unit:property.unit||'',
      propertyStatus:property.propertyStatus||'',
      buildingId: property.buildingId || '',
      buildingTowerId: property.buildingTowerId || '',
      isHandedOver: !!property.isHandedOver,
      mediaFile: null,
      uploadedMedia: null,
    });
    setOpen(true);
  };

  const handleSubmit = async () => {
    const missing: string[] = [];
    if (!formData.nameEn.trim()) missing.push('Name');
    if (!formData.locationEn.trim()) missing.push('Location');
    if (!formData.area || !(parseFloat(formData.area) > 0)) missing.push('Area');
    if (!String(formData.unit ?? '').trim()) missing.push('Unit');
    if (formData.bedrooms === '' || formData.bedrooms == null) missing.push('Bedrooms');
    if (formData.floor === '' || formData.floor == null) missing.push('Floor');
    if (!formData.ownerId) missing.push('Owner');
    if (!formData.buildingId) missing.push('Building');
    if (!formData.uploadedMedia && !(isEditMode && editingId)) missing.push('Image');
    if (missing.length) {
      toast.error(`Please fill in the required fields: ${missing.join(', ')}`);
      return;
    }
    if (!formData.uploadedMedia) {
      toast.error('Please upload an image');
      return;
    }

    const payload: any = {
      name: { en: formData.nameEn.trim() },
      location: { en: formData.locationEn.trim() },
      internalArea: parseFloat(formData.internalArea) || 0,
      balconyArea: parseFloat(formData.balconyArea.trim()) || '',
      parkingLot: formData.parkingLot.trim() || '',
      area: parseFloat(formData.area) || 0,
      bedrooms: parseInt(formData.bedrooms) || 0,
      floor: parseInt(formData.floor) || 0,
      noOfAdults: parseInt(formData.noOfAdults) || 0,
      ownerId: formData.ownerId || undefined,
      propertyStatus:formData.propertyStatus ||'',
      buildingId: formData.buildingId || undefined,
      buildingTowerId: formData.buildingTowerId || undefined,
      isHandedOver: formData.isHandedOver,
      unit:formData.unit,
      mediaIds: [formData.uploadedMedia.id],
    };

    if (formData.nameAr.trim()) payload.name.ar = formData.nameAr.trim();
    if (formData.locationAr.trim()) payload.location.ar = formData.locationAr.trim();

    const result = isEditMode && editingId
      ? await dispatch(editProperty({ propertyId: editingId, ...payload }))
      : await dispatch(addProperty(payload));

    if (addProperty.fulfilled.match(result) || editProperty.fulfilled.match(result)) {
      toast.success(isEditMode ? 'Property updated successfully!' : 'Property added successfully!');
      setOpen(false);
      fetchProperties(page, searchTerm);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const result = await dispatch(removeProperty({ propertyId: deleteId }));
    if (removeProperty.fulfilled.match(result)) {
      if (properties.length === 1 && page > 1) setPage(p => p - 1);
      else fetchProperties(page, searchTerm);
    }
    setDeleteId(null);
  };


  const getBuildingName = (building: any) =>
    currentLang === 'ar' && building?.name?.ar ? building.name.ar : building?.name?.en || '—';

  const getTowerName = (tower: any) =>
    currentLang === 'ar' && tower?.name?.ar ? tower.name.ar : tower?.name?.en || '—';

  const getOwnerName = (owner: any) => {
    if (!owner) return '—';
    const first = currentLang === 'ar' && owner.firstName?.ar ? owner.firstName.ar : owner.firstName?.en || '';
    const last = currentLang === 'ar' && owner.lastName?.ar ? owner.lastName.ar : owner.lastName?.en || '';
    return `${first} ${last}`.trim() || '—';
  };

  const getLandlordName = (landlord: any) => {
    if (!landlord) return '—';
    const first = currentLang === 'ar' && landlord.firstName?.ar ? landlord.firstName.ar : landlord.firstName?.en || '';
    const last = currentLang === 'ar' && landlord.lastName?.ar ? landlord.lastName.ar : landlord.lastName?.en || '';
    return `${first} ${last}`.trim() || '—';
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Properties</span>
              <span className="text-2xl font-bold">
                {propertiesLoading ? <Skeleton className="h-10 w-24" /> : (stats?.total ?? totalCount)}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-100">
              <Home className="h-6 w-6 text-blue-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Occupied</span>
              <span className="text-2xl font-bold">
                {propertiesLoading ? <Skeleton className="h-10 w-24" /> : stats?.occupied ?? properties.filter(p => p.isHandedOver).length}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-teal-100">
              <Home className="h-6 w-6 text-teal-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Vacant</span>
              <span className="text-2xl font-bold">
                {propertiesLoading ? <Skeleton className="h-10 w-24" /> : stats?.vacant ?? properties.filter(p => !p.isHandedOver).length}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-orange-100">
              <Home className="h-6 w-6 text-orange-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Properties</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search properties..."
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
                  <SelectItem value="all">All Buildings</SelectItem>
                  {buildings.map((building: any) => (
                    <SelectItem key={building.id} value={building.id}>
                      {building.name?.[currentLang] || building.name?.en || 'Unnamed Building'}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={filterTowerId}
                onValueChange={(val) => setFilterTowerId(val === 'all' ? '' : val)}
                disabled={!filterBuildingId}
              >
                <SelectTrigger className="w-full sm:w-56">
                  <SelectValue placeholder={filterBuildingId ? "All Towers" : "Select building first"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Towers</SelectItem>
                  {towers.map((tower: any) => (
                    <SelectItem key={tower.id} value={tower.id}>
                      {tower.name?.[currentLang] || tower.name?.en || 'Unnamed Tower'}
                      {tower.totalUnits ? ` (${tower.totalUnits} units)` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Add Property
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                  <DialogHeader>
                    <DialogTitle>{isEditMode ? 'Edit Property' : 'Add New Property'}</DialogTitle>
                    <p className="text-sm text-muted-foreground">Fill in the property details below</p>
                  </DialogHeader>

                  <div className="grid grid-cols-2 gap-4 py-4">
                    {/* Name */}
                    <div className="space-y-2">
                      <Label htmlFor="nameEn">Name (EN) *</Label>
                      <Input
                        id="nameEn"
                        value={formData.nameEn}
                        onChange={(e) => setFormData({ ...formData, nameEn: e.target.value })}
                        placeholder="Enter name in English"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="nameAr">Name (AR)</Label>
                      <Input
                        id="nameAr"
                        value={formData.nameAr}
                        onChange={(e) => setFormData({ ...formData, nameAr: e.target.value })}
                        placeholder="اسم العقار بالعربية"
                        dir="rtl"
                      />
                    </div>

                    {/* Location */}
                    <div className="space-y-2">
                      <Label htmlFor="locationEn">Location (EN) *</Label>
                      <Input
                        id="locationEn"
                        value={formData.locationEn}
                        onChange={(e) => setFormData({ ...formData, locationEn: e.target.value })}
                        placeholder="Enter location in English"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="locationAr">Location (AR)</Label>
                      <Input
                        id="locationAr"
                        value={formData.locationAr}
                        onChange={(e) => setFormData({ ...formData, locationAr: e.target.value })}
                        placeholder="الموقع بالعربية"
                        dir="rtl"
                      />
                    </div>

                    {/* Specs */}
                    <div className="space-y-2">
                      <Label>Area (sqft) *</Label>
                      <Input type="number" value={formData.area} onChange={(e) => setFormData({ ...formData, area: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Internal Area (sqft)</Label>
                      <Input type="number" value={formData.internalArea} onChange={(e) => setFormData({ ...formData, internalArea: e.target.value })} placeholder="Internal only" />
                    </div>

                    <div className="space-y-2">
                      <Label>Balcony Area (sqft)</Label>
                      <Input type="number" value={formData.balconyArea} onChange={(e) => setFormData({ ...formData, balconyArea: e.target.value })} placeholder="e.g. 120" />
                    </div>

                    <div className="space-y-2">
                      <Label>Parking Lot</Label>
                      <Input value={formData.parkingLot} onChange={(e) => setFormData({ ...formData, parkingLot: e.target.value })} placeholder="e.g. P-101, Basement A12" />
                    </div>
                    <div className="space-y-2">
                      <Label>Unit *</Label>
                      <Input type="number" value={formData.unit} onChange={(e) => setFormData({ ...formData, unit: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Bedrooms *</Label>
                      <Input type="number" value={formData.bedrooms} onChange={(e) => setFormData({ ...formData, bedrooms: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Floor *</Label>
                      <Input type="number" value={formData.floor} onChange={(e) => setFormData({ ...formData, floor: e.target.value })} />
                    </div>
                    <div className="space-y-2">
                      <Label>Adults</Label>
                      <Input type="number" value={formData.noOfAdults} onChange={(e) => setFormData({ ...formData, noOfAdults: e.target.value })} />
                    </div>

                    {/* Owner */}
                    <div className="space-y-2">
                      <Label>Owner *</Label>
                      <Select value={formData.ownerId} onValueChange={(v) => setFormData({ ...formData, ownerId: v })}>
                        <SelectTrigger>
                          <SelectValue placeholder={landlordLoading ? "Loading owners..." : "Select owner"} />
                        </SelectTrigger>
                        <SelectContent>
                          {landlords.length === 0 && !landlordLoading ? (
                            <SelectItem value="none" disabled>No owners found</SelectItem>
                          ) : (
                            landlords.map((landlord: any) => (
                              <SelectItem key={landlord.id} value={landlord.id}>
                                {getLandlordName(landlord)}
                              </SelectItem>
                            ))
                          )}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Building & Tower */}
                    <div className="space-y-2">
                      <Label>Building *</Label>
                      <Select value={formData.buildingId} onValueChange={(v) => setFormData({ ...formData, buildingId: v, buildingTowerId: '' })}>
                        <SelectTrigger><SelectValue placeholder="Select building" /></SelectTrigger>
                        <SelectContent>
                          {buildings.map((b) => (
                            <SelectItem key={b.id} value={b.id}>{getBuildingName(b)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Tower (Optional)</Label>
                      <Select value={formData.buildingTowerId} onValueChange={(v) => setFormData({ ...formData, buildingTowerId: v })} disabled={!formData.buildingId}>
                        <SelectTrigger><SelectValue placeholder="Select building first" /></SelectTrigger>
                        <SelectContent>
                          {towers.map((t) => (
                            <SelectItem key={t.id} value={t.id}>{getTowerName(t)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Select value={formData.propertyStatus} onValueChange={(v) => setFormData({ ...formData, propertyStatus: v })}>
                        <SelectTrigger><SelectValue placeholder="Select building first" /></SelectTrigger>
                        <SelectContent>
                            <SelectItem key={'AVAILABLE'} value={'AVAILABLE'}>AVAILABLE</SelectItem>
                            <SelectItem key={'OCCUPIED'} value={'OCCUPIED'}>OCCUPIED</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Handed Over */}
                    {/* <div className="col-span-2">
                      <RadioGroup value={formData.isHandedOver ? 'yes' : 'no'} onValueChange={(v) => setFormData({ ...formData, isHandedOver: v === 'yes' })}>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="yes" id="handedYes" />
                          <Label htmlFor="handedYes" className="font-normal cursor-pointer">Property handed over</Label>
                        </div>
                      </RadioGroup>
                    </div> */}

                    <div className="col-span-2 space-y-2">
                      <Label>Media *</Label>
                      <div className="border-2 border-dashed rounded-lg p-6 text-center">
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleFileChange}
                          className="hidden"
                          id="mediaUpload"
                          disabled={mediaLoading}
                        />
                        <label htmlFor="mediaUpload" className="cursor-pointer">
                          <div className="mx-auto w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mb-3">
                            <ImageIcon className="h-6 w-6 text-gray-500" />
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {mediaLoading
                              ? 'Uploading...'
                              : formData.mediaFile
                              ? formData.mediaFile.name
                              : 'Choose file'} | <span className="text-primary">Browse</span>
                          </p>
                        </label>
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
                    <Button
                      onClick={handleSubmit}
                      className="bg-emerald-600 hover:bg-emerald-700"
                      disabled={adding || editing || mediaLoading}
                    >
                      {adding || editing ? 'Saving...' : isEditMode ? 'Update Property' : 'Add Property'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>

        {/* Table & Pagination */}
        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead>Property</TableHead>
                  <TableHead>Building</TableHead>
                  <TableHead>Building Tower</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Internal Area</TableHead>
                  <TableHead>Balcony Area</TableHead>
                  <TableHead>Parking Lot</TableHead>
                  <TableHead>Bedrooms</TableHead>
                  <TableHead>Occupancy</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {propertiesLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-32 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : properties.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No properties found</TableCell>
                  </TableRow>
                ) : (
                  properties.map((property: any) => (
                    <TableRow key={property.id}>
                      <TableCell className="font-medium">{getPropertyName(property)}</TableCell>
                      <TableCell>{getBuildingName(property.building)}</TableCell>
                      <TableCell>{property.buildingTower?.name?.[currentLang]}</TableCell>
                      <TableCell className="max-w-12 ">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="block truncate cursor-help  line-clamp-2">
                                {currentLang === 'ar' && property.location?.ar ? property.location.ar : property.location?.en || '—'}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>{currentLang === 'ar' && property.location?.ar ? property.location.ar : property.location?.en || '—'}</TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </TableCell>
                      <TableCell>{getOwnerName(property.owner)}</TableCell>
                      <TableCell>{property.internalArea ||"-"}</TableCell>
                      <TableCell>{property.balconyArea ||"-"}</TableCell>
                      <TableCell>{property.parkingLot ||"-"}</TableCell>
                      <TableCell>{property.bedrooms || '—'}</TableCell>
                      <TableCell>
                        <Badge variant={property.propertyStatus === "AVAILABLE" ? 'default' : 'secondary'}>
                          {property.propertyStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        {(() => {
                            const mediaUrl = 
                              property.propertyMedias?.[0]?.media?.url ||
                              (Array.isArray(property.propertyMedias) && property.propertyMedias[0]?.media?.url) ||
                              property.media?.url;

                            if (!mediaUrl) return null;

                            return (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="bg-blue-600 hover:bg-blue-700 rounded-xl"
                                onClick={() => setPreviewImage(mediaUrl)} aria-label="View details" title="View details">
                                <Eye className="h-4 w-4 text-white" />
                              </Button>
                            );
                          })()}
                        <Button size="icon" variant="ghost" className="bg-emerald-600 hover:bg-emerald-700 rounded-xl" onClick={() => handleOpenEdit(property)} aria-label="Edit" title="Edit">
                          <Edit className="h-4 w-4 text-white" />
                        </Button>
                        <Button size="icon" variant="ghost" className="bg-red-600/70 hover:bg-red-700 rounded-xl" onClick={() => setDeleteId(property.id)} aria-label="Delete" title="Delete">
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

        <div className="px-4 pb-4">
          <Pagination>
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious href="#" onClick={(e) => { e.preventDefault(); if (page > 1) setPage(page - 1); }} className={page === 1 ? 'pointer-events-none opacity-50' : ''} />
              </PaginationItem>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <PaginationItem key={p}>
                  <PaginationLink href="#" isActive={p === page} onClick={(e) => { e.preventDefault(); setPage(p); }}>
                    {p}
                  </PaginationLink>
                </PaginationItem>
              ))}
              <PaginationItem>
                <PaginationNext href="#" onClick={(e) => { e.preventDefault(); if (page < totalPages) setPage(page + 1); }} className={page === totalPages ? 'pointer-events-none opacity-50' : ''} />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        </div>
      </Card>

      {/* Image Preview Dialog */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-4xl p-0 overflow-hidden bg-black/90">
          <div className="relative">
            <Button size="icon" variant="ghost" className="absolute right-4 top-4 z-10 bg-black/50 hover:bg-black/70" onClick={() => setPreviewImage(null)} aria-label="Close" title="Close">
              <X className="h-5 w-5 text-white" />
            </Button>
            {previewImage && <img src={previewImage} alt="Property" className="w-full h-auto max-h-[85vh] object-contain" />}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl">Permanently Delete Property?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the property,
              all bookings, payments, and associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {propertyToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  To confirm deletion, type the property name exactly as shown:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2 break-all">
                  {targetConfirmationText}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-property-input">
                  Enter the name above to continue:
                </Label>
                <Input
                  id="confirm-property-input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type the property name..."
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
              disabled={!isDeleteConfirmed || removing}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {removing ? 'Deleting...' : 'Delete Property'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
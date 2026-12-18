'use client';

import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { debounce } from 'lodash';
import api from '@/lib/axiosInstance';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { AlertDialog,AlertDialogAction,AlertDialogDescription,AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,AlertDialogCancel } from '@/components/ui/alert-dialog';
import { DialogFooter } from '@/components/ui/dialog';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Search,
  DollarSign,
  Users,
  Building2,
  CheckCircle2,
  ImageIcon,
  Eye,
  X,
  Calendar as CalendarIcon,
  Clock,
  Plus,
  Edit,
  Trash2,
} from 'lucide-react';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { toast } from 'sonner';
import {
  listAmenities,
  addAmenity,
  editAmenity,
  removeAmenity,
} from '@/redux/actions/domain/amenities';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { uploadMediaDomain } from '@/redux/actions/domain/media';
import { getAmenityFixedSlots,getBookedAmenitySlots } from '@/redux/actions/domain/amenityBooking';
import { AppDispatch, RootState } from '@/redux/store';
import type { MediaFile } from '@/redux/actions/domain/media';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

const ITEMS_PER_PAGE = 10;

export default function AmenitiesManagement() {
  const dispatch = useDispatch<AppDispatch>();

  const { amenities, count, loading } = useSelector(
    (state: RootState) => state.amenity || {}
  );

  const { buildings } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const mediaState = useSelector((state: RootState) => state.media || { files: [], loading: false, error: null });
  const { files: uploadedMediaList, loading: mediaLoading, error: mediaError } = mediaState;

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const fixedSlotsState = useSelector((state: RootState) => state.amenitySlot?.fixedSlots);
  const bookedSlotsState = useSelector((state: RootState) => state.amenitySlot?.bookedSlots);
  const slotsLoading = useSelector((state: RootState) => state.amenitySlot?.loading);

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [confirmText, setConfirmText] = useState('');

  const [formData, setFormData] = useState({
    nameEn: '',
    nameAr: '',
    descriptionEn: '',
    descriptionAr: '',
    buildingId: '',
    capacity: '',
    price: '',
    mediaFile: null as File | null,
    uploadedMedia: null as MediaFile | null,
  });

  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  // KPI tiles describe the whole filtered list, not just the visible page.
  const [allAmenities, setAllAmenities] = useState<any[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const res = await api.post('/amenity/list', {
          limit: 1000,
          offset: 0,
          searchKey: searchTerm.trim() || undefined,
          buildingId: filterBuildingId || undefined,
        });
        if (!cancelled) setAllAmenities(res.data?.data?.rows ?? []);
      } catch {
        if (!cancelled) setAllAmenities(null);
      }
    }, 300);
    return () => { cancelled = true; clearTimeout(t); };
  }, [searchTerm, filterBuildingId, count]);
  const statSource: any[] = allAmenities ?? amenities;
  const activeCount = statSource.filter((a: any) => a.status === 'ACTIVE').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  const [slotsDrawerOpen, setSlotsDrawerOpen] = useState(false);
  const [selectedAmenityForSlots, setSelectedAmenityForSlots] = useState<any>(null);
  const [selectedDateFor, setSelectedDateFor] = useState<string | null>(null);
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date());

  const fetchAmenities = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listAmenities({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
          buildingId: filterBuildingId || undefined,
        })
      );
    },
    [dispatch, filterBuildingId]
  );

  const getDisplayName = (amenity: any): string => {
    return currentLang === 'ar' && amenity.name?.ar
      ? amenity.name.ar
      : amenity.name?.en || '—';
  };

  const amenityToDelete = deleteId
    ? amenities.find((a: any) => a.id === deleteId)
    : null;

  const targetConfirmationText = amenityToDelete
    ? getDisplayName(amenityToDelete)
    : '';

  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

  useEffect(() => {
    dispatch(listDomainBuildings({ limit: 20, offset: 0 }));
  }, [dispatch]);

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
    }
  }, [mediaError]);

  useEffect(() => {
    if (!open) {
      setFormData(prev => ({
        ...prev,
        mediaFile: null,
        uploadedMedia: null,
      }));
    }
  }, [open]);

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchAmenities(1, term);
    }, 500),
    [fetchAmenities]
  );

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchAmenities(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchAmenities]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file (PNG, JPG, WEBP)');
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

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({
      nameEn: '',
      nameAr: '',
      descriptionEn: '',
      descriptionAr: '',
      buildingId: '',
      capacity: '',
      price: '',
      mediaFile: null,
      uploadedMedia: null,
    });
    setErrors({});
    setOpen(true);
  };

  const handleOpenEdit = (amenity: any) => {
    setIsEditMode(true);
    setEditingId(amenity.id);
    setFormData({
      nameEn: amenity.name?.en || '',
      nameAr: amenity.name?.ar || '',
      buildingId: amenity.buildingId || '',
      descriptionEn: amenity.description?.en || '',
      descriptionAr: amenity.description?.ar || '',
      capacity: amenity.capacity?.toString() || '',
      price: amenity.price?.toString() || '',
      mediaFile: null,
      uploadedMedia: amenity.media || null,
    });
    setErrors({});
    setOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.nameEn.trim()) newErrors.nameEn = 'Name (English) is required';
    else if (formData.nameEn.trim().length > 100) newErrors.nameEn = 'Name must be 100 characters or fewer';
    if (!formData.buildingId) newErrors.buildingId = 'Building is required';
    if (!formData.capacity || !Number.isInteger(Number(formData.capacity)) || Number(formData.capacity) <= 0)
      newErrors.capacity = 'Capacity must be a whole number greater than 0';
    if (
      formData.price === '' ||
      isNaN(Number(formData.price)) ||
      Number(formData.price) < 0 ||
      !/^\d+(\.\d{1,2})?$/.test(formData.price.trim())
    )
      newErrors.price = 'Price must be 0 or more, with up to 2 decimals';
    if (!formData.uploadedMedia) newErrors.media = 'Amenity image is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    if (!formData.uploadedMedia) {
      toast.error('Please upload an image for the amenity');
      return;
    }

    const payload: any = {
      name: {
        en: formData.nameEn.trim(),
        ...(formData.nameAr.trim() && { ar: formData.nameAr.trim() }),
      },
      ...(formData.descriptionEn.trim() || formData.descriptionAr.trim()
        ? {
            description: {
              ...(formData.descriptionEn.trim() && { en: formData.descriptionEn.trim() }),
              ...(formData.descriptionAr.trim() && { ar: formData.descriptionAr.trim() }),
            },
          }
        : {}),
      buildingId: formData.buildingId,
      capacity: Number(formData.capacity),
      price: Number(formData.price),
      mediaId: formData.uploadedMedia.id,
    };

    let result;
    if (isEditMode && editingId) {
      // The API does not accept buildingId on edit.
      const { buildingId: _ignored, ...editPayload } = payload;
      result = await dispatch(editAmenity({ amenityId: editingId, ...editPayload }));
    } else {
      result = await dispatch(addAmenity(payload));
    }

    const isSuccess = addAmenity.fulfilled.match(result) || editAmenity.fulfilled.match(result);

    if (isSuccess) {
      toast.success(isEditMode ? 'Amenity updated successfully!' : 'Amenity added successfully!');
      setOpen(false);
      fetchAmenities(page, searchTerm);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const result = await dispatch(removeAmenity({ amenityId: deleteId }));

    if (removeAmenity.fulfilled.match(result)) {
      toast.success('Amenity deleted successfully');
      if (amenities.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        fetchAmenities(page, searchTerm);
      }
    }
    setDeleteId(null);
    setConfirmText('');
  };

  const getBuildingName = (amenity: any): string => {
    const name = amenity.building?.name || amenity.buildingTower?.name;
    return currentLang === 'ar' && name?.ar ? name.ar : name?.en || '—';
  };

  const openSlotsDrawer = (amenity: any) => {
    setSelectedAmenityForSlots(amenity);
    setSelectedDateFor(null);
    setCalendarMonth(new Date());
    setSlotsDrawerOpen(true);
  };

  const handleDateSelect = (date: Date | undefined) => {
    if (!date || !selectedAmenityForSlots) return;

    const formattedDate = format(date, 'yyyy-MM-dd');
    setSelectedDateFor(formattedDate);

    dispatch(
      getAmenityFixedSlots({
        amenityId: selectedAmenityForSlots.id,
        limit: 50,
        offset: 0,
      })
    );

    dispatch(
      getBookedAmenitySlots({
        amenityId: selectedAmenityForSlots.id,
        date: formattedDate,
      })
    );
  };

  const SlotsContent = () => {
    if (!selectedDateFor || !selectedAmenityForSlots) {
      return (
        <div className="flex items-center justify-center h-96 text-muted-foreground">
          <p>Select a date to view fixed slots and bookings</p>
        </div>
      );
    }

    const fixedLoading = slotsLoading?.fixed ?? false;
    const bookedLoading = slotsLoading?.booked ?? false;
    const isLoading = fixedLoading || bookedLoading;

    const fixed = fixedSlotsState?.rows || [];
    const booked = bookedSlotsState?.rows || [];

    const formattedDate = format(new Date(selectedDateFor), 'PPP');

    return (
      <div className="flex flex-col h-full">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-lg font-semibold">{formattedDate}</p>
            <p className="text-sm text-muted-foreground">
              {fixed.length} fixed slot{fixed.length !== 1 ? 's' : ''} •{' '}
              {booked.length} booking{booked.length !== 1 ? 's' : ''}
            </p>
          </div>
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : (
          <div className="flex-1 overflow-hidden border rounded-lg bg-gray-50">
            <Tabs defaultValue="slots" className="h-full flex flex-col">
              <TabsList className="grid w-full grid-cols-2 rounded-t-lg">
                <TabsTrigger value="slots">
                  Fixed Slots ({fixed.length})
                </TabsTrigger>
                <TabsTrigger value="bookings">
                  Bookings ({booked.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="slots" className="flex-1 overflow-hidden mt-0">
                <div className="h-full overflow-y-auto p-4">
                  {fixed.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                      <Clock className="h-12 w-12 mb-4 opacity-50" />
                      <p>No fixed time slots defined</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Time Slot</TableHead>
                          <TableHead>Day</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {fixed.map((slot: any) => (
                          <TableRow key={slot.id}>
                            <TableCell className="font-medium">
                              {slot.startTime} – {slot.endTime}
                            </TableCell>
                            <TableCell>
                              {slot.dayOfWeek !== undefined ? ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][slot.dayOfWeek] : '—'}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="bookings" className="flex-1 overflow-hidden mt-0">
                <div className="h-full overflow-y-auto p-4">
                  {booked.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                      <Users className="h-12 w-12 mb-4 opacity-50" />
                      <p>No bookings for this date</p>
                    </div>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Time Slot</TableHead>
                          <TableHead>Booked By</TableHead>
                          <TableHead>Contact</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {booked.map((booking: any) => (
                          <TableRow key={booking.id}>
                            <TableCell className="font-medium">
                              {booking.startTime} – {booking.endTime}
                            </TableCell>
                            <TableCell>
                              {currentLang === 'ar'
                                ? `${booking.user?.firstName?.ar || ''} ${booking.user?.lastName?.ar || ''}`.trim() || booking.user?.email
                                : `${booking.user?.firstName?.en || ''} ${booking.user?.lastName?.en || ''}`.trim() || booking.user?.email}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {booking.user?.phoneNumber || booking.user?.email}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{booking.status}</Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats cards – unchanged */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Amenities</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-purple-100">
              <Building2 className="h-6 w-6 text-purple-700" />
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
              <CheckCircle2 className="h-6 w-6 text-teal-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Avg Capacity</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-16" /> :
                  statSource.filter((a: any) => a.capacity != null).length > 0
                    ? (
                        statSource.reduce((acc: number, a: any) => acc + (a.capacity ?? 0), 0) /
                        statSource.filter((a: any) => a.capacity != null).length
                      ).toFixed(1)
                    : '—'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-100">
              <Users className="h-6 w-6 text-blue-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Avg Price</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> :
                  statSource.length > 0
                    ? `AED ${Math.round(
                        statSource.reduce((acc: number, a: any) => acc + (a.price ?? 0), 0) / statSource.length
                      )}`
                    : 'AED 0'}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-100">
              <DollarSign className="h-6 w-6 text-amber-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main table – mostly unchanged */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Amenities</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search amenities..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
                />
              </div>

              <Select value={filterBuildingId || 'all'} onValueChange={(val) => setFilterBuildingId(val === 'all' ? '' : val)}>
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

              <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                <Plus className="h-4 w-4" /> Add Amenity
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead>Amenity</TableHead>
                  <TableHead>Building/Tower</TableHead>
                  <TableHead>Capacity</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Slots</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-32" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-32 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : amenities.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No amenities found
                    </TableCell>
                  </TableRow>
                ) : (
                  amenities.map((amenity: any) => (
                    <TableRow key={amenity.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-3">
                          {amenity.media?.url && (
                            <img src={amenity.media.url} alt={getDisplayName(amenity)} className="h-10 w-10 object-cover rounded" />
                          )}
                          {getDisplayName(amenity)}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {getBuildingName(amenity)}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{amenity.capacity != null ? `${amenity.capacity} people` : '—'}</Badge>
                      </TableCell>
                      <TableCell>AED {amenity.price}</TableCell>
                      <TableCell>
                        <Badge variant={amenity.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {amenity.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openSlotsDrawer(amenity)}
                        >
                          <CalendarIcon className="h-4 w-4 mr-2" />
                          View Slots
                        </Button>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        {amenity.media?.url && (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setPreviewImage(amenity.media.url)} aria-label="View details" title="View details">
                            <Eye className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleOpenEdit(amenity)} aria-label="Edit" title="Edit">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-red-600"
                          onClick={() => setDeleteId(amenity.id)} aria-label="Delete" title="Delete">
                          <Trash2 className="h-4 w-4" />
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

      {/* Slots Drawer – now read-only */}
      <Drawer open={slotsDrawerOpen} onOpenChange={setSlotsDrawerOpen}>
        <DrawerContent className="max-h-[95vh] flex flex-col">
          <DrawerHeader className="border-b bg-muted/40">
            <div className="flex items-center gap-4">
              <div>
                <DrawerTitle className="text-2xl font-semibold">
                  View Slots — {selectedAmenityForSlots && getDisplayName(selectedAmenityForSlots)}
                </DrawerTitle>
                <DrawerDescription className="text-sm mt-1">
                  Fixed availability and current bookings
                </DrawerDescription>
              </div>
            </div>
          </DrawerHeader>

          <div className="flex-1 overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-3 h-full">
              <div className="lg:border-r bg-background px-6 py-6 overflow-y-auto">
                <div className="sticky top-0 bg-background z-10 pb-4">
                  <h3 className="text-lg font-medium mb-4 flex items-center gap-2">
                    <CalendarIcon className="h-5 w-5" />
                    Select Date
                  </h3>
                </div>
                <Calendar
                  mode="single"
                  month={calendarMonth}
                  onMonthChange={setCalendarMonth}
                  selected={selectedDateFor ? new Date(selectedDateFor) : undefined}
                  onSelect={handleDateSelect}
                  disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
                  className="rounded-lg border shadow-sm"
                />
              </div>

              <div className="lg:col-span-2 overflow-y-auto px-6 py-6">
                <SlotsContent />
              </div>
            </div>
          </div>
        </DrawerContent>
      </Drawer>

      {/* Amenity Add/Edit Dialog – unchanged */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl">
              {isEditMode ? 'Edit Amenity' : 'Add New Amenity'}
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
                  placeholder="Swimming Pool"
                  className={errors.nameEn ? 'border-red-500' : ''}
                />
                {errors.nameEn && <p className="text-xs text-red-500 mt-1">{errors.nameEn}</p>}
              </div>
              <div>
                <Label>Name (Arabic)</Label>
                <Input
                  value={formData.nameAr}
                  onChange={(e) => setFormData((p) => ({ ...p, nameAr: e.target.value }))}
                  placeholder="حمام سباحة"
                  dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Description (English)</Label>
                <Textarea
                  value={formData.descriptionEn}
                  onChange={(e) => setFormData((p) => ({ ...p, descriptionEn: e.target.value }))}
                  placeholder="Rooftop infinity pool with city view..."
                  rows={3}
                />
              </div>
              <div>
                <Label>Description (Arabic)</Label>
                <Textarea
                  value={formData.descriptionAr}
                  onChange={(e) => setFormData((p) => ({ ...p, descriptionAr: e.target.value }))}
                  placeholder="مسبح إنفينيتي على السطح بإطلالة على المدينة..."
                  dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                  rows={3}
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label>Capacity *</Label>
                <Input
                  type="number"
                  min={1}
                  step={1}
                  value={formData.capacity}
                  onChange={(e) => setFormData((p) => ({ ...p, capacity: e.target.value }))}
                  placeholder="50"
                  className={errors.capacity ? 'border-red-500' : ''}
                />
                {errors.capacity && <p className="text-xs text-red-500 mt-1">{errors.capacity}</p>}
              </div>
              <div>
                <Label>Price (AED) *</Label>
                <Input
                  type="number"
                  min={0}
                  step="0.01"
                  value={formData.price}
                  onChange={(e) => setFormData((p) => ({ ...p, price: e.target.value }))}
                  placeholder="150"
                  className={errors.price ? 'border-red-500' : ''}
                />
                {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
              </div>
              <div>
                <Label>Building *</Label>
                <Select value={formData.buildingId} onValueChange={(v) => setFormData({ ...formData, buildingId: v })} disabled={isEditMode}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select building" />
                  </SelectTrigger>
                  <SelectContent>
                    {buildings.map((b: any) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name?.[currentLang] || b.name?.en}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.buildingId && <p className="text-xs text-red-500 mt-1">{errors.buildingId}</p>}
              </div>
            </div>

            <div className="space-y-3">
              <Label>Amenity Image *</Label>
              <div className="border-2 border-dashed rounded-lg p-6 text-center">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="amenity-media-upload"
                  disabled={mediaLoading}
                />
                <label htmlFor="amenity-media-upload" className="cursor-pointer block">
                  <div className="mx-auto w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mb-4">
                    <ImageIcon className="h-6 w-6 text-gray-500" />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {mediaLoading
                      ? 'Uploading image...'
                      : formData.mediaFile
                      ? formData.mediaFile.name
                      : formData.uploadedMedia
                      ? 'Image ready'
                      : 'Click to upload image'}
                  </p>
                  <span className="text-primary font-medium"> Browse</span>
                </label>

                {formData.uploadedMedia?.url && (
                  <div className="mt-4">
                    <img
                      src={formData.uploadedMedia.url}
                      alt="Preview"
                      className="mx-auto h-48 w-48 object-cover rounded-lg border"
                    />
                  </div>
                )}
              </div>
              {errors.media && <p className="text-xs text-red-500 mt-1">{errors.media}</p>}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={loading || mediaLoading}>
              {loading || mediaLoading ? 'Saving...' : isEditMode ? 'Update Amenity' : 'Create Amenity'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image Preview Dialog – unchanged */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-4xl p-0 bg-transparent border-0 shadow-none">
          <div className="relative">
            <Button
              size="icon"
              variant="ghost"
              className="absolute right-4 top-4 z-10 bg-black/50 hover:bg-black/70 text-white"
              onClick={() => setPreviewImage(null)} aria-label="Close" title="Close">
              <X className="h-5 w-5" />
            </Button>
            {previewImage && (
              <img
                src={previewImage}
                alt="Amenity preview"
                className="w-full max-h-[90vh] object-contain rounded-lg"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation – unchanged */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Permanently Delete Amenity?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the amenity.
            </AlertDialogDescription>
          </AlertDialogHeader>
          {amenityToDelete && (
            <div className="py-4 space-y-4">
              <div className="p-4 bg-orange-50 border border-orange-200 rounded-md">
                <p className="text-sm font-medium text-orange-900">
                  Type the amenity name to confirm:
                </p>
                <p className="mt-2 font-mono text-orange-800 font-bold break-all">
                  {targetConfirmationText}
                </p>
              </div>
              <Input
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="Type amenity name..."
                autoFocus
              />
            </div>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => {
              setDeleteId(null);
              setConfirmText('');
            }}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              disabled={!isDeleteConfirmed || loading}
              className="bg-destructive"
            >
              Delete Amenity
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
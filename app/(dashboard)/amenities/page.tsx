'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { debounce } from 'lodash';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Search,
  Plus,
  Edit,
  Trash2,
  DollarSign,
  Users,
  Building2,
  CheckCircle2,
  ImageIcon,
  Eye,
  X,
  Calendar as CalendarIcon,
  Clock,
} from 'lucide-react';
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
import {
  Drawer,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';
import {
  listAmenities,
  addAmenity,
  editAmenity,
  removeAmenity,
} from '@/redux/actions/domain/amenities';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { uploadMediaDomain } from '@/redux/actions/domain/media';
import {
  addAmenitySlot,
  removeAmenitySlot,
  listAmenitySlots,
  editAmenitySlot,
getBookedAmenitySlots} from '@/redux/actions/domain/amenityBooking';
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
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { amenities, count, loading } = useSelector(
    (state: RootState) => state.amenity || {}
  );

  const { buildings } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const mediaState = useSelector((state: RootState) => state.media || { files: [], loading: false, error: null });
  const { files: uploadedMediaList, loading: mediaLoading, error: mediaError } = mediaState;

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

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
  const activeCount = amenities.filter((a: any) => a.status === 'ACTIVE').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  const [slotsDrawerOpen, setSlotsDrawerOpen] = useState(false);
  const [selectedAmenityForSlots, setSelectedAmenityForSlots] = useState<any>(null);
  const [selectedDateFor, setSelectedDateFor] = useState<string | null>(null);
  const [allDefinedSlots, setAllDefinedSlots] = useState<Record<string, any[]>>({});
  const [allBookedSlots, setAllBookedSlots] = useState<Record<string, any[]>>({});
  const [slotsLoading, setSlotsLoading] = useState<Record<string, boolean>>({});

  const [slotDialogOpen, setSlotDialogOpen] = useState(false);
  const [slotMode, setSlotMode] = useState<'add' | 'edit'>('add');
  const [editingSlot, setEditingSlot] = useState<any>(null);
  const [slotStartTime, setSlotStartTime] = useState('');
  const [slotEndTime, setSlotEndTime] = useState('');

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
    if (!formData.buildingId) newErrors.buildingId = 'Building is required';
    if (!formData.capacity || Number(formData.capacity) <= 0)
      newErrors.capacity = 'Valid capacity is required';
    if (!formData.price || Number(formData.price) < 0)
      newErrors.price = 'Valid price is required';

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
      result = await dispatch(editAmenity({ amenityId: editingId, ...payload }));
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
    setSlotsDrawerOpen(true);
  };

  const handleDateSelect = async (date: Date | undefined) => {
    if (!date || !selectedAmenityForSlots) return;

    const formattedDate = format(date, 'yyyy-MM-dd');
    const key = `${selectedAmenityForSlots.id}-${formattedDate}`;

    setSelectedDateFor(key);
    setSlotsLoading(prev => ({ ...prev, [key]: true }));

    try {
      const definedRes = await dispatch(listAmenitySlots({
        amenityId: selectedAmenityForSlots.id,
        date: formattedDate
      }));

      if (listAmenitySlots.fulfilled.match(definedRes)) {
        setAllDefinedSlots(prev => ({ ...prev, [key]: definedRes.payload.rows || [] }));
      }

      const bookedRes = await dispatch(getBookedAmenitySlots({
        amenityId: selectedAmenityForSlots.id,
        date: formattedDate
      }));

      if (getBookedAmenitySlots.fulfilled.match(bookedRes)) {
        setAllBookedSlots(prev => ({ ...prev, [key]: bookedRes.payload.rows || [] }));
      }
    } catch (err) {
      toast.error('Failed to load slots or bookings');
    } finally {
      setSlotsLoading(prev => ({ ...prev, [key]: false }));
    }
  };

  const openAddSlot = () => {
    setSlotMode('add');
    setEditingSlot(null);
    setSlotStartTime('');
    setSlotEndTime('');
    setSlotDialogOpen(true);
  };

  const openEditSlot = (slot: any) => {
    setSlotMode('edit');
    setEditingSlot(slot);
    setSlotStartTime(slot.startTime);
    setSlotEndTime(slot.endTime);
    setSlotDialogOpen(true);
  };

    const handleSaveSlot = async () => {
  if (!selectedDateFor || !slotStartTime || !slotEndTime || !selectedAmenityForSlots) {
    toast.error('Please fill all fields');
    return;
  }

  const dateParts = selectedDateFor.split('-');
  const date = dateParts.slice(-3).join('-'); 

  const payload = {
    amenityId: selectedAmenityForSlots.id,
    date,
    startTime: slotStartTime,
    endTime: slotEndTime,
  };

  try {
    let result;

    if (slotMode === 'add') {
      result = await dispatch(addAmenitySlot(payload));
    } else if (slotMode === 'edit') {
      if (!editingSlot?.id) {
        toast.error('Missing slot ID for editing');
        return;
      }

      const editPayload = {
        amenitySlotId: editingSlot.id,
        ...payload,
      };

      result = await dispatch(editAmenitySlot(editPayload));
    } else {
      toast.error('Invalid slot mode');
      return;
    }

    if (result.type.endsWith('/fulfilled')) {
      toast.success(`Slot ${slotMode === 'add' ? 'added' : 'updated'} successfully`);
      setSlotDialogOpen(false);

      if (selectedDateFor) {
        const dateStr = selectedDateFor.split('-').slice(-3).join('-');
        await handleDateSelect(new Date(dateStr));
      }
    } else {
      toast.error(result.payload as string || 'Failed to save slot');
    }
  } catch (error) {
    toast.error('Failed to save slot');
    console.error(error);
  }
};

  const handleRemoveSlot = async (slotId: string) => {
    const result = await dispatch(removeAmenitySlot({ amenitySlotId: slotId }));
    if (removeAmenitySlot.fulfilled.match(result)) {
      toast.success('Slot removed successfully');
      if (selectedDateFor) {
        const date = selectedDateFor.split('-').slice(-3).join('-');
        handleDateSelect(new Date(date));
      }
    } else {
      toast.error('Failed to remove slot');
    }
  };

  const SlotsContent = () => {
  if (!selectedDateFor || !selectedAmenityForSlots) {
    return (
      <div className="flex items-center justify-center h-96 text-muted-foreground">
        <p>Select a date to view and manage slots</p>
      </div>
    );
  }

  const key = selectedDateFor;
  const loading = slotsLoading[key] || false;
  const defined = allDefinedSlots[key] || [];
  const booked = allBookedSlots[key] || [];

  const dateStr = key.split('-').slice(-3).join('-');
  const formattedDate = format(new Date(dateStr), 'PPP');

  const slotsWithStatus = defined
    .sort((a: any, b: any) => a.startTime.localeCompare(b.startTime))
    .map((slot: any) => {
      const booking = booked.find((b: any) => b.amenitySlotId === slot.id);
      return { ...slot, booking };
    });

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-lg font-semibold">{formattedDate}</p>
          <p className="text-sm text-muted-foreground">
            {defined.length} slot{defined.length !== 1 ? 's' : ''} defined •{' '}
            {booked.length} booking{booked.length !== 1 ? 's' : ''}
          </p>
        </div>
        <Button onClick={openAddSlot} size="sm">
          <Plus className="h-4 w-4 mr-2" />
          Add Slot
        </Button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : (
        <div className="flex-1 overflow-hidden border rounded-lg bg-gray-50">
          <Tabs defaultValue="slots" className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-2 rounded-t-lg">
              <TabsTrigger value="slots">
                Available Slots ({defined.length})
              </TabsTrigger>
              <TabsTrigger value="bookings">
                Bookings ({booked.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="slots" className="flex-1 overflow-hidden mt-0">
              <div className="h-full overflow-y-auto">
                {slotsWithStatus.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-64 text-muted-foreground">
                    <CalendarIcon className="h-12 w-12 mb-4 opacity-50" />
                    <p>No time slots defined for this date</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Time Slot</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {slotsWithStatus.map((slot) => {
                        const isBooked = !!slot.booking;
                        return (
                          <TableRow
                            key={slot.id}
                            className={isBooked ? 'bg-red-50/50' : ''}
                          >
                            <TableCell className="font-medium">
                              {slot.startTime} – {slot.endTime}
                            </TableCell>
                            <TableCell>
                              <Badge variant={isBooked ? 'destructive' : 'secondary'}>
                                {isBooked ? 'Booked' : 'Available'}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-right">
                              {!isBooked && (
                                <>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => openEditSlot(slot)}
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    size="sm"
                                    variant="ghost"
                                    className="text-red-600"
                                    onClick={() => handleRemoveSlot(slot.id)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                )}
              </div>
            </TabsContent>

            <TabsContent value="bookings" className="flex-1 overflow-hidden mt-0">
              <div className="h-full overflow-y-auto">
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
                      {booked.map((booking: any) => {
                        const slot = defined.find((s: any) => s.id === booking.amenitySlotId);
                        const userName =
                          currentLang === 'ar'
                            ? `${booking.user.firstName?.ar || ''} ${booking.user.lastName?.ar || ''}`.trim() ||
                              booking.user.email
                            : `${booking.user.firstName?.en || ''} ${booking.user.lastName?.en || ''}`.trim() ||
                              booking.user.email;

                        return (
                          <TableRow key={booking.id}>
                            <TableCell className="font-medium">
                              {slot ? `${slot.startTime} – ${slot.endTime}` : '—'}
                            </TableCell>
                            <TableCell>{userName}</TableCell>
                            <TableCell className="text-muted-foreground">
                              {booking.user.phoneNumber || booking.user.email}
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">{booking.status}</Badge>
                            </TableCell>
                          </TableRow>
                        );
                      })}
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
    <div className="space-y-8 p-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Amenities</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-purple-100">
              <Building2 className="h-8 w-8 text-purple-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Active</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : activeCount}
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
              <span className="text-sm text-muted-foreground">Avg Capacity</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-16" /> :
                  amenities.length > 0
                    ? Math.round(
                        amenities.reduce((acc: number, a: any) => acc + a.capacity, 0) / amenities.length
                      )
                    : 0}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-blue-100">
              <Users className="h-8 w-8 text-blue-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Avg Price</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> :
                  amenities.length > 0
                    ? `AED ${Math.round(
                        amenities.reduce((acc: number, a: any) => acc + a.price, 0) / amenities.length
                      )}`
                    : 'AED 0'}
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
            <CardTitle className="text-2xl font-bold">Amenities</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search amenities..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>

              <Select value={filterBuildingId || 'all'} onValueChange={(val) => setFilterBuildingId(val === 'all' ? '' : val)}>
                <SelectTrigger className="w-56">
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
                    <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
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
                        <Badge variant="outline">{amenity.capacity} people</Badge>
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
                          Manage Slots
                        </Button>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        {amenity.media?.url && (
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => setPreviewImage(amenity.media.url)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => handleOpenEdit(amenity)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="text-red-600"
                          onClick={() => setDeleteId(amenity.id)}
                        >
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

      <Drawer open={slotsDrawerOpen} onOpenChange={setSlotsDrawerOpen}>
  <DrawerContent className="max-h-[95vh] flex flex-col">
    <DrawerHeader className="border-b bg-muted/40">
      <div className="flex items-center gap-4">
        {/* {selectedAmenityForSlots?.media?.url && (
          <img
            src={selectedAmenityForSlots.media.url}
            alt={getDisplayName(selectedAmenityForSlots)}
            className="h-16 w-16 rounded-lg object-cover border"
          />
        )} */}
        <div>
          <DrawerTitle className="text-2xl font-semibold">
            Manage Slots — {selectedAmenityForSlots && getDisplayName(selectedAmenityForSlots)}
          </DrawerTitle>
          <DrawerDescription className="text-sm mt-1">
            Configure availability and view bookings for this amenity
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
            selected={
              selectedDateFor
                ? new Date(selectedDateFor.split('-').slice(-3).join('-'))
                : undefined
            }
            onSelect={handleDateSelect}
            disabled={(date) =>
              date < new Date(new Date().setHours(0, 0, 0, 0))
            }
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
                  value={formData.price}
                  onChange={(e) => setFormData((p) => ({ ...p, price: e.target.value }))}
                  placeholder="150"
                  className={errors.price ? 'border-red-500' : ''}
                />
                {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
              </div>
              <div>
                <Label>Building *</Label>
                <Select value={formData.buildingId} onValueChange={(v) => setFormData({ ...formData, buildingId: v })}>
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
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="amenity-media-upload"
                  disabled={mediaLoading}
                />
                <label htmlFor="amenity-media-upload" className="cursor-pointer block">
                  <div className="mx-auto w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center mb-4">
                    <ImageIcon className="h-8 w-8 text-gray-500" />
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

      <Dialog open={slotDialogOpen} onOpenChange={setSlotDialogOpen}>
        <DialogContent className='max-w-[60vh]'>
          <DialogHeader>
            <DialogTitle>{slotMode === 'add' ? 'Add New Slot' : 'Edit Slot'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Start Time</Label>
                <Input
                  type="time"
                  value={slotStartTime}
                  onChange={(e) => setSlotStartTime(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label>End Time</Label>
                <Input
                  type="time"
                  value={slotEndTime}
                  onChange={(e) => setSlotEndTime(e.target.value)}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSlotDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveSlot}>
              {slotMode === 'add' ? 'Add' : 'Update'} Slot
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="max-w-4xl p-0 bg-transparent border-0 shadow-none">
          <div className="relative">
            <Button
              size="icon"
              variant="ghost"
              className="absolute right-4 top-4 z-10 bg-black/50 hover:bg-black/70 text-white"
              onClick={() => setPreviewImage(null)}
            >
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
                <p className="mt-2 font-mono text-orange-800 font-bold">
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
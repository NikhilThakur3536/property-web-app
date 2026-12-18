'use client';

import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { debounce } from 'lodash';
import { cn } from '@/lib/utils';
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
import { UserCheck, Download, Calendar, Search, Plus, Edit, Trash2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogDescription,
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
  listLandlords,
  addLandlord,
  editLandlord,
  removeLandlord,
} from '@/redux/actions/domain/landlord';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { listDomainBuildingTowers } from '@/redux/actions/domainBuildingTower';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { fetchLandlordReport } from '@/redux/actions/domain/reportDownload';
import { AppDispatch, RootState } from '@/redux/store';
import { Popover,PopoverTrigger,PopoverContent } from '@/components/ui/popover';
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
import { format } from 'date-fns';

const ITEMS_PER_PAGE = 10;

export default function LandlordsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { loadingLandlordReport } = useSelector(
    (state: RootState) => state.reportDownload || {}
  );
  
  const { landlords, count, loading, actionLoading, error } = useSelector(
    (state: RootState) => state.landlord || {}
  );

  const landlordstate =useSelector(
    (state: RootState) => state.landlord || {}
  );

  // console.log("landlordstate",landlordstate)

  const { buildings, loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const { towers, loading: towersLoading } = useSelector(
    (state: RootState) => state.domainBuildingTower || { rows: [] }
  );

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en'));
  const [confirmText, setConfirmText] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [reportFilters, setReportFilters] = useState({
    fromDate: '',
    toDate: '',
    buildingTowerId:"",
    buildingId: '',
    homeServiceId: '',
    userId: '',
    serviceProviderId: '',
    bookingStatus: 'ALL',
    homeServiceProductId: '',
    isCsv: false,
  });
  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>('');
  const [selectedTowerId, setSelectedTowerId] = useState<string>('');

  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const [filterTowerId, setFilterTowerId] = useState<string>('');

  const [formData, setFormData] = useState({
    firstNameEn: '',
    firstNameAr: '',
    lastNameEn: '',
    lastNameAr: '',
    password: '',
    email: '',
    phoneNumber: '',
    homeAddressCity: '',
    homeAddressArea: '',
    homeAddressStreet: '',
    deliveryAddressCity: '',
    deliveryAddressArea: '',
    deliveryAddressStreet: '',
    buildingId: '',
    buildingTowerId: '',
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
  });


  
  const getFullName = (landlord: any): string => {
    const first = currentLang === 'ar' && landlord.firstName?.ar ? landlord.firstName.ar : landlord.firstName?.en || '';
    const last = currentLang === 'ar' && landlord.lastName?.ar ? landlord.lastName.ar : landlord.lastName?.en || '';
    return `${first} ${last}`.trim() || '—';
  };

  useEffect(()=>{
    if(reportDialogOpen){
      dispatch(listDomainBuildingTowers({limit:20,offset:0,buildingId:reportFilters.buildingId}))
    }
  },[reportFilters.buildingId])

  const activeCount = landlords.filter((l: any) => l.status === 'ACTIVE').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  const landlordToDelete = deleteId
    ? landlords.find((l: any) => l.id === deleteId)
    : null;

  const targetConfirmationText = landlordToDelete
    ? getFullName(landlordToDelete)
    : '';

  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

  useEffect(() => {
      const to = new Date();
      const from = new Date();
      from.setDate(to.getDate() - 30);
  
      setReportFilters((prev) => ({
        ...prev,
        fromDate: format(from, 'yyyy-MM-dd'),
        toDate: format(to, 'yyyy-MM-dd'),
      }));
    }, []);

    const handleDownloadReport = async () => {
      const params: any = {
        fromDate: reportFilters.fromDate || undefined,
        toDate: reportFilters.toDate || undefined,
        isCsv: reportFilters.isCsv,
        buildingTowerId:reportFilters?.buildingTowerId,
        buildingId: reportFilters.buildingId || undefined,
        homeServiceId: reportFilters.homeServiceId || undefined,
        userId: reportFilters.userId || undefined,
        serviceProviderId: reportFilters.serviceProviderId || undefined,
        bookingStatus: reportFilters.bookingStatus === 'ALL' ? undefined : reportFilters.bookingStatus,
        homeServiceProductId: reportFilters.homeServiceProductId || undefined,
      };
  
      const result = await dispatch(fetchLandlordReport(params));
  
      if (fetchLandlordReport.fulfilled.match(result)) {
        toast.success('Home service booking report downloaded successfully');
        setReportDialogOpen(false);
      } else {
        const errorMessage =
          typeof result.payload === 'string'
            ? result.payload
            : (result.payload as any)?.message || 'Failed to download report';
        toast.error(errorMessage);
      }
    };

  const fetchLandlords = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listLandlords({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
          buildingId: filterBuildingId || undefined,
          buildingTowerId: filterTowerId || undefined,
        })
      );
    },
    [dispatch, filterBuildingId, filterTowerId]
  );

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchLandlords(1, term);
    }, 500),
    [fetchLandlords]
  );

  useEffect(() => {
    const trimmed = searchTerm.trim();
    if (trimmed) {
      debouncedSearch(trimmed);
    }
  }, [searchTerm, debouncedSearch, fetchLandlords]);


  useEffect(() => {
    dispatch(listDomainBuildings({ limit: 200, offset: 0 }));
  }, [dispatch]);

  useEffect(() => {
    if (filterBuildingId) {
      dispatch(listDomainBuildingTowers({
        buildingId: filterBuildingId,
        limit: 100,
        offset: 0,
      }));
    }
  }, [filterBuildingId, dispatch]);

  useEffect(() => {
    setFilterTowerId('');
  }, [filterBuildingId]);

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchLandlords(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchLandlords]);

  // useEffect(() => {
  //   setPage(1);
  //   fetchLandlords(1, searchTerm);
  // }, [filterBuildingId, filterTowerId, fetchLandlords, searchTerm]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  useEffect(() => {
    if (open) {
      dispatch(listDomainBuildings({ limit: 200, offset: 0 }));
    }
  }, [open, dispatch]);

  useEffect(() => {
    if (selectedBuildingId) {
      dispatch(listDomainBuildingTowers({
        buildingId: selectedBuildingId,
        limit: 100,
        offset: 0,
      }));
    }
  }, [selectedBuildingId, dispatch]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setSelectedBuildingId('');
    setFormData({
      firstNameEn: '',
      firstNameAr: '',
      lastNameEn: '',
      lastNameAr: '',
      email: '',
      password: '',
      phoneNumber: '',
      homeAddressCity: '',
      homeAddressArea: '',
      homeAddressStreet: '',
      deliveryAddressCity: '',
      deliveryAddressArea: '',
      deliveryAddressStreet: '',
      buildingId: '',
      buildingTowerId: '',
      status: 'ACTIVE',
    });
    setErrors({});
    setOpen(true);
  };

  const handleOpenEdit = (landlord: any) => {
    setIsEditMode(true);
    setEditingId(landlord.id);
    setSelectedBuildingId(landlord.buildingId || '');

    setFormData({
      firstNameEn: landlord.firstName?.en || '',
      firstNameAr: landlord.firstName?.ar || '',
      lastNameEn: landlord.lastName?.en || '',
      lastNameAr: landlord.lastName?.ar || '',
      email: landlord.email || '',
      password: '',
      phoneNumber: (landlord.phoneNumber || '').replace('+971', ''),
      homeAddressCity: landlord.homeAddress?.city || '',
      homeAddressArea: landlord.homeAddress?.area || '',
      homeAddressStreet: landlord.homeAddress?.street || '',
      deliveryAddressCity: landlord.deliveryAddress?.city || '',
      deliveryAddressArea: landlord.deliveryAddress?.area || '',
      deliveryAddressStreet: landlord.deliveryAddress?.street || '',
      buildingId: landlord.buildingId || '',
      buildingTowerId: landlord.buildingTowerId || '',
      status: landlord.status || 'ACTIVE',
    });
    setErrors({});
    setOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.firstNameEn.trim()) newErrors.firstNameEn = 'First name (EN) is required';
    if (!formData.lastNameEn.trim()) newErrors.lastNameEn = 'Last name (EN) is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (!isEditMode && !formData.password.trim()) newErrors.password = 'Password is required';
    if (!formData.homeAddressCity.trim()) newErrors.homeAddressCity = 'Home city is required';
    if (!formData.deliveryAddressCity.trim()) newErrors.deliveryAddressCity = 'Delivery city is required';
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email))
      newErrors.email = 'Invalid email format';
    if (!formData.phoneNumber.trim()) newErrors.phoneNumber = 'Phone number is required';
    else if (!/^\d{9}$/.test(formData.phoneNumber.trim())) newErrors.phoneNumber = 'Must be 9 digits';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      toast.error('Please fix the errors in the form');
      return;
    }

    const payload = {
      firstName: {
        en: formData.firstNameEn.trim(),
        ...(formData.firstNameAr.trim() && { ar: formData.firstNameAr.trim() }),
      },
      lastName: {
        en: formData.lastNameEn.trim(),
        ...(formData.lastNameAr.trim() && { ar: formData.lastNameAr.trim() }),
      },
      email: formData.email.trim(),
      phoneNumber: `+971${formData.phoneNumber.trim()}`,
      homeAddress: {
        city: formData.homeAddressCity.trim(),
        ...(formData.homeAddressArea.trim() && { area: formData.homeAddressArea.trim() }),
        ...(formData.homeAddressStreet.trim() && { street: formData.homeAddressStreet.trim() }),
      },
      deliveryAddress: {
        city: formData.deliveryAddressCity.trim(),
        ...(formData.deliveryAddressArea.trim() && { area: formData.deliveryAddressArea.trim() }),
        ...(formData.deliveryAddressStreet.trim() && { street: formData.deliveryAddressStreet.trim() }),
      },
      ...(formData.password && { password: formData.password }),
      ...(formData.buildingId && { buildingId: formData.buildingId }),
      ...(formData.buildingTowerId && { buildingTowerId: formData.buildingTowerId }),
    };

    let result;
    if (isEditMode && editingId) {
      result = await dispatch(editLandlord({ landLordId: editingId, ...payload }));
    } else {
      result = await dispatch(addLandlord(payload));
    }

    if (addLandlord.fulfilled.match(result) || editLandlord.fulfilled.match(result)) {
      toast.success(isEditMode ? 'Landlord updated successfully!' : 'Landlord added successfully!');
      setOpen(false);
      fetchLandlords(page, searchTerm);
    } else {
      toast.error(result.payload || 'Operation failed');
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;

    const result = await dispatch(removeLandlord({ landLordId: deleteId }));

    if (removeLandlord.fulfilled.match(result)) {
      toast.success('Landlord deleted successfully');
      if (landlords.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        fetchLandlords(page, searchTerm);
      }
    } else {
      toast.error(result.payload || 'Failed to delete landlord');
    }
    setDeleteId(null);
  };


  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Landlords</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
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
                {loading ? <Skeleton className="h-10 w-24" /> : count - activeCount}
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
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="text-lg font-semibold">Landlords</CardTitle>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search landlords..."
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

              <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2 whitespace-nowrap">
                    <Download className="h-4 w-4" />
                    Report
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Download Landlord Report</DialogTitle>
                    <DialogDescription>
                      Apply filters to generate a customized report.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 py-4">
                    {/* From Date */}
                    <div className="space-y-2">
                      <Label>Date From</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !reportFilters.fromDate && "text-muted-foreground"
                            )}
                          >
                            <Calendar className="mr-2 h-4 w-4" />
                            {reportFilters.fromDate ? format(new Date(reportFilters.fromDate), 'PPP') : 'Pick date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <CalendarComponent
                            mode="single"
                            selected={reportFilters.fromDate ? new Date(reportFilters.fromDate) : undefined}
                            onSelect={(date: any) =>
                              setReportFilters((prev) => ({
                                ...prev,
                                fromDate: date ? format(date, 'yyyy-MM-dd') : '',
                              }))
                            }
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="space-y-2">
                      <Label>Date To</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !reportFilters.toDate && "text-muted-foreground"
                            )}
                          >
                            <Calendar className="mr-2 h-4 w-4" />
                            {reportFilters.toDate ? format(new Date(reportFilters.toDate), 'PPP') : 'Pick date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <CalendarComponent
                            mode="single"
                            selected={reportFilters.toDate ? new Date(reportFilters.toDate) : undefined}
                            onSelect={(date: any) =>
                              setReportFilters((prev) => ({
                                ...prev,
                                toDate: date ? format(date, 'yyyy-MM-dd') : '',
                              }))
                            }
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="space-y-2">
                      <Label>Building</Label>
                      <Select
                        value={reportFilters.buildingId}
                        onValueChange={(value) =>
                          setReportFilters((prev) => ({ ...prev, buildingId: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="All buildings" />
                        </SelectTrigger>
                        <SelectContent>
                          {buildings.map((b)=>(<SelectItem value={b.id} key={b.id}>{b?.name?.[currentLang]}</SelectItem>))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Building Tower</Label>
                      <Select
                        value={reportFilters.buildingTowerId}
                        onValueChange={(value) =>
                          setReportFilters((prev) => ({ ...prev, buildingTowerId: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="All buildings" />
                        </SelectTrigger>
                        <SelectContent>
                          {towers.map((t)=>(<SelectItem value={t?.id} key={t?.id}>{t?.name?.[currentLang]}</SelectItem>))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Export Format</Label>
                      <Select
                        value={reportFilters.isCsv ? 'csv' : 'pdf'}
                        onValueChange={(v) => setReportFilters(prev => ({ ...prev, isCsv: v === 'csv' }))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pdf">PDF</SelectItem>
                          <SelectItem value="csv">CSV</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <DialogFooter className="gap-3">
                    <Button variant="outline" onClick={() => setReportDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleDownloadReport}
                      disabled={loadingLandlordReport}
                      className="gap-2"
                    >
                      {loadingLandlordReport ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                          Downloading...
                        </>
                      ) : (
                        <>
                          <Download className="h-4 w-4" />
                          Download Report
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={open} onOpenChange={setOpen}>
                <DialogTrigger asChild>
                  <Button onClick={handleOpenAdd} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                    <Plus className="h-4 w-4" /> Add Landlord
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-[80vh] max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Landlord' : 'Add New Landlord'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>First Name (English) *</Label>
                        <Input
                          value={formData.firstNameEn}
                          onChange={(e) => setFormData((p) => ({ ...p, firstNameEn: e.target.value }))}
                          placeholder="John"
                          className={errors.firstNameEn ? 'border-red-500' : ''}
                        />
                        {errors.firstNameEn && <p className="text-xs text-red-500 mt-1">{errors.firstNameEn}</p>}
                      </div>
                      <div>
                        <Label>First Name (Arabic)</Label>
                        <Input
                          value={formData.firstNameAr}
                          onChange={(e) => setFormData((p) => ({ ...p, firstNameAr: e.target.value }))}
                          placeholder="جون"
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Last Name (English) *</Label>
                        <Input
                          value={formData.lastNameEn}
                          onChange={(e) => setFormData((p) => ({ ...p, lastNameEn: e.target.value }))}
                          placeholder="Doe"
                          className={errors.lastNameEn ? 'border-red-500' : ''}
                        />
                        {errors.lastNameEn && <p className="text-xs text-red-500 mt-1">{errors.lastNameEn}</p>}
                      </div>
                      <div>
                        <Label>Last Name (Arabic)</Label>
                        <Input
                          value={formData.lastNameAr}
                          onChange={(e) => setFormData((p) => ({ ...p, lastNameAr: e.target.value }))}
                          placeholder="دو"
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Email *</Label>
                        <Input
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData((p) => ({ ...p, email: e.target.value }))}
                          placeholder="john@example.com"
                          className={errors.email ? 'border-red-500' : ''}
                        />
                        {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                      </div>
                      <div className="space-y-2">
                        <Label>Phone Number *</Label>
                        <div className="flex">
                          <div className="inline-flex items-center px-3 text-gray-700 bg-gray-100 border border-r-0 border-gray-300 rounded-l-md text-sm font-medium">
                            +971
                          </div>
                          <Input
                            type="tel"
                            value={formData.phoneNumber}
                            onChange={(e) => {
                              const value = e.target.value.replace(/\D/g, '').slice(0, 9);
                              setFormData(prev => ({ ...prev, phoneNumber: value }));
                            }}
                            placeholder="501234567"
                            className={`rounded-l-none border-l-0 focus-visible:ring-0 focus-visible:ring-offset-0 ${
                              errors.phoneNumber ? 'border-red-500' : ''
                            }`}
                            maxLength={9}
                          />
                        </div>
                        {errors.phoneNumber && <p className="text-xs text-red-500 -mt-1">{errors.phoneNumber}</p>}
                      </div>
                    </div>

                    {!isEditMode && (
                      <div className="space-y-2">
                        <Label>Password *</Label>
                        <Input
                          type="password"
                          value={formData.password || ''}
                          onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                          placeholder="Enter a secure password"
                          className={errors.password ? 'border-red-500' : ''}
                        />
                        {errors.password && <p className="text-xs text-red-500 mt-1">{errors.password}</p>}
                      </div>
                    )}

                    <div className="space-y-6 gap-2">
                      <div>
                        <Label>Home Address - City *</Label>
                        <Input
                          value={formData.homeAddressCity}
                          onChange={(e) => setFormData((p) => ({ ...p, homeAddressCity: e.target.value }))}
                          placeholder="Dubai"
                          className={errors.homeAddressCity ? 'border-red-500' : ''}
                        />
                        {errors.homeAddressCity && <p className="text-xs text-red-500 mt-1">{errors.homeAddressCity}</p>}
                      </div>
                      <div>
                        <Label>Delivery Address - City *</Label>
                        <Input
                          value={formData.deliveryAddressCity}
                          onChange={(e) => setFormData((p) => ({ ...p, deliveryAddressCity: e.target.value }))}
                          placeholder="Abu Dhabi"
                          className={errors.deliveryAddressCity ? 'border-red-500' : ''}
                        />
                        {errors.deliveryAddressCity && <p className="text-xs text-red-500 mt-1">{errors.deliveryAddressCity}</p>}
                      </div>
                    </div>

                    <div className="grid grid-cols-2">
                      <div className="space-y-2">
                        <Label>Building</Label>
                        <Select
                          value={formData.buildingId}
                          onValueChange={(value) => {
                            setFormData(prev => ({ ...prev, buildingId: value, buildingTowerId: '' }));
                            setSelectedBuildingId(value);
                          }}
                          disabled={buildingsLoading}
                        >
                          <SelectTrigger className='min-w-56'>
                            <SelectValue 
                              placeholder={
                                buildingsLoading 
                                  ? "Loading buildings..." 
                                  : buildings.length === 0 
                                    ? "No buildings found" 
                                    : "Select a building"
                              } 
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {buildings.map((building: any) => (
                              <SelectItem key={building.id} value={building.id}>
                                {building.name?.[currentLang] || building.name?.en || 'Unnamed Building'}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>Building Tower</Label>
                        <Select
                          value={formData.buildingTowerId}
                          onValueChange={(value) => setFormData(prev => ({ ...prev, buildingTowerId: value }))}
                          disabled={!selectedBuildingId || towersLoading}
                        >
                          <SelectTrigger>
                            <SelectValue 
                              placeholder={
                                !selectedBuildingId 
                                  ? "Select building first" 
                                  : towersLoading 
                                    ? "Loading towers..." 
                                    : towers.length === 0 
                                      ? "No towers" 
                                      : "Select a tower"
                              } 
                            />
                          </SelectTrigger>
                          <SelectContent>
                            {towers.map((tower: any) => (
                              <SelectItem key={tower.id} value={tower.id}>
                                {tower.name?.[currentLang] || tower.name?.en || 'Unnamed Tower'}
                                {tower.totalUnits ? ` (${tower.totalUnits} units)` : ''}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label>Status</Label>
                      <Select
                        value={formData.status}
                        onValueChange={(v: 'ACTIVE' | 'INACTIVE') =>
                          setFormData((p) => ({ ...p, status: v }))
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
                  </div>

                  <DialogFooter>
                    <Button onClick={handleSubmit} disabled={actionLoading}>
                      {actionLoading ? 'Saving...' : isEditMode ? 'Update Landlord' : 'Create Landlord'}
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
                  <TableHead>Landlord</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Building</TableHead>
                  <TableHead>Building Tower</TableHead>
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
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : landlords.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No landlords found
                    </TableCell>
                  </TableRow>
                ) : (
                  landlords.map((landlord: any) => (
                    <TableRow key={landlord.id}>
                      <TableCell className="font-medium">{getFullName(landlord)}</TableCell>
                      <TableCell>{landlord.email || '—'}</TableCell>
                      <TableCell>{landlord.phoneNumber || '—'}</TableCell>
                      <TableCell>{landlord.building?.name?.[currentLang] || landlord.building?.name?.en || '—'}</TableCell>
                      <TableCell>{landlord.buildingTower?.name?.[currentLang] || landlord.buildingTower?.name?.en || '—'}</TableCell>
                      <TableCell>
                        <Badge variant={landlord.status === 'ACTIVE' ? 'default' : 'secondary'}>
                          {landlord.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                          onClick={() => handleOpenEdit(landlord)} aria-label="Edit" title="Edit">
                          <Edit className="h-4 w-4 text-white" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                          onClick={() => setDeleteId(landlord.id)} aria-label="Delete" title="Delete">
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
            <AlertDialogTitle className="text-xl">Permanently Delete Landlord?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the landlord
              and all associated data (units, bookings, etc.).
            </AlertDialogDescription>
          </AlertDialogHeader>

          {landlordToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  To confirm deletion, type the landlord's full name exactly as shown:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2 break-all">
                  {targetConfirmationText}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-landlord-input">
                  Enter the name above to continue:
                </Label>
                <Input
                  id="confirm-landlord-input"
                  value={confirmText}
                  onChange={(e) => setConfirmText(e.target.value)}
                  placeholder="Type the full name here..."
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
              {actionLoading ? 'Deleting...' : 'Delete Landlord'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
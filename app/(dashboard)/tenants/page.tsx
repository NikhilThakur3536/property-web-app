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
import { UserCheck, Download, Search, Plus, Edit, Trash2, Calendar, Link2Off, Loader2 } from 'lucide-react';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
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
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  listTenants,
  addTenant,
  editTenant,
  removeTenant,
  connectPropertyToTenant,
  disconnectPropertyFromTenant,
} from '@/redux/actions/domain/tenant';
import { listDomainBuildingTowers } from '@/redux/actions/domainBuildingTower';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { listProperties } from '@/redux/actions/domain/property';
import { fetchTenantReport } from '@/redux/actions/domain/reportDownload';
import { AppDispatch, RootState } from '@/redux/store';
import { cn } from '@/lib/utils';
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
import { current } from '@reduxjs/toolkit';

const ITEMS_PER_PAGE = 10;

export default function TenantsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { tenants, count, loading: tenantLoading, error } = useSelector(
    (state: RootState) => state.tenant || {}
  );

  const { buildings, loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const { towers, loading: towersLoading } = useSelector(
    (state: RootState) => state.domainBuildingTower || { rows: [] }
  );

  const { properties, loading: propLoading } = useSelector(
    (state: RootState) => state.property 
  );

  const [confirmText, setConfirmText] = useState('');
  const [confirmError, setConfirmError] = useState('');

  const { loadingTenantReport } = useSelector(
    (state: RootState) => state.reportDownload || {}
  );

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const [searchTerm, setSearchTerm] = useState('');
  const [connectingTenantBuildingId, setConnectingTenantBuildingId] = useState<string>('');
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>('');
  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const [filterTowerId, setFilterTowerId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [disconnectingKey, setDisconnectingKey] = useState<string | null>(null);

  const [selectedPropertyForAdd, setSelectedPropertyForAdd] = useState<string>('');

  const [connectOpen, setConnectOpen] = useState(false);
  const [connectingTenant, setConnectingTenant] = useState<string>('');
  const [connectProperty, setConnectProperty] = useState<string>('');

  const [reportFilters, setReportFilters] = useState({
    fromDate: '',
    toDate: '',
    buildingTowerId: '',
    buildingId: '',
    homeServiceId: '',
    userId: '',
    serviceProviderId: '',
    bookingStatus: 'ALL',
    homeServiceProductId: '',
    isCsv: false,
  });

  const getFullName = (tenant: any): string => {
    const first = currentLang === 'ar' && tenant.firstName?.ar ? tenant.firstName.ar : tenant.firstName?.en || '';
    const last = currentLang === 'ar' && tenant.lastName?.ar ? tenant.lastName.ar : tenant.lastName?.en || '';
    return `${first} ${last}`.trim() || '—';
  };

  useEffect(()=>{
    if(reportDialogOpen){
      dispatch(listDomainBuildingTowers({limit:20,offset:0,buildingId:reportFilters.buildingId}))
    }
  },[reportFilters.buildingId])

  const [reportDialogOpen, setReportDialogOpen] = useState(false);

  const tenantToDelete = deleteId
    ? tenants.find((t: any) => t.id === deleteId)
    : null;

  const targetConfirmationText = tenantToDelete
    ? getFullName(tenantToDelete)
    : '';

  const isDeleteConfirmed = confirmText.trim() === targetConfirmationText.trim();

  const [formData, setFormData] = useState({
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
    status: 'ACTIVE' as 'ACTIVE' | 'INACTIVE',
  });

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
      buildingTowerId: reportFilters.buildingTowerId || undefined,
      buildingId: reportFilters.buildingId || undefined,
      bookingStatus: reportFilters.bookingStatus === 'ALL' ? undefined : reportFilters.bookingStatus,
    };

    const result = await dispatch(fetchTenantReport(params));
    if (fetchTenantReport.fulfilled.match(result)) {
      toast.success('Report downloaded successfully');
      setReportDialogOpen(false);
    } else {
      toast.error((result.payload as any)?.message || 'Failed to download report');
    }
  };

  const activeCount = tenants.filter((t: any) => t.status === 'ACTIVE').length;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  useEffect(() => {
    dispatch(listDomainBuildings({ limit: 200, offset: 0 }));
    dispatch(listProperties({ limit: 500, offset: 0 }));
  }, [dispatch]);

  useEffect(() => {
    if (selectedBuildingId) {
      dispatch(listDomainBuildingTowers({ buildingId: selectedBuildingId, limit: 200, offset: 0 }));
    }
  }, [selectedBuildingId, dispatch]);

  useEffect(() => {
    if (filterBuildingId) {
      dispatch(listDomainBuildingTowers({ buildingId: filterBuildingId, limit: 200, offset: 0 }));
    }
  }, [filterBuildingId, dispatch]);

  const fetchTenants = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listTenants({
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
      fetchTenants(1, term);
    }, 500),
    [fetchTenants]
  );

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchTenants(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchTenants]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  const handleOpenAdd = () => {
    setIsEditMode(false);
    setEditingId(null);
    setFormData({
      firstNameEn: '', firstNameAr: '', lastNameEn: '', lastNameAr: '',
      email: '', password: '', phoneNumber: '',
      homeAddressCity: '', homeAddressArea: '', homeAddressStreet: '',
      deliveryAddressCity: '', deliveryAddressArea: '', deliveryAddressStreet: '',
      buildingId: '', buildingTowerId: '', status: 'ACTIVE',
    });
    setSelectedPropertyForAdd('');
    setErrors({});
    setOpen(true);
  };

  const handleOpenEdit = (tenant: any) => {
    setIsEditMode(true);
    setEditingId(tenant.id);
    setFormData({
      firstNameEn: tenant.firstName?.en || '',
      firstNameAr: tenant.firstName?.ar || '',
      lastNameEn: tenant.lastName?.en || '',
      lastNameAr: tenant.lastName?.ar || '',
      email: tenant.email || '',
      password: '',
      phoneNumber: tenant.phoneNumber?.replace('+971', '') || '',
      homeAddressCity: tenant.homeAddress?.city || '',
      homeAddressArea: tenant.homeAddress?.area || '',
      homeAddressStreet: tenant.homeAddress?.street || '',
      deliveryAddressCity: tenant.deliveryAddress?.city || '',
      deliveryAddressArea: tenant.deliveryAddress?.area || '',
      deliveryAddressStreet: tenant.deliveryAddress?.street || '',
      buildingId: '',
      buildingTowerId: '',
      status: tenant.status,
    });
    setErrors({});
    setOpen(true);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.firstNameEn.trim()) newErrors.firstNameEn = 'First name (EN) is required';
    if (!formData.lastNameEn.trim()) newErrors.lastNameEn = 'Last name (EN) is required';
    if (!formData.email.trim()) newErrors.email = 'Email is required';
    if (formData.email && !/\S+@\S+\.\S+/.test(formData.email)) newErrors.email = 'Invalid email';
    if (!formData.phoneNumber.trim()) newErrors.phoneNumber = 'Phone number is required';
    else if (!/^\d{9}$/.test(formData.phoneNumber)) newErrors.phoneNumber = 'Must be 9 digits';
    if (!formData.homeAddressCity.trim()) newErrors.homeAddressCity = 'Home city is required';
    if (!formData.deliveryAddressCity.trim()) newErrors.deliveryAddressCity = 'Delivery city is required';
    if (!isEditMode && !formData.password.trim()) newErrors.password = 'Password is required';

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return toast.error('Please fix errors');

    const payload: any = {
      firstName: { en: formData.firstNameEn.trim(), ...(formData.firstNameAr.trim() && { ar: formData.firstNameAr.trim() }) },
      lastName: { en: formData.lastNameEn.trim(), ...(formData.lastNameAr.trim() && { ar: formData.lastNameAr.trim() }) },
      email: formData.email.trim(),
      phoneNumber: `+971${formData.phoneNumber}`,
      homeAddress: { city: formData.homeAddressCity.trim(), ...(formData.homeAddressArea.trim() && { area: formData.homeAddressArea.trim() }), ...(formData.homeAddressStreet.trim() && { street: formData.homeAddressStreet.trim() }) },
      deliveryAddress: { city: formData.deliveryAddressCity.trim(), ...(formData.deliveryAddressArea.trim() && { area: formData.deliveryAddressArea.trim() }), ...(formData.deliveryAddressStreet.trim() && { street: formData.deliveryAddressStreet.trim() }) },
      buildingId: formData.buildingId || undefined,
      buildingTowerId: formData.buildingTowerId || undefined,
      status: formData.status,
    };

    if (!isEditMode) payload.password = formData.password;

    setIsSubmitting(true);
    try {
      let result;
      if (isEditMode && editingId) {
        result = await dispatch(editTenant({ tenantId: editingId, ...payload }));
      } else {
        result = await dispatch(addTenant(payload));
      }

      const success = isEditMode ? editTenant.fulfilled.match(result) : addTenant.fulfilled.match(result);
      if (!success) throw new Error((result as any).payload || 'Failed');

      const tenantId = isEditMode ? editingId : (result as any).payload?.id;

      if (!isEditMode && selectedPropertyForAdd) {
        const prop = properties.find((p: any) => p.id === selectedPropertyForAdd);
        const connectPayload: any = { userId: tenantId, propertyId: selectedPropertyForAdd };
        if (prop?.buildingId) connectPayload.buildingId = prop.buildingId;
        if (prop?.buildingTowerId) connectPayload.buildingTowerId = prop.buildingTowerId;
        await dispatch(connectPropertyToTenant(connectPayload));
      }

      toast.success(isEditMode ? 'Updated!' : 'Created!');
      setOpen(false);
      fetchTenants(page, searchTerm);
    } catch (err: any) {
      toast.error(err|| 'Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openConnectDialog = (tenantId: string) => {
    const tenant = tenants.find(t => t.id === tenantId);
    const buildingId = tenant?.buildingId || '';

    setConnectingTenant(tenantId);
    setConnectingTenantBuildingId(buildingId);
    setConnectProperty(''); 
    setConnectOpen(true);
  };

  const handleConnectSubmit = async () => {
    if (!connectProperty) return toast.error('Select a property');
    setIsSubmitting(true);
    try {
      const prop = properties.find((p: any) => p.id === connectProperty);
      const payload: any = { userId: connectingTenant, propertyId: connectProperty };
      if (prop?.buildingId) payload.buildingId = prop.buildingId;
      if (prop?.buildingTowerId) payload.buildingTowerId = prop.buildingTowerId;

      const res = await dispatch(connectPropertyToTenant(payload));
      if (connectPropertyToTenant.fulfilled.match(res)) {
        toast.success('Property assigned');
        setConnectOpen(false);
        fetchTenants(page, searchTerm);
      } 
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDisconnect = async (tenantId: string, propertyId: string) => {
    if (!window.confirm('Disconnect this property?')) return;
    const key = `${tenantId}-${propertyId}`;
    setDisconnectingKey(key);
    try {
      const res = await dispatch(disconnectPropertyFromTenant({ userId: tenantId, propertyId }));
      if (disconnectPropertyFromTenant.fulfilled.match(res)) {
        if (res.payload.rentAgreementActive) toast.warning('Disconnected. This unit still has an active rent agreement: end or terminate it in Rent so billing stops.');
        else toast.success('Disconnected');
        fetchTenants(page, searchTerm);
      } else {
        toast.error('Failed');
      }
    } finally {
      setDisconnectingKey(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    const result = await dispatch(removeTenant({ tenantId: deleteId }));
    if (removeTenant.fulfilled.match(result)) {
      toast.success('Deleted');
      if (tenants.length === 1 && page > 1) setPage(p => p - 1);
      else fetchTenants(page, searchTerm);
    } else {
      toast.error('Failed');
    }
    setDeleteId(null);
  };


  const getBuildingName = (tenant: any): string => currentLang === 'ar' && tenant.building?.name?.ar ? tenant.building.name.ar : tenant?.building?.name?.en || '—';
  const getBuildingTowerName = (tenant: any): string => currentLang === 'ar' && tenant.buildingTower?.name?.ar ? tenant.buildingTower.name.ar : tenant.buildingTower?.name?.en || '—';
const availablePropertiesForAssignment = connectingTenantBuildingId
    ? properties.filter(p => p.buildingId === connectingTenantBuildingId)
    : properties;
  const formatPhone = (phone: string) => {
    if (!phone) return '—';
    if (phone.startsWith('+971') && phone.length === 13) {
      const num = phone.slice(4);
      return `+971 ${num.slice(0, 2)} ${num.slice(2, 5)} ${num.slice(5)}`;
    }
    return phone;
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Tenants</span>
              <span className="text-2xl font-bold">
                {tenantLoading ? <Skeleton className="h-10 w-24" /> : count}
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
                {tenantLoading ? <Skeleton className="h-10 w-24" /> : activeCount}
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
                {tenantLoading ? <Skeleton className="h-10 w-24" /> : count - activeCount}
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
            <CardTitle className="text-lg font-semibold">Tenants</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search tenants..."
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
                    Download Report
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Download Tenant Report</DialogTitle>
                    <DialogDescription>
                      Apply filters to generate a customized report. All fields are optional.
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
                      <Label>Property</Label>
                      <Select
                        value={reportFilters.buildingTowerId}
                        onValueChange={(value) =>
                          setReportFilters((prev) => ({ ...prev, buildingTowerId: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="All properties" />
                        </SelectTrigger>
                        <SelectContent>
                          {towers?.map((t)=>(<SelectItem value={t.id} key={t.id}>{t?.name?.[currentLang]}</SelectItem>))}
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
                      disabled={loadingTenantReport}
                      className="gap-2"
                    >
                      {loadingTenantReport ? (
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
                    <Plus className="h-4 w-4" /> Add Tenant
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-[80vh] max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-2xl">
                      {isEditMode ? 'Edit Tenant' : 'Add New Tenant'}
                    </DialogTitle>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>First Name (English) *</Label>
                        <Input
                          value={formData.firstNameEn}
                          onChange={(e) => setFormData(p => ({ ...p, firstNameEn: e.target.value }))}
                          placeholder="Ahmed"
                          className={errors.firstNameEn ? 'border-red-500' : ''}
                        />
                        {errors.firstNameEn && <p className="text-xs text-red-500 mt-1">{errors.firstNameEn}</p>}
                      </div>
                      <div>
                        <Label>First Name (Arabic)</Label>
                        <Input
                          value={formData.firstNameAr}
                          onChange={(e) => setFormData(p => ({ ...p, firstNameAr: e.target.value }))}
                          placeholder="أحمد"
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Last Name (English) *</Label>
                        <Input
                          value={formData.lastNameEn}
                          onChange={(e) => setFormData(p => ({ ...p, lastNameEn: e.target.value }))}
                          placeholder="Al-Saud"
                          className={errors.lastNameEn ? 'border-red-500' : ''}
                        />
                        {errors.lastNameEn && <p className="text-xs text-red-500 mt-1">{errors.lastNameEn}</p>}
                      </div>
                      <div>
                        <Label>Last Name (Arabic)</Label>
                        <Input
                          value={formData.lastNameAr}
                          onChange={(e) => setFormData(p => ({ ...p, lastNameAr: e.target.value }))}
                          placeholder="آل سعود"
                          dir={currentLang === 'ar' ? 'rtl' : 'ltr'}
                        />
                      </div>
                    </div>

                    {/* Contact */}
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label>Email *</Label>
                        <Input
                          type="email"
                          value={formData.email}
                          onChange={(e) => setFormData(p => ({ ...p, email: e.target.value }))}
                          placeholder="ahmed@example.com"
                          className={errors.email ? 'border-red-500' : ''}
                        />
                        {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                      </div>
                      <div>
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
                        {errors.phoneNumber && <p className="text-xs text-red-500 mt-1">{errors.phoneNumber}</p>}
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

                    {/* Addresses */}
                    <div className="space-y-4">
                      <div>
                        <Label>Home Address - City *</Label>
                        <Input
                          value={formData.homeAddressCity}
                          onChange={(e) => setFormData(p => ({ ...p, homeAddressCity: e.target.value }))}
                          placeholder="Dubai"
                          className={errors.homeAddressCity ? 'border-red-500' : ''}
                        />
                        {errors.homeAddressCity && <p className="text-xs text-red-500 mt-1">{errors.homeAddressCity}</p>}
                      </div>
                      <div>
                        <Label>Delivery Address - City *</Label>
                        <Input
                          value={formData.deliveryAddressCity}
                          onChange={(e) => setFormData(p => ({ ...p, deliveryAddressCity: e.target.value }))}
                          placeholder="Abu Dhabi"
                          className={errors.deliveryAddressCity ? 'border-red-500' : ''}
                        />
                        {errors.deliveryAddressCity && <p className="text-xs text-red-500 mt-1">{errors.deliveryAddressCity}</p>}
                      </div>
                    </div>

                    {!isEditMode && (
                        <div className="grid grid-cols-2 ">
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
                          <SelectContent >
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
                    )}

                    <div>
                      <Label>Status</Label>
                      <Select
                        value={formData.status}
                        onValueChange={(v: 'ACTIVE' | 'INACTIVE') => setFormData(p => ({ ...p, status: v }))}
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
                    <Button onClick={handleSubmit} disabled={tenantLoading}>
                      {tenantLoading ? 'Saving...' : isEditMode ? 'Update Tenant' : 'Create Tenant'}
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
                  <TableHead>Tenant</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Phone</TableHead>
                  <TableHead>Building</TableHead>
                  <TableHead>Building Tower</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenantLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : tenants.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      No tenants found
                    </TableCell>
                  </TableRow>
                ) : (
                  tenants.map((tenant: any) => {
                    const userProp = tenant.userProperties?.[0];
                    const linkedProp = userProp?.propertyId ? properties.find((p: any) => p.id === userProp.propertyId) : null;
                    const disconnectKey = linkedProp ? `${tenant.id}-${linkedProp.id}` : null;

                    return (
                      <TableRow key={tenant.id}>
                        <TableCell className="font-medium">{getFullName(tenant)}</TableCell>
                        <TableCell>{tenant.email || '—'}</TableCell>
                        <TableCell>{formatPhone(tenant.phoneNumber)}</TableCell>
                        <TableCell>{getBuildingName(tenant)}</TableCell>
                        <TableCell>{getBuildingTowerName(tenant)}</TableCell>

                        <TableCell>
                          {linkedProp ? (
                            <div className="flex items-center gap-2">
                              <span className="text-sm">
                                {linkedProp.name?.[currentLang] || linkedProp.name?.en || linkedProp.id}
                              </span>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => handleDisconnect(tenant.id, linkedProp.id)}
                                disabled={disconnectingKey === disconnectKey}
                              >
                                {disconnectingKey === disconnectKey ? <Loader2 className="h-4 w-4 animate-spin" /> : <Link2Off className="h-4 w-4" />}
                              </Button>
                            </div>
                          ) : (
                            <Button size="sm" variant="outline" onClick={() => openConnectDialog(tenant.id)}>
                              Assign Property
                            </Button>
                          )}
                        </TableCell>

                        <TableCell>
                          <Badge variant={tenant.status === 'ACTIVE' ? 'default' : 'secondary'}>
                            {tenant.status}
                          </Badge>
                        </TableCell>

                        <TableCell className="text-right space-x-1">
                          <Button
                            size="icon"
                            variant="ghost"
                            className="bg-emerald-600 hover:bg-emerald-700 rounded-xl"
                            onClick={() => handleOpenEdit(tenant)} aria-label="Edit" title="Edit">
                            <Edit className="h-4 w-4 text-white" />
                          </Button>
                          <Button
                            size="icon"
                            variant="ghost"
                            className="bg-red-600/70 hover:bg-red-700 rounded-xl"
                            onClick={() => setDeleteId(tenant.id)} aria-label="Delete" title="Delete">
                            <Trash2 className="h-4 w-4 text-white" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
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

      <Dialog open={connectOpen} onOpenChange={setConnectOpen}>
        <DialogContent className="w-[550px]">
          <DialogHeader>
            <DialogTitle>Assign Property</DialogTitle>
            <DialogDescription>
              {connectingTenantBuildingId
                ? `Only showing properties from ${getBuildingName(tenants.find(t => t.id === connectingTenant))}`
                : 'Tenant has no building assigned — showing all properties'}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Select value={connectProperty} onValueChange={setConnectProperty}>
              <SelectTrigger>
                <SelectValue placeholder={
                  availablePropertiesForAssignment.length === 0
                    ? "No properties available in this building"
                    : "Select a property"
                } />
              </SelectTrigger>
              <SelectContent>
                {availablePropertiesForAssignment.length === 0 ? (
                  <SelectItem value="none" disabled>
                    No properties found in this building
                  </SelectItem>
                ) : (
                  availablePropertiesForAssignment.map((p: any) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name?.[currentLang] || p.name?.en || p.id}
                      {p.unit && ` (Unit ${p.unit})`}
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConnectOpen(false)}>Cancel</Button>
            <Button onClick={handleConnectSubmit} disabled={isSubmitting || !connectProperty}>
              {isSubmitting ? 'Assigning...' : 'Assign Property'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent className="max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl">Permanently Delete Tenant?</AlertDialogTitle>
            <AlertDialogDescription>
              This action <strong>cannot be undone</strong>. This will permanently delete the tenant,
              their bookings, payments, and all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>

          {tenantToDelete && (
            <div className="space-y-4 py-4">
              <div className="rounded-md bg-orange-50 border border-orange-200 p-4">
                <p className="text-sm font-medium text-orange-900">
                  To confirm deletion, type the tenant's full name exactly as shown:
                </p>
                <p className="text-sm font-mono font-bold text-orange-800 mt-2 break-all">
                  {targetConfirmationText}
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-tenant-input">
                  Enter the name above to continue:
                </Label>
                <Input
                  id="confirm-tenant-input"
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
              disabled={!isDeleteConfirmed || tenantLoading}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {tenantLoading ? 'Deleting...' : 'Delete Tenant'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
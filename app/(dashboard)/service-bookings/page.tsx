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
import {
  Search,
  Calendar,
  Clock,
  CheckCircle2,
  Users,
  Download,
  AlertCircle,
  Edit
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Popover,
  PopoverTrigger,
  PopoverContent,
} from '@/components/ui/popover';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import {
  listHomeServiceBookings,
  editHomeServiceBooking,
  HomeServiceStatus,
  type BookingRow,
} from '@/redux/actions/domain/serviceBookings';
import { listServiceProviderDepartments } from '@/redux/actions/domain/serviceProviderDepartment';
import { fetchHomeServiceBookingReport } from '@/redux/actions/domain/reportDownload';
import { AppDispatch, RootState } from '@/redux/store';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { listProperties } from '@/redux/actions/domain/property';
import { listServiceProviders } from '@/redux/actions/domain/serviceProvider';
import { listHomeServices } from '@/redux/actions/domain/homeService';
import { current } from '@reduxjs/toolkit';

const ITEMS_PER_PAGE = 10;

export default function HomeServiceBookingsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const {
    list,
    loadingList,
    errorList,
    loadingEdit,
    errorEdit,
    editedBooking,
  } = useSelector((state: RootState) => state.booking || {});

  const {
      list:provider,
      count:providerCount,
      loading:providerLoading,
      error:providerError,
      addLoading,
      addError,
      editLoading,
      editError,
      removeLoading,
      removeError,
    } = useSelector((state: RootState) => state.serviceProvider || {})

  const { loadingVisit: loadingReport } = useSelector(
    (state: RootState) => state.reportDownload || {}
  );

   const { list: departments = [], totalCount = 0, loading, error } = useSelector(
    (state: RootState) => state.serviceProviderDepartment || {}
  );

  const currentLang = useSelector(
    (state: RootState) => (state.language?.code || 'en') as 'en' | 'ar'
  );

  const { buildings, loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const { properties, loading: propLoading } = useSelector(
    (state: RootState) => state.property || { properties: [] }
  );

  const { list: homeServiceList } = useSelector(
    (state: RootState) => state.homeService || {}
  );

  const bookings: BookingRow[] = list?.rows || [];
  const count = list?.count || 0;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [openStatusDialog, setOpenStatusDialog] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingRow | null>(null);
  const [newStatus, setNewStatus] = useState<HomeServiceStatus>(HomeServiceStatus.PENDING);

  const [reportFilters, setReportFilters] = useState({
    fromDate: '',
    toDate: '',
    propertyId: '',
    buildingId: '',
    homeServiceId: '',
    userId: '',
    serviceProviderId: '',
    bookingStatus: 'ALL',
    homeServiceProductId: '',
    isCsv: false,
  });

  const [reportDialogOpen, setReportDialogOpen] = useState(false);

  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [assigningBooking, setAssigningBooking] = useState<BookingRow | null>(null);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState('');
  const [selectedUserId, setSelectedUserId] = useState('');
  const [selectedPriority, setSelectedPriority] = useState<'URGENT' | 'NORMAL'>('NORMAL');
  const [editDialogOpen, setEditDialogOpen] = useState(false);


  useEffect(()=>{
    if(editDialogOpen){
      dispatch(listServiceProviderDepartments({limit:20,offset:0}))
    }
  },[editDialogOpen])


  const STATIC_DEPARTMENTS = [
    { id: '1', name: { en: 'Maintenance Team', ar: 'فريق الصيانة' } },
    { id: '2', name: { en: 'Cleaning Services', ar: 'خدمات التنظيف' } },
    { id: '3', name: { en: 'Pest Control', ar: 'مكافحة الآفات' } },
    { id: '4', name: { en: 'Electrical Team', ar: 'فريق الكهرباء' } },
    { id: '5', name: { en: 'Plumbing Team', ar: 'فريق السباكة' } },
  ];

  const STATIC_USERS_BY_DEPARTMENT: Record<
  string,
  Array<{
    id: string;
    firstName: { en: string; ar: string };
    lastName: { en: string; ar: string };
  }>
> = {
  '1': [ 
    { id: 'u101', firstName: { en: 'Ali', ar: 'علي' }, lastName: { en: 'Hassan', ar: 'حسن' } },
    { id: 'u102', firstName: { en: 'Mohammed', ar: 'محمد' }, lastName: { en: 'Salem', ar: 'سالم' } },
    { id: 'u103', firstName: { en: 'Omar', ar: 'عمر' }, lastName: { en: 'Khan', ar: 'خان' } },
  ],
  '2': [ 
    { id: 'u201', firstName: { en: 'Fatima', ar: 'فاطمة' }, lastName: { en: 'Ahmed', ar: 'أحمد' } },
    { id: 'u202', firstName: { en: 'Aisha', ar: 'عائشة' }, lastName: { en: 'Rahman', ar: 'رحمن' } },
    { id: 'u203', firstName: { en: 'Mariam', ar: 'مريم' }, lastName: { en: 'Youssef', ar: 'يوسف' } },
    { id: 'u204', firstName: { en: 'Sara', ar: 'سارة' }, lastName: { en: 'Ibrahim', ar: 'إبراهيم' } },
  ],
  '3': [ 
    { id: 'u301', firstName: { en: 'Khaled', ar: 'خالد' }, lastName: { en: 'Mansour', ar: 'منصور' } },
    { id: 'u302', firstName: { en: 'Youssef', ar: 'يوسف' }, lastName: { en: 'Farid', ar: 'فريد' } },
  ],
  '4': [ 
    { id: 'u401', firstName: { en: 'Ibrahim', ar: 'إبراهيم' }, lastName: { en: 'Nasser', ar: 'ناصر' } },
    { id: 'u402', firstName: { en: 'Hassan', ar: 'حسن' }, lastName: { en: 'Tarek', ar: 'طارق' } },
    { id: 'u403', firstName: { en: 'Amr', ar: 'عمرو' }, lastName: { en: 'Mostafa', ar: 'مصطفى' } },
  ],
  '5': [ 
    { id: 'u501', firstName: { en: 'Mahmoud', ar: 'محمود' }, lastName: { en: 'Abdel', ar: 'عبد' } },
    { id: 'u502', firstName: { en: 'Karim', ar: 'كريم' }, lastName: { en: 'Sayed', ar: 'سيد' } },
    { id: 'u503', firstName: { en: 'Ahmed', ar: 'أحمد' }, lastName: { en: 'Reda', ar: 'رضا' } },
  ],
};
  
  const [departmentUsers, setDepartmentUsers] = useState<typeof STATIC_USERS_BY_DEPARTMENT[string]>([]);

  useEffect(() => {
    if (selectedDepartmentId) {
      setDepartmentUsers(STATIC_USERS_BY_DEPARTMENT[selectedDepartmentId] || []);
      setSelectedUserId('');
    } else {
      setDepartmentUsers([]);
    }
  }, [selectedDepartmentId]);

  useEffect(() => {
    if (!assignDialogOpen) {
      setAssigningBooking(null);
      setSelectedDepartmentId('');
      setSelectedUserId('');
      setSelectedPriority('NORMAL');
    }
  }, [assignDialogOpen]);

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

  useEffect(() => {
    if (reportDialogOpen) {
      dispatch(listDomainBuildings({ limit: 20, offset: 0 }));
      dispatch(listHomeServices({ limit: 20, offset: 0 }));
    }
  }, [reportDialogOpen, dispatch]);

  useEffect(() => {
    if (reportDialogOpen && reportFilters.buildingId) {
      dispatch(listProperties({ limit: 20, offset: 0, buildingId: reportFilters.buildingId }));
    }}, [dispatch, reportFilters.buildingId, reportDialogOpen]);

  const pendingCount = bookings.filter(b => b.homeServiceStatus === HomeServiceStatus.PENDING).length;
  const confirmedCount = bookings.filter(b => b.homeServiceStatus === HomeServiceStatus.CONFIRMED).length;
  const completedCount = bookings.filter(b => b.homeServiceStatus === HomeServiceStatus.COMPLETED).length;

  const fetchBookings = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listHomeServiceBookings({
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
      fetchBookings(1, term);
    }, 500),
    [fetchBookings]
  );

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchBookings(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchBookings]);

  useEffect(() => {
    if (errorList) toast.error(errorList);
    if (errorEdit) toast.error(errorEdit);
    if (editedBooking) {
      toast.success(`Booking status updated to ${editedBooking.homeServiceStatus}`);
  }}, [errorList, errorEdit, editedBooking]);

  const openStatusModal = (booking: BookingRow) => {
    setSelectedBooking(booking);
    setNewStatus(booking.homeServiceStatus);
    setOpenStatusDialog(true);
  };

  const handleStatusUpdate = async () => {
    if (!selectedBooking) return;

    const result = await dispatch(
      editHomeServiceBooking({
        bookingId: selectedBooking.id,
        homeServiceStatus: newStatus,
        serviceProviderId:selectedUserId,
        priority:selectedPriority
      })
    );

    if (editHomeServiceBooking.fulfilled.match(result)) {
      setOpenStatusDialog(false);
      setSelectedBooking(null);
    }
  };

  const handleAssignBooking = async () => {
    if (!assigningBooking || !selectedUserId) {
      toast.error('Please select a department and team member');
      return;
    }

    await new Promise(resolve => setTimeout(resolve, 800));

    const user = departmentUsers.find(u => u.id === selectedUserId);
    const userName = user ? `${getName(user.firstName)} ${getName(user.lastName)}` : 'Unknown';

    toast.success(
      <div>
        Booking assigned to <strong>{userName}</strong>
        <br />
        <small>Priority: <strong className={selectedPriority === 'URGENT' ? 'text-red-600' : 'text-blue-600'}>
          {selectedPriority}
        </strong></small>
      </div>
    );

    setAssignDialogOpen(false);
  };

  const handleDownloadReport = async () => {
    const params: any = {
      fromDate: reportFilters.fromDate || undefined,
      toDate: reportFilters.toDate || undefined,
      isCsv: reportFilters.isCsv,
      propertyId: reportFilters.propertyId || undefined,
      buildingId: reportFilters.buildingId || undefined,
      homeServiceId: reportFilters.homeServiceId || undefined,
      bookingStatus: reportFilters.bookingStatus === 'ALL' ? undefined : reportFilters.bookingStatus,
    };

    const result = await dispatch(fetchHomeServiceBookingReport(params));

    if (fetchHomeServiceBookingReport.fulfilled.match(result)) {
      toast.success('Report downloaded successfully');
      setReportDialogOpen(false);
    } else {
      toast.error('Failed to download report');
    }
  };

  const getStatusBadge = (status: HomeServiceStatus) => {
    switch (status) {
      case HomeServiceStatus.CONFIRMED:
        return <Badge className="bg-green-100 text-green-800">Confirmed</Badge>;
      case HomeServiceStatus.COMPLETED:
        return <Badge className="bg-blue-100 text-blue-800">Completed</Badge>;
      case HomeServiceStatus.PENDING:
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  const getName = (obj: { ar?: string; en?: string } | undefined): string => {
    if (!obj) return '—';
    return currentLang === 'ar' && obj.ar ? obj.ar : obj.en || '—';
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'dd MMM yyyy • hh:mm a');
    } catch {
      return 'Invalid Date';
    }
  };

  useEffect(()=>{
    if(selectedDepartmentId){
      dispatch(listServiceProviders({limit:20,offset:0}))
    }
  },[selectedDepartmentId])

  return (
    <div className="space-y-8 p-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Bookings</span>
              <span className="text-4xl font-bold">
                {loadingList ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-indigo-100">
              <Calendar className="h-8 w-8 text-indigo-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="text-4xl font-bold">
                {loadingList ? <Skeleton className="h-10 w-20" /> : pendingCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-amber-100">
              <Clock className="h-8 w-8 text-amber-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Confirmed</span>
              <span className="text-4xl font-bold">
                {loadingList ? <Skeleton className="h-10 w-20" /> : confirmedCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-green-100">
              <CheckCircle2 className="h-8 w-8 text-green-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Completed</span>
              <span className="text-4xl font-bold">
                {loadingList ? <Skeleton className="h-10 w-20" /> : completedCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-blue-100">
              <Users className="h-8 w-8 text-blue-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="p-4">
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="text-2xl font-bold">Home Service Bookings</CardTitle>

            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search bookings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>

              <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2 whitespace-nowrap">
                    <Download className="h-4 w-4" />
                    Download Report
                  </Button>
                </DialogTrigger>

                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Download Home Service Booking Report</DialogTitle>
                    <DialogDescription>
                      Apply filters to generate a customized report.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 py-4">
                    <div className="space-y-2">
                      <Label>Date From</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !reportFilters.fromDate && "text-muted-foreground")}>
                            <Calendar className="mr-2 h-4 w-4" />
                            {reportFilters.fromDate ? format(new Date(reportFilters.fromDate), 'PPP') : 'Pick date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <CalendarComponent
                            mode="single"
                            selected={reportFilters.fromDate ? new Date(reportFilters.fromDate) : undefined}
                            onSelect={(date: any) => setReportFilters(prev => ({ ...prev, fromDate: date ? format(date, 'yyyy-MM-dd') : '' }))}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="space-y-2">
                      <Label>Date To</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !reportFilters.toDate && "text-muted-foreground")}>
                            <Calendar className="mr-2 h-4 w-4" />
                            {reportFilters.toDate ? format(new Date(reportFilters.toDate), 'PPP') : 'Pick date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0">
                          <CalendarComponent
                            mode="single"
                            selected={reportFilters.toDate ? new Date(reportFilters.toDate) : undefined}
                            onSelect={(date: any) => setReportFilters(prev => ({ ...prev, toDate: date ? format(date, 'yyyy-MM-dd') : '' }))}
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    <div className="space-y-2">
                      <Label>Booking Status</Label>
                      <Select value={reportFilters.bookingStatus} onValueChange={v => setReportFilters(prev => ({ ...prev, bookingStatus: v }))}>
                        <SelectTrigger><SelectValue placeholder="All statuses" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">All Statuses</SelectItem>
                          <SelectItem value="PENDING">Pending</SelectItem>
                          <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                          <SelectItem value="COMPLETED">Completed</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Building</Label>
                      <Select value={reportFilters.buildingId} onValueChange={v => setReportFilters(prev => ({ ...prev, buildingId: v }))}>
                        <SelectTrigger><SelectValue placeholder="All buildings" /></SelectTrigger>
                        <SelectContent>
                          {buildings?.map(b => (
                            <SelectItem key={b.id} value={b.id}>{getName(b.name)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Property</Label>
                      <Select value={reportFilters.propertyId} onValueChange={v => setReportFilters(prev => ({ ...prev, propertyId: v }))}>
                        <SelectTrigger><SelectValue placeholder="All properties" /></SelectTrigger>
                        <SelectContent>
                          {properties?.map(p => (
                            <SelectItem key={p.id} value={p.id}>{getName(p.name)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Home Service</Label>
                      <Select value={reportFilters.homeServiceId} onValueChange={v => setReportFilters(prev => ({ ...prev, homeServiceId: v }))}>
                        <SelectTrigger><SelectValue placeholder="All services" /></SelectTrigger>
                        <SelectContent>
                          {homeServiceList?.rows?.map(h => (
                            <SelectItem key={h.id} value={h.id}>{getName(h.title)}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Export Format</Label>
                      <Select value={reportFilters.isCsv ? 'csv' : 'pdf'} onValueChange={v => setReportFilters(prev => ({ ...prev, isCsv: v === 'csv' }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="pdf">PDF</SelectItem>
                          <SelectItem value="csv">CSV</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <DialogFooter className="gap-3">
                    <Button variant="outline" onClick={() => setReportDialogOpen(false)}>Cancel</Button>
                    <Button onClick={handleDownloadReport} disabled={loadingReport} className="gap-2">
                      {loadingReport ? <>Downloading...</> : <>Download Report</>}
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
                  <TableHead>Booking Date</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Service</TableHead>
                  <TableHead>Product</TableHead>
                  <TableHead>Assigned To</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loadingList ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-32 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : bookings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                      No bookings found
                    </TableCell>
                  </TableRow>
                ) : (
                  bookings.map((booking) => (
                    <TableRow key={booking.id}>
                      <TableCell className="font-medium">
                        <div>{formatDate(booking.createdAt)}</div>
                        <div className="text-xs text-muted-foreground">
                          Booked: {format(new Date(booking.createdAt), 'dd MMM yyyy')}
                        </div>
                      </TableCell>
                      <TableCell>
                        {getName(booking.user.firstName)} {getName(booking.user.lastName)}
                      </TableCell>
                      <TableCell className="font-medium">
                        {getName(booking.homeService.title)}
                      </TableCell>
                      <TableCell>
                        {getName(booking.homeServiceProduct?.name)}
                      </TableCell>
                      <TableCell>
                        {booking.serviceProvider?.name?.[currentLang]||"N/A"}
                      </TableCell>
                      <TableCell>{getStatusBadge(booking.homeServiceStatus)}</TableCell>
                      <TableCell>
                        <Badge variant={booking.paymentStatus === 'PAID' ? 'default' : 'secondary'}>
                          {booking.paymentStatus || '—'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg"
                          onClick={() => {
                            setSelectedBooking(booking);
                            setNewStatus(booking.homeServiceStatus);
                            setAssigningBooking(booking);
                            setSelectedDepartmentId('');
                            setSelectedUserId('');
                            setSelectedPriority('NORMAL');
                            setEditDialogOpen(true);
                          }}
                        >
                          <Edit className="h-4 w-4" />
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
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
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

      {/* Unified Edit & Assign Dialog */}
      <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Edit className="h-5 w-5" />
              Edit Booking
            </DialogTitle>
            <DialogDescription>
              Update status and/or assign this booking to a team member.
            </DialogDescription>
          </DialogHeader>

          {selectedBooking && (
            <div className="space-y-6 py-4">
              {/* Booking Summary */}
              <div className="rounded-lg bg-gray-50 p-4 space-y-2 text-sm">
                <div><strong>Customer:</strong> {getName(selectedBooking.user.firstName)} {getName(selectedBooking.user.lastName)}</div>
                <div><strong>Service:</strong> {getName(selectedBooking.homeService.title)}</div>
                <div><strong>Product:</strong> {getName(selectedBooking.homeServiceProduct?.name)}</div>
                <div><strong>Booked on:</strong> {formatDate(selectedBooking.createdAt)}</div>
                <div><strong>Current Status:</strong> {getStatusBadge(selectedBooking.homeServiceStatus)}</div>
              </div>

              <div className="grid grid-cols-3 grid-rows-2 gap-2">
                <div className="transform -translate-y-2">
                  <Label className="font-medium text-base">Update Status</Label>
                  <Select value={newStatus} onValueChange={(v) => setNewStatus(v as HomeServiceStatus)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={HomeServiceStatus.PENDING}>
                        <Badge variant="secondary">Pending</Badge>
                      </SelectItem>
                      <SelectItem value={HomeServiceStatus.CONFIRMED}>
                        <Badge className="bg-green-100 text-green-800">Confirmed</Badge>
                      </SelectItem>
                      <SelectItem value={HomeServiceStatus.COMPLETED}>
                        <Badge className="bg-blue-100 text-blue-800">Completed</Badge>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                    <div>
                      <Label>Department</Label>
                      <Select value={selectedDepartmentId} onValueChange={setSelectedDepartmentId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select department" />
                        </SelectTrigger>
                        <SelectContent>
                          {departments.map(dept => (
                            <SelectItem key={dept.id} value={dept.id}>
                              {getName(dept.name)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Team Member</Label>
                      <Select value={selectedUserId} onValueChange={setSelectedUserId} disabled={!selectedDepartmentId}>
                        <SelectTrigger>
                          <SelectValue placeholder={selectedDepartmentId ? "Select member" : "Select department first"} />
                        </SelectTrigger>
                        <SelectContent>
                          {provider.map(user => (
                            <SelectItem key={user.id} value={user.id}>
                              {user?.name?.[currentLang]}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label>Priority</Label>
                      <Select value={selectedPriority} onValueChange={(v) => setSelectedPriority(v as any)}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="NORMAL">
                            <div className="flex items-center gap-2">
                              <div className="h-2 w-2 rounded-full bg-blue-500" />
                              Normal
                            </div>
                          </SelectItem>
                          <SelectItem value="URGENT">
                            <div className="flex items-center gap-2">
                              <AlertCircle className="h-4 w-4 text-red-500" />
                              <span className="text-red-700 font-medium">Urgent</span>
                            </div>
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
              </div>
            </div>
          )}

          <DialogFooter className="gap-3">
            <Button variant="outline" onClick={() => setEditDialogOpen(false)}>
              Cancel
            </Button>

            <Button
  onClick={async () => {
    if (!selectedBooking) return;

    const hasStatusChanged = newStatus !== selectedBooking.homeServiceStatus;
    const hasProviderChanged = selectedUserId && selectedUserId !== (selectedBooking.serviceProvider?.id || '');
    const hasPriorityChanged = selectedPriority !== (selectedBooking.priority || 'NORMAL');

    const shouldUpdateBooking =
      hasStatusChanged || hasProviderChanged || hasPriorityChanged;

    let apiSuccess = false;

    if (shouldUpdateBooking) {
      const result = await dispatch(
        editHomeServiceBooking({
          bookingId: selectedBooking.id,
          homeServiceStatus: hasStatusChanged ? newStatus : undefined,
          serviceProviderId: selectedUserId,
          priority: hasPriorityChanged ? selectedPriority : '',
        })
      );

      // if (editHomeServiceBooking.fulfilled.match(result)) {
      //   apiSuccess = true;
      //   toast.success('Booking updated successfully');
      // } else {
      //   toast.error('Failed to update booking');
      //   return; // don't close dialog on failure
      // }
    }

    if (selectedUserId && hasProviderChanged) {
      const user = departmentUsers.find(u => u.id === selectedUserId) ||
                   provider.find(p => p.id === selectedUserId);
      const userName = user
        ? 'name' in user
          ? user.name?.[currentLang] || 'Team Member'
          : `${getName(user.firstName)} ${getName(user.lastName)}`
        : 'Team Member';

      toast.success(
        <div>
          Booking assigned to <strong>{userName}</strong>
          <br />
          <small>Priority: <strong className={selectedPriority === 'URGENT' ? 'text-red-600' : 'text-blue-600'}>
            {selectedPriority}
          </strong></small>
        </div>
      );
    }

    if (apiSuccess || selectedUserId) {
      setEditDialogOpen(false);
      setSelectedBooking(null);
      setNewStatus(HomeServiceStatus.PENDING);
      setSelectedDepartmentId('');
      setSelectedUserId('');
      setSelectedPriority('NORMAL');
    } else {
      toast.info('No changes made');
    }
  }}
  disabled={loadingEdit}
  className="bg-emerald-600 hover:bg-emerald-700"
>
  {loadingEdit ? 'Saving...' : 'Save Changes'}
</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
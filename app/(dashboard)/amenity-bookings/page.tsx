'use client';

import { enumLabel } from '@/lib/format';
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
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Download, Clock, CheckCircle, Users,CalendarIcon } from 'lucide-react';
import {
  Dialog,
  DialogTrigger,
  DialogDescription,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import {
  listAmenityBookings,
  editAmenityBooking,
} from '@/redux/actions/domain/amenitiesBooking';
import { fetchAmenityBookingReport } from '@/redux/actions/domain/reportDownload';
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
import { format } from 'date-fns';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { listProperties } from '@/redux/actions/domain/property';
import { listAmenities } from '@/redux/actions/domain/amenities';

const ITEMS_PER_PAGE = 10;

export default function AmenityBookingsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { bookings, count, loading, actionLoading } = useSelector(
    (state: RootState) => state.amenityBooking || {}
  );

  const { loadingVisit: loadingReport } = useSelector(
    (state: RootState) => state.reportDownload || {}
  );

  const { buildings } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const { amenities } = useSelector(
    (state: RootState) => state.amenity || {}
  );

  const { properties } = useSelector(
    (state: RootState) => state.property || {}
  );

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [openStatusDialog, setOpenStatusDialog] = useState(false);
  const [newStatus, setNewStatus] = useState<'PENDING' | 'CONFIRMED' | 'COMPLETED'>('PENDING');

  const [reportFilters, setReportFilters] = useState({
    fromDate: '',
    toDate: '',
    propertyId: '',
    buildingId: '',
    homeServiceId: '',
    userId: '',
    amenityId: '',
    serviceProviderId: '',
    bookingStatus: 'ALL',
    homeServiceProductId: '',
    isCsv: false,
  });

  const [reportDialogOpen, setReportDialogOpen] = useState(false);
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));
  const [filterBuildingId, setFilterBuildingId] = useState<string>('');

  // A confirmed booking whose date has passed is treated as completed.
  const effectiveStatus = (b: any): string =>
    b.amenityStatus === 'CONFIRMED' && b.amenityDate && new Date(b.amenityDate).getTime() < Date.now()
      ? 'COMPLETED'
      : b.amenityStatus;
  const pendingCount = bookings.filter((b: any) => effectiveStatus(b) === 'PENDING').length;
  const confirmedCount = bookings.filter((b: any) => effectiveStatus(b) === 'CONFIRMED').length;
  const completedCount = bookings.filter((b: any) => effectiveStatus(b) === 'COMPLETED').length;

 const getName = (nameObj?: { en?: string; ar?: string } | string): string => {
    if (!nameObj) return '—';
    if (typeof nameObj === 'string') return nameObj;
    return currentLang === 'ar' && nameObj.ar ? nameObj.ar : nameObj.en || '—';
  };

  useEffect(() => {
    if (reportDialogOpen) {
      dispatch(listProperties({ limit: 20, offset: 0, buildingId: reportFilters.buildingId || undefined }));
    }
  }, [reportDialogOpen, reportFilters.buildingId, dispatch]);

  useEffect(() => {
    dispatch(listDomainBuildings({ limit: 20, offset: 0 }));
  }, [dispatch]);

  useEffect(() => {
    dispatch(listAmenities({ limit: 20, offset: 0, buildingId: reportFilters.buildingId || undefined }));
  }, [reportFilters.buildingId, dispatch]);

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

  const fetchBookings = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listAmenityBookings({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
          buildingId: filterBuildingId || undefined,
        })
      );
    },
    [dispatch, filterBuildingId]
  );

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchBookings(1, term);
    }, 600),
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

  const handleDownloadReport = async () => {
    const params: any = {
      fromDate: reportFilters.fromDate || undefined,
      toDate: reportFilters.toDate || undefined,
      isCsv: reportFilters.isCsv,
      propertyId: reportFilters.propertyId || undefined,
      buildingId: reportFilters.buildingId || undefined,
      amenityId: reportFilters.amenityId || undefined,
      homeServiceId: reportFilters.homeServiceId || undefined,
      userId: reportFilters.userId || undefined,
      serviceProviderId: reportFilters.serviceProviderId || undefined,
      bookingStatus: reportFilters.bookingStatus === 'ALL' ? undefined : reportFilters.bookingStatus,
      homeServiceProductId: reportFilters.homeServiceProductId || undefined,
    };

    const result = await dispatch(fetchAmenityBookingReport(params));

    if (fetchAmenityBookingReport.fulfilled.match(result)) {
      toast.success('Amenity booking report downloaded successfully');
      setReportDialogOpen(false);
    } else {
      const errorMessage =
        typeof result.payload === 'string'
          ? result.payload
          : (result.payload as any)?.message || 'Failed to download report';
      toast.error(errorMessage);
    }
  };

  const handleStatusChange = async () => {
    if (!selectedBooking) return;

    const result = await dispatch(
      editAmenityBooking({
        bookingId: selectedBooking.id,
        amenityStatus: newStatus,
      })
    );

    if (editAmenityBooking.fulfilled.match(result)) {
      toast.success(`Booking status updated to ${newStatus}`);
      setOpenStatusDialog(false);
      setSelectedBooking(null);
    }
  };

  const openStatusModal = (booking: any) => {
    setSelectedBooking(booking);
    setNewStatus(booking.amenityStatus);
    setOpenStatusDialog(true);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'CONFIRMED':
        return <Badge className="bg-green-100 text-green-800">Confirmed</Badge>;
      case 'COMPLETED':
        return <Badge className="bg-blue-100 text-blue-800">Completed</Badge>;
      case 'PENDING':
      default:
        return <Badge variant="secondary">Pending</Badge>;
    }
  };

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), 'dd MMM yyyy • hh:mm a');
    } catch {
      return 'Invalid Date';
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Bookings</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : count}
              </span>
            </div>
            {/* <div className="p-2.5 rounded-xl bg-indigo-100">
              <Calendar className="h-6 w-6 text-indigo-700" />
            </div> */}
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : pendingCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-100">
              <Clock className="h-6 w-6 text-amber-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Confirmed</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : confirmedCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-green-100">
              <CheckCircle className="h-6 w-6 text-green-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Completed</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : completedCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-100">
              <Users className="h-6 w-6 text-blue-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Amenity Bookings</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search bookings..."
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

              <Dialog open={reportDialogOpen} onOpenChange={setReportDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="gap-2 whitespace-nowrap">
                    <Download className="h-4 w-4" />
                    Download Report
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Download Visit Report</DialogTitle>
                    <DialogDescription>
                      Apply filters to generate a customized visit report. All fields are optional.
                    </DialogDescription>
                  </DialogHeader>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 py-4">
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
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {reportFilters.fromDate ? format(new Date(reportFilters.fromDate), 'PPP') : 'Pick date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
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

                    {/* To Date */}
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
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {reportFilters.toDate ? format(new Date(reportFilters.toDate), 'PPP') : 'Pick date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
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
                      <Label>Booking Status</Label>
                      <Select
                        value={reportFilters.bookingStatus}
                        onValueChange={(value) =>
                          setReportFilters((prev) => ({ ...prev, bookingStatus: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">All Statuses</SelectItem>
                          <SelectItem value="PENDING">Pending</SelectItem>
                          <SelectItem value="COMPLETED">Completed</SelectItem>
                          <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                        </SelectContent>
                      </Select>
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
                        {buildings.map((b)=>(
                            <SelectItem value={b.id} key={b.id}>{getName(b?.name)}</SelectItem>
                          ))}
                          </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>Property</Label>
                      <Select
                        value={reportFilters.propertyId}
                        onValueChange={(value) =>
                          setReportFilters((prev) => ({ ...prev, propertyId: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="All properties" />
                        </SelectTrigger>
                          <SelectContent>
                        {properties.map((p)=>(
                            <SelectItem value={p.id} key={p.id}>{getName(p?.name)}</SelectItem>
                          ))}
                          </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Amenity</Label>
                      <Select
                        value={reportFilters.amenityId}
                        onValueChange={(value) =>
                          setReportFilters((prev) => ({ ...prev, amenityId: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="All properties" />
                        </SelectTrigger>
                          <SelectContent>
                        {amenities.map((a)=>(
                            <SelectItem value={a.id} key={a.id}>{getName(a?.name?.[currentLang])}</SelectItem>
                          ))}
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
                      disabled={loadingReport}
                      className="gap-2"
                    >
                      {loadingReport ? (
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
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead>User</TableHead>
                  <TableHead>Booking Date</TableHead>
                  <TableHead>Amenity</TableHead>
                  <TableHead>Building</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : bookings.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No amenity bookings found
                    </TableCell>
                  </TableRow>
                ) : (
                  bookings.map((booking: any) => (
                    <TableRow key={booking.id}>
                      <TableCell className="font-medium">
                        {`${booking.user?.firstName?.[currentLang] || ''} ${booking.user?.lastName?.[currentLang] || ''}`}
                      </TableCell>
                      <TableCell className="font-medium">
                        <div className="text-sm">
                          {formatDate(booking.amenityDate)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Created: {format(new Date(booking.createdAt), 'dd MMM yyyy')}
                        </div>
                      </TableCell>
                      <TableCell className="font-medium">
                        {booking.amenity?.name?.[currentLang] || booking.amenity?.name?.en || 'N/A'}
                      </TableCell>
                      <TableCell>
                        {booking.building?.name?.[currentLang] || booking.building?.name?.en}
                      </TableCell>
                      <TableCell>{getStatusBadge(effectiveStatus(booking))}</TableCell>
                      <TableCell>
                        <Badge variant={booking.paymentStatus === 'PAID' ? 'default' : 'secondary'}>
                          {enumLabel(booking.paymentStatus)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          onClick={() => openStatusModal(booking)}
                          disabled={actionLoading}
                          className="bg-emerald-600 hover:bg-emerald-700"
                        >
                          Update Status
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

      <Dialog open={openStatusDialog} onOpenChange={setOpenStatusDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Booking Status</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="text-sm text-muted-foreground">
              <strong>Amenity:</strong>{' '}
              {selectedBooking?.amenity?.name?.[currentLang] || selectedBooking?.amenity?.name?.en}
              <br />
              <strong>Date:</strong> {selectedBooking && formatDate(selectedBooking.amenityDate)}
              <br />
              <strong>Guests:</strong> {selectedBooking?.guests}
            </div>

            <div className="space-y-2">
              <Label>New Status</Label>
              <Select value={newStatus} onValueChange={(v: any) => setNewStatus(v)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenStatusDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleStatusChange} disabled={actionLoading}>
              {actionLoading ? 'Updating...' : 'Update Status'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
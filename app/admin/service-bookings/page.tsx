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
import { Search, Calendar, Clock, CheckCircle2, Users } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  listHomeServiceBookings,
  editHomeServiceBooking,
  HomeServiceStatus,
  type BookingRow,
} from '@/redux/actions/domain/serviceBookings';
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

  const currentLang = useSelector(
    (state: RootState) => (state.language?.code || 'en') as 'en' | 'ar'
  );

  const bookings: BookingRow[] = list?.rows || [];
  const count = list?.count || 0;
  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [openStatusDialog, setOpenStatusDialog] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<BookingRow | null>(null);
  const [newStatus, setNewStatus] = useState<HomeServiceStatus>(HomeServiceStatus.PENDING);

  // Stats
  const pendingCount = bookings.filter(b => b.homeServiceStatus === HomeServiceStatus.PENDING).length;
  const confirmedCount = bookings.filter(b => b.homeServiceStatus === HomeServiceStatus.CONFIRMED).length;
  const completedCount = bookings.filter(b => b.homeServiceStatus === HomeServiceStatus.COMPLETED).length;

  // Fetch bookings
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

  // Error & success toasts
  useEffect(() => {
    if (errorList) toast.error(errorList);
    if (errorEdit) {
      toast.error(errorEdit);
    }
    if (editedBooking) {
      toast.success(`Booking status updated to ${editedBooking.homeServiceStatus}`);
    }
  }, [errorList, errorEdit, editedBooking, dispatch]);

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
      })
    );

    if (editHomeServiceBooking.fulfilled.match(result)) {
      setOpenStatusDialog(false);
      setSelectedBooking(null);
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

  return (
    <div className="space-y-8 p-6">
      {/* Stats Cards */}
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
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold">Home Service Bookings</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search bookings..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 w-64"
              />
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
                      <TableCell className="text-right"><Skeleton className="h-8 w-24 ml-auto" /></TableCell>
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
                        <div>{formatDate(booking.bookingDate)}</div>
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
                        {getName(booking.homeServiceProduct.name)}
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
                          onClick={() => openStatusModal(booking)}
                          disabled={loadingEdit}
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

      {/* Status Update Dialog */}
      <Dialog open={openStatusDialog} onOpenChange={setOpenStatusDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Booking Status</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="text-sm text-muted-foreground space-y-1">
              <div><strong>Customer:</strong> {selectedBooking && `${getName(selectedBooking.user.firstName)} ${getName(selectedBooking.user.lastName)}`}</div>
              <div><strong>Service:</strong> {selectedBooking && getName(selectedBooking.homeService.title)}</div>
              <div><strong>Product:</strong> {selectedBooking && getName(selectedBooking.homeServiceProduct.name)}</div>
              <div><strong>Date:</strong> {selectedBooking && formatDate(selectedBooking.bookingDate)}</div>
            </div>

            <div className="space-y-2">
              <Label>New Status</Label>
              <Select
                value={newStatus}
                onValueChange={(v) => setNewStatus(v as HomeServiceStatus)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={HomeServiceStatus.PENDING}>Pending</SelectItem>
                  <SelectItem value={HomeServiceStatus.CONFIRMED}>Confirmed</SelectItem>
                  <SelectItem value={HomeServiceStatus.COMPLETED}>Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenStatusDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleStatusUpdate} disabled={loadingEdit}>
              {loadingEdit ? 'Updating...' : 'Update Status'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
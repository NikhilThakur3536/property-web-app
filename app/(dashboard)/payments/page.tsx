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
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, CreditCard, User } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';
import { AppDispatch, RootState } from '@/redux/store';
import { listPayments } from '@/redux/actions/domain/payment';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';

const ITEMS_PER_PAGE = 10;

export default function PaymentsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { payments, totalCount, loading } = useSelector(
    (state: RootState) => state.payment
  );

  const { buildings, loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const currentLang = useSelector((state: RootState) => (state.language.code || 'en') as 'en' | 'ar');

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));

  const completedCount = payments.filter(p => p.paymentStatus === 'COMPLETED').length;
  const pendingCount = payments.filter(p => p.paymentStatus === 'PENDING').length;

  const searchTermRef = useRef(searchTerm);
  searchTermRef.current = searchTerm;

  const pageRef = useRef(page);
  pageRef.current = page;

  useEffect(()=>{
      dispatch(listDomainBuildings({limit:20,offset:0}))
  },[dispatch])

  const fetchPayments = useCallback(() => {
    dispatch(
      listPayments({
        limit: ITEMS_PER_PAGE,
        offset: (pageRef.current - 1) * ITEMS_PER_PAGE,
        searchKey: searchTermRef.current.trim() || undefined,
        type: selectedType === 'ALL' ? undefined : selectedType,
        paymentStatus: selectedStatus === 'ALL' ? undefined : selectedStatus,
        buildingId:filterBuildingId || undefined
      })
    );
  }, [dispatch, selectedType, selectedStatus,filterBuildingId]);

  // Properly memoized debounced function
  const debouncedFetch = useRef(
    debounce(() => {
      setPage(1);
      pageRef.current = 1;
      fetchPayments();
    }, 600)
  ).current;

  // Search input handler
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    if (value.trim()) {
      debouncedFetch();
    } else {
      debouncedFetch.cancel();
      setPage(1);
      pageRef.current = 1;
      fetchPayments();
    }
  };

  // Trigger fetch on page/filter change
  useEffect(() => {
    fetchPayments();
  }, [page, selectedType, selectedStatus, fetchPayments]);

  // Cancel debounce on unmount
  useEffect(() => {
    return () => {
      debouncedFetch.cancel();
    };
  }, [debouncedFetch]);

  const getUserName = (payment: any) => {
    if (!payment.user) return '—';
    const first = currentLang === 'ar' ? payment.user.firstName.ar : payment.user.firstName.en;
    const last = currentLang === 'ar' ? payment.user.lastName.ar : payment.user.lastName.en;
    return `${first || ''} ${last || ''}`.trim() || payment.user.email;
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(currentLang === 'ar' ? 'ar-EG' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // Different badge styles per payment type
  const getTypeBadgeVariant = (type: string): string => {
    switch (type) {
      case 'HOME_SERVICE':
        return 'bg-purple-100 text-purple-800 hover:bg-purple-200';
      case 'AMENITY':
        return 'bg-blue-100 text-blue-800 hover:bg-blue-200';
      case 'MAINTENANCE':
        return 'bg-orange-100 text-orange-800 hover:bg-orange-200';
      case 'RENT':
        return 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200';
      default:
        return 'bg-gray-100 text-gray-800 hover:bg-gray-200';
    }
  };

  const getStatusVariant = (status: string): string => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-green-100 text-green-800';
      case 'PENDING':
        return 'bg-yellow-100 text-yellow-800';
      case 'FAILED':
        return 'bg-red-100 text-red-800';
      case 'REFUNDED':
        return 'bg-indigo-100 text-indigo-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      HOME_SERVICE: 'Home Service',
      AMENITY: 'Amenity Booking',
      MAINTENANCE: 'Maintenance',
      RENT: 'Rent Payment',
    };
    return labels[type] || type;
  };

  return (
    <div className="space-y-8 p-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Payments</span>
              <span className="text-3xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : totalCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-indigo-100">
              <CreditCard className="h-7 w-7 text-indigo-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Completed</span>
              <span className="text-3xl font-bold text-green-600">
                {loading ? <Skeleton className="h-10 w-20" /> : completedCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-green-100">
              <CreditCard className="h-7 w-7 text-green-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="text-3xl font-bold text-amber-600">
                {loading ? <Skeleton className="h-10 w-20" /> : pendingCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-amber-100">
              <CreditCard className="h-7 w-7 text-amber-700" />
            </div>
          </CardContent>
        </Card>

        {/* <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Revenue</span>
              <span className="text-3xl font-bold">
                {loading ? (
                  <Skeleton className="h-10 w-32" />
                ) : (
                  `AED ${payments
                    .filter(p => p.paymentStatus === 'COMPLETED')
                    .reduce((sum, p) => sum + parseFloat(p.amount), 0)
                    .toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                )}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-emerald-100">
              <CreditCard className="h-7 w-7 text-emerald-700" />
            </div>
          </CardContent>
        </Card> */}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="text-2xl font-bold">Payments History</CardTitle>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by invoice, user, email..."
                  value={searchTerm}
                  onChange={handleSearchChange}
                  className="pl-10 w-64"
                />
              </div>

              <Select value={filterBuildingId} onValueChange={(val) => setFilterBuildingId(val === 'all' ? '' : val)}>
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

              <Select value={selectedType} onValueChange={(val) => { setSelectedType(val); setPage(1); }}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="All Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Types</SelectItem>
                  <SelectItem value="HOME_SERVICE">Home Service</SelectItem>
                  <SelectItem value="AMENITY">Amenity Booking</SelectItem>
                  <SelectItem value="MAINTENANCE">Maintenance</SelectItem>
                  <SelectItem value="RENT">Rent Payment</SelectItem>
                </SelectContent>
              </Select>

              <Select value={selectedStatus} onValueChange={(val) => { setSelectedStatus(val); setPage(1); }}>
                <SelectTrigger className="w-44">
                  <SelectValue placeholder="All Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All Status</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="FAILED">Failed</SelectItem>
                  <SelectItem value="REFUNDED">Refunded</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Event Type</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Building</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-28" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-36" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 rounded-full" /></TableCell>
                    </TableRow>
                  ))
                ) : payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground text-lg">
                      No payments found
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-medium truncate max-w-12">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-blue-600 hover:underline cursor-help ">
                                {payment.invoiceNumber}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Ref: {payment.refNumber}</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </TableCell>

                      <TableCell>
                        <Badge className={getTypeBadgeVariant(payment.type)}>
                          {getTypeLabel(payment.type)}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center gap-2">
                          <User className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{getUserName(payment)}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{payment?.building?.name?.[currentLang]}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{payment?.property?.name?.[currentLang]}</span>
                        </div>
                      </TableCell>


                      <TableCell className="font-semibold text-emerald-600">
                        AED {parseFloat(payment.amount).toFixed(2)}
                      </TableCell>

                      <TableCell className="text-sm text-muted-foreground">
                        {formatDate(payment.paymentDate)}
                      </TableCell>

                      <TableCell>
                        <Badge className={getStatusVariant(payment.paymentStatus)}>
                          {payment.paymentStatus}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="mt-6 flex justify-center">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => { e.preventDefault(); if (page > 1) setPage(p => p - 1); }}
                      className={page === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>

                  {Array.from({ length: Math.min(7, totalPages) }, (_, i) => {
                    const pageNum = totalPages <= 7 ? i + 1 : page <= 4 ? i + 1 : page >= totalPages - 3 ? totalPages - 6 + i : page - 3 + i;
                    if (pageNum < 1 || pageNum > totalPages) return null;

                    return (
                      <PaginationItem key={pageNum}>
                        <PaginationLink
                          href="#"
                          isActive={pageNum === page}
                          onClick={(e) => { e.preventDefault(); setPage(pageNum); }}
                        >
                          {pageNum}
                        </PaginationLink>
                      </PaginationItem>
                    );
                  })}

                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => { e.preventDefault(); if (page < totalPages) setPage(p => p + 1); }}
                      className={page === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
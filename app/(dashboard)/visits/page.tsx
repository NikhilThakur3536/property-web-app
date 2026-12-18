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
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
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
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Calendar } from '@/components/ui/calendar';
import { CalendarIcon, Search, CheckCircle, XCircle, Download } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';
import { AppDispatch, RootState } from '@/redux/store';
import { listVisits, editVisitStatus } from '@/redux/actions/domain/visit';
import { fetchVisitReport } from '@/redux/actions/domain/reportDownload';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { listProperties } from '@/redux/actions/domain/property';
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationLink,
  PaginationPrevious,
  PaginationNext,
} from '@/components/ui/pagination';

const ITEMS_PER_PAGE = 10;

export default function VisitsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { visits, count, loading, actionLoading, error } = useSelector(
    (state: RootState) => state.visit || {}
  );

  const { buildings, loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const { properties, loading: propLoading } = useSelector(
    (state: RootState) => state.property 
  );


  const { loadingVisit: loadingReport } = useSelector(
    (state: RootState) => state.reportDownload || {}
  );

  const currentLang = useSelector(
    (state: RootState) => (state.language?.code || 'en') as 'en' | 'ar'
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const [filters, setFilters] = useState({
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

  const [dialogOpen, setDialogOpen] = useState(false);

  const totalPages = Math.max(1, Math.ceil(count / ITEMS_PER_PAGE));

  useEffect(() => {
    const to = new Date();
    const from = new Date();
    from.setDate(to.getDate() - 30);

    setFilters((prev) => ({
      ...prev,
      fromDate: format(from, 'yyyy-MM-dd'),
      toDate: format(to, 'yyyy-MM-dd'),
    }));
  }, []);

  useEffect(()=>{
      if(dialogOpen){
        dispatch(listDomainBuildings({limit:20,offset:0}))
        dispatch(listProperties({limit:20,offset:0}))
      }
  },[dialogOpen])

  const fetchVisits = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listVisits({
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
      fetchVisits(1, term);
    }, 500),
    [fetchVisits]
  );

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchVisits(page);
    }

    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchVisits]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

  const handleStatusChange = async (visitId: string, status: 'APPROVED' | 'REJECTED') => {
    const result = await dispatch(editVisitStatus({ visitId, approvalStatus: status }));

    if (editVisitStatus.fulfilled.match(result)) {
      toast.success(`Visit ${status.toLowerCase()}d successfully`);
    } else {
      toast.error(result.payload || 'Failed to update visit status');
    }
  };

  const handleDownloadVisitReport = async () => {
    const params: any = {
      fromDate: filters.fromDate || undefined,
      toDate: filters.toDate || undefined,
      isCsv: filters.isCsv,
      propertyId: filters.propertyId || undefined,
      buildingId: filters.buildingId || undefined,
      homeServiceId: filters.homeServiceId || undefined,
      userId: filters.userId || undefined,
      serviceProviderId: filters.serviceProviderId || undefined,
      bookingStatus: filters.bookingStatus === 'ALL' ? undefined : filters.bookingStatus,
      homeServiceProductId: filters.homeServiceProductId || undefined,
    };

    const result = await dispatch(fetchVisitReport(params));

    if (fetchVisitReport.fulfilled.match(result)) {
      toast.success('Visit report downloaded successfully');
      setDialogOpen(false);
    } else {
      const errorMessage =
        typeof result.payload === 'string'
          ? result.payload
          : (result.payload as any)?.message || 'Failed to download visit report';
      toast.error(errorMessage);
    }
  };

  const getName = (nameObj?: { en?: string; ar?: string } | string): string => {
    if (!nameObj) return '—';
    if (typeof nameObj === 'string') return nameObj;
    return currentLang === 'ar' && nameObj.ar ? nameObj.ar : nameObj.en || '—';
  };


  const getApprovalBadgeVariant = (status: string) => {
    switch (status) {
      case 'APPROVED':
        return 'default';
      case 'REJECTED':
        return 'destructive';
      case 'PENDING':
      default:
        return 'secondary';
    }
  };

  // Server status can be stale; a visit dated in the past is never "upcoming".
  const getEventStatus = (visit: any): string =>
    visit.eventStatus === 'UPCOMING' && visit.date && new Date(visit.date).getTime() < Date.now()
      ? 'PREVIOUS'
      : visit.eventStatus;

  const getEventBadgeVariant = (status: string) => {
    switch (status) {
      case 'UPCOMING':
        return 'outline';
      case 'ONGOING':
        return 'default';
      case 'PREVIOUS':
        return 'secondary';
      default:
        return 'secondary';
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm text-muted-foreground">Total Visits</p>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-9 w-20" /> : count ?? 0}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm text-muted-foreground">Pending</p>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-9 w-20" /> : visits?.filter(v => v.approvalStatus === 'PENDING').length ?? 0}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm text-muted-foreground">Approved</p>
              <span className="text-2xl font-bold text-green-600">
                {loading ? <Skeleton className="h-9 w-20" /> : visits?.filter(v => v.approvalStatus === 'APPROVED').length ?? 0}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-sm text-muted-foreground">Rejected</p>
              <span className="text-2xl font-bold text-red-600">
                {loading ? <Skeleton className="h-9 w-20" /> : visits?.filter(v => v.approvalStatus === 'REJECTED').length ?? 0}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="text-lg font-semibold">Visitor Logs</CardTitle>

            <div className="flex items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search visitors, buildings..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-80"
                />
              </div>

              <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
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
                    {/* From Date */}
                    <div className="space-y-2">
                      <Label>Date From</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !filters.fromDate && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {filters.fromDate ? format(new Date(filters.fromDate), 'PPP') : 'Pick date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={filters.fromDate ? new Date(filters.fromDate) : undefined}
                            onSelect={(date: any) =>
                              setFilters((prev) => ({
                                ...prev,
                                fromDate: date ? format(date, 'yyyy-MM-dd') : '',
                              }))
                            }
                            initialFocus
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
                              !filters.toDate && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {filters.toDate ? format(new Date(filters.toDate), 'PPP') : 'Pick date'}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={filters.toDate ? new Date(filters.toDate) : undefined}
                            onSelect={(date: any) =>
                              setFilters((prev) => ({
                                ...prev,
                                toDate: date ? format(date, 'yyyy-MM-dd') : '',
                              }))
                            }
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    {/* Booking Status */}
                    <div className="space-y-2">
                      <Label>Booking Status</Label>
                      <Select
                        value={filters.bookingStatus}
                        onValueChange={(value) =>
                          setFilters((prev) => ({ ...prev, bookingStatus: value }))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="All statuses" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="ALL">All Statuses</SelectItem>
                          <SelectItem value="PENDING">Pending</SelectItem>
                          <SelectItem value="APPROVED">Approved</SelectItem>
                          <SelectItem value="REJECTED">Rejected</SelectItem>
                          <SelectItem value="COMPLETED">Completed</SelectItem>
                          <SelectItem value="CANCELLED">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Property */}
                    <div className="space-y-2">
                      <Label>Property</Label>
                      <Select
                        value={filters.propertyId}
                        onValueChange={(value) =>
                          setFilters((prev) => ({ ...prev, propertyId: value }))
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

                    {/* Building */}
                    <div className="space-y-2">
                      <Label>Building</Label>
                      <Select
                        value={filters.buildingId}
                        onValueChange={(value) =>
                          setFilters((prev) => ({ ...prev, buildingId: value }))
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
                      <Label>Export Format</Label>
                      <Select
                        value={filters.isCsv ? 'csv' : 'pdf'}
                        onValueChange={(v) => setFilters(prev => ({ ...prev, isCsv: v === 'csv' }))}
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
                    <Button variant="outline" onClick={() => setDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      onClick={handleDownloadVisitReport}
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
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead>Visitor</TableHead>
                  <TableHead>Mobile</TableHead>
                  <TableHead>Property</TableHead>
                  <TableHead>Purpose</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Guests</TableHead>
                  <TableHead>Approval</TableHead>
                  <TableHead>Event</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 8 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 9 }).map((_, j) => (
                        <TableCell key={j}>
                          <Skeleton className="h-4 w-full" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : !visits || visits.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      No visits found
                    </TableCell>
                  </TableRow>
                ) : (
                  visits.map((visit) => (
                    <TableRow key={visit.id}>
                      <TableCell className="font-medium">
                        {getName(visit.visiterName)}
                      </TableCell>
                      <TableCell>{visit.visitorMobileNumber || '—'}</TableCell>
                      <TableCell>
                        <div>
                          <div>{getName(visit.building?.name)}</div>
                          <div className="text-xs text-muted-foreground">
                            {getName(visit.buildingTower?.name)}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{getName(visit.visitPurpose?.name) || '—'}</TableCell>
                      <TableCell>
                        {new Date(visit.date).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </TableCell>
                      <TableCell>{visit.noOfAccompanyingPersons ?? 0}</TableCell>
                      <TableCell>
                        <Badge variant={getApprovalBadgeVariant(visit.approvalStatus)}>
                          {visit.approvalStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={getEventBadgeVariant(getEventStatus(visit))}>
                          {getEventStatus(visit)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {visit.approvalStatus === 'PENDING' ? (
                          <div className="flex justify-end gap-2">
                            <Button
                              size="sm"
                              disabled={actionLoading}
                              onClick={() => handleStatusChange(visit.id, 'APPROVED')}
                              className="gap-1"
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              Approve
                            </Button>

                            <Button
                              size="sm"
                              variant="destructive"
                              disabled={actionLoading}
                              onClick={() => handleStatusChange(visit.id, 'REJECTED')}
                              className="gap-1"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Reject
                            </Button>
                          </div>
                        ) : (
                          <div className="flex justify-end">
                            <span className="text-xs px-2 py-1 rounded-full bg-gray-200 text-gray-700 font-medium">
                              No action required
                            </span>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          {!loading && totalPages > 1 && (
            <div className="mt-4 flex justify-center">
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

                  {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                    let pageNum: number;
                    if (totalPages <= 7) {
                      pageNum = i + 1;
                    } else if (page <= 4) {
                      pageNum = i + 1;
                    } else if (page >= totalPages - 3) {
                      pageNum = totalPages - 6 + i;
                    } else {
                      pageNum = page - 3 + i;
                    }

                    return pageNum >= 1 && pageNum <= totalPages ? (
                      <PaginationItem key={pageNum}>
                        <PaginationLink
                          href="#"
                          isActive={pageNum === page}
                          onClick={(e) => {
                            e.preventDefault();
                            setPage(pageNum);
                          }}
                        >
                          {pageNum}
                        </PaginationLink>
                      </PaginationItem>
                    ) : null;
                  })}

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
          )}
        </CardContent>
      </Card>
    </div>
  );
}
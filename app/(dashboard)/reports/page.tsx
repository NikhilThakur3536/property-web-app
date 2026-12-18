'use client';

import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { debounce } from 'lodash';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Calendar as CalendarComponent } from '@/components/ui/calendar';
import { Popover,PopoverTrigger,PopoverContent } from '@/components/ui/popover';
import { fetchReport } from '@/redux/actions/domain/reportDownload';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Download, Calendar, AlertTriangle, Clock, CheckCircle2, XCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
  DialogDescription
} from '@/components/ui/dialog';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import {
  listReports,
  editReportStatus,
  type Report,
} from '@/redux/actions/domain/report';
import { AppDispatch, RootState } from '@/redux/store';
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

type ReportStatus = 'PENDING' | 'IN PROGRESS' | 'COMPLETED' | 'CANCELLED';

export default function ReportsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { reports, total, loading, error } = useSelector((state: RootState) => state.report);

  const currentLang = useSelector(
    (state: RootState) => (state.language?.code || 'en') as 'en' | 'ar'
  );

  const { buildings, loading: buildingsLoading } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const { loadingReport: loadingReport } = useSelector(
    (state: RootState) => state.reportDownload || {}
  );

  const { properties, loading: propLoading } = useSelector(
    (state: RootState) => state.property 
  );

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


  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [openStatusDialog, setOpenStatusDialog] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [newStatus, setNewStatus] = useState<ReportStatus>('PENDING');

  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));
  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const pendingCount = reports.filter(r => r.reportStatus === 'PENDING').length;
  const inProgressCount = reports.filter(r => r.reportStatus === 'IN PROGRESS').length;
  const completedCount = reports.filter(r => r.reportStatus === 'COMPLETED').length;
  const cancelledCount = reports.filter(r => r.reportStatus === 'CANCELLED').length;

  const fetchReports = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listReports({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          searchKey: search?.trim() || undefined,
          buildingId: filterBuildingId || undefined,
        })
      );
    },
    [dispatch,filterBuildingId]
  );

  useEffect(()=>{
    if(reportDialogOpen){
      dispatch(listProperties({limit:20,offset:0,buildingId:reportFilters.buildingId}))
    }
  },[reportFilters.buildingId,dispatch])

  useEffect(()=>{
      dispatch(listDomainBuildings({limit:20,offset:0}))
    },[dispatch])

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

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchReports(1, term);
    }, 500),
    [fetchReports]
  );

  const handleDownloadReport = async () => {
      const params: any = {
        fromDate: reportFilters.fromDate || undefined,
        toDate: reportFilters.toDate || undefined,
        isCsv: reportFilters.isCsv,
        propertyId: reportFilters.propertyId || undefined,
        buildingId: reportFilters.buildingId || undefined,
        homeServiceId: reportFilters.homeServiceId || undefined,
        userId: reportFilters.userId || undefined,
        serviceProviderId: reportFilters.serviceProviderId || undefined,
        bookingStatus: reportFilters.bookingStatus === 'ALL' ? undefined : reportFilters.bookingStatus,
        homeServiceProductId: reportFilters.homeServiceProductId || undefined,
      };
  
      const result = await dispatch(fetchReport(params));
  
      if (fetchReport.fulfilled.match(result)) {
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

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchReports(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchReports]);

  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error, dispatch]);

  const openStatusModal = (report: Report) => {
    setSelectedReport(report);
    setNewStatus(report.reportStatus);
    setOpenStatusDialog(true);
  };

  const handleStatusUpdate = async () => {
    if (!selectedReport) return;

    const result = await dispatch(
      editReportStatus({
        reportId: selectedReport.id,
        reportStatus: newStatus,
      })
    );

    if (editReportStatus.fulfilled.match(result)) {
      toast.success(`Report status updated to ${newStatus}`);
      setOpenStatusDialog(false);
      setSelectedReport(null);
    }
  };

  const getStatusBadge = (status: ReportStatus) => {
    switch (status) {
      case 'PENDING':
        return <Badge variant="secondary">Pending</Badge>;
      case 'IN PROGRESS':
        return <Badge className="bg-orange-100 text-orange-800">In Progress</Badge>;
      case 'COMPLETED':
        return <Badge className="bg-green-100 text-green-800">Completed</Badge>;
      case 'CANCELLED':
        return <Badge className="bg-red-100 text-red-800">Cancelled</Badge>;
      default:
        return null;
    }
  };

  const getPriorityBadge = (priority?: { name: { en: string; ar: string } }) => {
    if (!priority) return <Badge variant="outline">—</Badge>;
    const name = currentLang === 'ar' ? priority.name.ar : priority.name.en;
    return <Badge variant="outline">{name}</Badge>;
  };

  const getName = (obj?: { en?: string; ar?: string } | null): string => {
    if (!obj) return '—';
    return currentLang === 'ar' && obj.ar ? obj.ar : obj.en || '—';
  };

  const formatDate = (date: string) => {
    try {
      return format(new Date(date), 'dd MMM yyyy • hh:mm a');
    } catch {
      return 'Invalid Date';
    }
  };

  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Reports</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : total}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-purple-100">
              <AlertTriangle className="h-6 w-6 text-purple-700" />
            </div>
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
              <span className="text-sm text-muted-foreground">In Progress</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : inProgressCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-orange-100">
              <AlertTriangle className="h-6 w-6 text-orange-700" />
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
            <div className="p-2.5 rounded-xl bg-green-100">
              <CheckCircle2 className="h-6 w-6 text-green-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Cancelled</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : cancelledCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-red-100">
              <XCircle className="h-6 w-6 text-red-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Community Reports</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search reports..."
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
                        <DialogTitle>Download Home Service Booking Report</DialogTitle>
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
                              <SelectItem value="CONFIRMED">Confirmed</SelectItem>
                              <SelectItem value="COMPLETED">Completed</SelectItem>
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
                              {properties?.map((p)=>(<SelectItem value={p.id} key={p.id}>{p?.name?.[currentLang]}</SelectItem>))}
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
                              {buildings.map((b)=>(<SelectItem value={b.id} key={b.id}>{b?.name?.[currentLang]}</SelectItem>))}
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
                  <TableHead>Report Date</TableHead>
                  <TableHead>Reporter</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-28 rounded-full" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-28 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : reports.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No reports found
                    </TableCell>
                  </TableRow>
                ) : (
                  reports.map((report) => (
                    <TableRow key={report.id}>
                      <TableCell className="font-medium">
                        <div>{formatDate(report.createdAt)}</div>
                        <div className="text-xs text-muted-foreground">
                          ID: {report.id.slice(0, 8)}
                        </div>
                      </TableCell>
                      <TableCell>
                        {report.isAnonymous
                          ? 'Anonymous'
                          : `${getName(report.user?.firstName)} ${getName(report.user?.lastName)}`}
                      </TableCell>
                      <TableCell className="font-medium">
                        {getName(report.title)}
                      </TableCell>
                      <TableCell>
                        {report.reportCategory ? getName(report.reportCategory.name) : '—'}
                      </TableCell>
                      <TableCell>
                        {getPriorityBadge(report.reportPriority)}
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(report.reportStatus)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          onClick={() => openStatusModal(report)}
                          disabled={loading}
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

      <Dialog open={openStatusDialog} onOpenChange={setOpenStatusDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Report Status</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="text-sm text-muted-foreground space-y-1">
              <div><strong>Title:</strong> {selectedReport && getName(selectedReport.title)}</div>
              <div><strong>Reporter:</strong> {selectedReport && (selectedReport.isAnonymous ? 'Anonymous' : `${getName(selectedReport.user?.firstName)} ${getName(selectedReport.user?.lastName)}`)}</div>
              <div><strong>Category:</strong> {selectedReport && (selectedReport.reportCategory ? getName(selectedReport.reportCategory.name) : '—')}</div>
              <div><strong>Submitted:</strong> {selectedReport && formatDate(selectedReport.createdAt)}</div>
            </div>

            <div className="space-y-2">
              <Label>New Status</Label>
              <Select value={newStatus} onValueChange={(v) => setNewStatus(v as ReportStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">Pending</SelectItem>
                  <SelectItem value="IN PROGRESS">In Progress</SelectItem>
                  <SelectItem value="COMPLETED">Completed</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpenStatusDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleStatusUpdate} disabled={loading}>
              {loading ? 'Updating...' : 'Update Status'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
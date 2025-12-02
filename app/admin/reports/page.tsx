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
import { Search, AlertTriangle, Clock, CheckCircle2, XCircle } from 'lucide-react';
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
  listReports,
  editReportStatus,
  type Report,
} from '@/redux/actions/domain/report';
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

type ReportStatus = 'PENDING' | 'IN PROGRESS' | 'COMPLETED' | 'CANCELLED';

export default function ReportsTable() {
  const dispatch = useDispatch<AppDispatch>();

  // Fixed: Proper selector destructuring
  const { reports, total, loading, error } = useSelector((state: RootState) => state.report);

  const currentLang = useSelector(
    (state: RootState) => (state.language?.code || 'en') as 'en' | 'ar'
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);
  const [openStatusDialog, setOpenStatusDialog] = useState(false);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [newStatus, setNewStatus] = useState<ReportStatus>('PENDING');

  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));

  // Stats
  const pendingCount = reports.filter(r => r.reportStatus === 'PENDING').length;
  const inProgressCount = reports.filter(r => r.reportStatus === 'IN PROGRESS').length;
  const completedCount = reports.filter(r => r.reportStatus === 'COMPLETED').length;
  const cancelledCount = reports.filter(r => r.reportStatus === 'CANCELLED').length;

  // Fetch reports
  const fetchReports = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listReports({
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
      fetchReports(1, term);
    }, 500),
    [fetchReports]
  );

  useEffect(() => {
    if (searchTerm.trim()) {
      debouncedSearch(searchTerm.trim());
    } else {
      fetchReports(page);
    }
    return () => debouncedSearch.cancel();
  }, [page, searchTerm, debouncedSearch, fetchReports]);

  // Error toast + clear error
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
    <div className="space-y-8 p-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Reports</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : total}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-purple-100">
              <AlertTriangle className="h-8 w-8 text-purple-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : pendingCount}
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
              <span className="text-sm text-muted-foreground">In Progress</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : inProgressCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-orange-100">
              <AlertTriangle className="h-8 w-8 text-orange-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Completed</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : completedCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-green-100">
              <CheckCircle2 className="h-8 w-8 text-green-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="p-4">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold">Community Reports</CardTitle>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search reports..."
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
                    <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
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
'use client';

import { Input } from '@/components/ui/input';
import { DownloadButton } from '@/components/finance/download-button';
import { download } from '@/lib/finance/http';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { PolarRadiusAxis, RadialBar, RadialBarChart, Customized } from "recharts"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { CreditCard, User, Download, Calendar as CalendarIcon,FileDown, DollarSign, Hourglass } from 'lucide-react';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { AppDispatch, RootState } from '@/redux/store';
import { listPayments } from '@/redux/actions/domain/payment';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { fetchPaymentSummary } from '@/redux/actions/domain/paymentSummary';
import { listTenants } from '@/redux/actions/domain/tenant';
import api from '@/lib/axiosInstance';
import { toast } from 'sonner';
import { format, parseISO } from 'date-fns';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { fetchTenantPaymentReport,resetTenantPaymentReportState } from '@/redux/slices/domain/payemntReportDownload';

const ITEMS_PER_PAGE = 10;

interface PaymentSummary {
  userId: string;
  firstName: string;
  lastName: string;
  email: string;
  building: string;
  property: string;
  totalAmount: number;
  totalPaidAmount: number;
  totalUnpaidAmount: number;
  totalHomeServiceCharges:number;
  totalOutstanding: number;
  paidCount: number;
  unpaidCount: number;
}

export default function PaymentsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { payments, totalCount, loading } = useSelector(
    (state: RootState) => state.payment
  );

  const { loading: reportLoading, error: reportError, success: reportSuccess } = useSelector(
    (state: RootState) => state.tenantPaymentReport || {}
  );

  const { buildings } = useSelector(
    (state: RootState) => state.domainBuilding || { buildings: [] }
  );

  const { tenants = [], loading: tenantsLoading } = useSelector(
    (state: RootState) => state.tenant || { tenants: [] }
  );

  const paymentSummaryState = useSelector(
    (state: RootState) => state.paymentSummary || {}
  );
  const { data: summaryData = [], loading: summaryLoading = false, error: summaryError } = paymentSummaryState;

  const currentLang = useSelector((state: RootState) => (state.language.code || 'en') as 'en' | 'ar');

  const [page, setPage] = useState(1);
  const [filterBuildingId, setFilterBuildingId] = useState<string>('');
  const [filterTenantId, setFilterTenantId] = useState<string>('');
  const [search, setSearch] = useState('');
  const [searchKey, setSearchKey] = useState('');
  useEffect(() => {
    const t = setTimeout(() => {
      setSearchKey(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [summary, setSummary] = useState<PaymentSummary | null>(null);
  const [fromDate, setFromDate] = useState<string>('2025-01-01');
  const [toDate, setToDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));


  const [reportFromDate, setReportFromDate] = useState<string>('');
  const [reportToDate, setReportToDate] = useState<string>('');
  const [reportUserId, setReportUserId] = useState<string>('');

  const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));
  // Status totals come from the server (count per status), not from the rows on the current page.
  const [statusCounts, setStatusCounts] = useState<{ completed: number | null; pending: number | null }>({
    completed: null,
    pending: null,
  });
  const completedCount = statusCounts.completed ?? payments.filter(p => p.paymentStatus === 'COMPLETED').length;
  const pendingCount = statusCounts.pending ?? payments.filter(p => p.paymentStatus === 'PENDING').length;

  const pageRef = useRef(page);

  useEffect(() => {
    dispatch(listDomainBuildings({ limit: 200, offset: 0 }));
    dispatch(listTenants({ limit: 1000, offset: 0 }));
  }, [dispatch]);

  const fetchPayments = useCallback(() => {
    dispatch(
      listPayments({
        limit: ITEMS_PER_PAGE,
        offset: (page - 1) * ITEMS_PER_PAGE,
        type: selectedType === 'ALL' ? undefined : selectedType,
        paymentStatus: selectedStatus === 'ALL' ? undefined : selectedStatus,
        buildingId: filterBuildingId || undefined,
        userId: filterTenantId || undefined,
        searchKey: searchKey || undefined,
      })
    );
  }, [dispatch, selectedType, selectedStatus, filterBuildingId, filterTenantId, searchKey, page]);

  useEffect(() => {
    fetchPayments();
  }, [page, fetchPayments]);

  useEffect(() => {
    let cancelled = false;
    const countFor = async (status: string) => {
      try {
        const res = await api.post('/payment/list', {
          limit: 1,
          offset: 0,
          type: selectedType === 'ALL' ? undefined : selectedType,
          paymentStatus: status,
          buildingId: filterBuildingId || undefined,
          userId: filterTenantId || undefined,
          searchKey: searchKey || undefined,
        });
        const c = res.data?.data?.count;
        return typeof c === 'number' ? c : null;
      } catch {
        return null;
      }
    };
    Promise.all([countFor('COMPLETED'), countFor('PENDING')]).then(([completed, pending]) => {
      if (!cancelled) setStatusCounts({ completed, pending });
    });
    return () => {
      cancelled = true;
    };
  }, [selectedType, filterBuildingId, filterTenantId, searchKey, payments.length, totalCount]);

  useEffect(() => {
    if (reportSuccess) {
      toast.success('Tenant-wise payment report downloaded successfully');
      dispatch(resetTenantPaymentReportState());
    }
    if (reportError) {
      toast.error(reportError || 'Failed to download report');
      dispatch(resetTenantPaymentReportState());
    }
  }, [reportSuccess, reportError, dispatch]);

  useEffect(() => {
    if (selectedUserId) {
      dispatch(
        fetchPaymentSummary({
          userId: selectedUserId,
          fromDate,
          toDate,
        })
      )
        .unwrap()
        .then((data: PaymentSummary[]) => {
          if (data && data.length > 0) {
            setSummary(data[0]);
          } else {
            setSummary(null);
            toast.info('No payment data found for the selected range');
          }
        })
        .catch((err: string) => {
          toast.error(err || 'Failed to load payment summary');
          setSummary(null);
        });
    } else {
      setSummary(null);
    }
  }, [selectedUserId, fromDate, toDate, dispatch]);

  useEffect(() => {
    if (summaryError && selectedUserId) {
      toast.error(summaryError);
    }
  }, [summaryError, selectedUserId]);

  const openUserSummary = (userId: string) => {
    setSelectedUserId(userId);
  };

  const closeDrawer = () => {
    setSelectedUserId(null);
    setSummary(null);
  };

  const downloadInvoice = async (invoiceId: string, invoiceNumber: string) => {
    try {
      const response = await api.get(`/payment/get-invoice/${invoiceId}`, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data], { type: 'application/pdf' }));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `${invoiceNumber}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success(`Invoice ${invoiceNumber} downloaded`);
    } catch (error: any) {
      console.error('Invoice download failed:', error);
      toast.error('Failed to download invoice');
    }
  };

  const handleDownloadReport = () => {
    dispatch(
      fetchTenantPaymentReport({
        fromDate: reportFromDate || undefined,
        toDate: reportToDate || undefined,
        userId: reportUserId && reportUserId !== 'all' ? reportUserId : undefined,
        isCsv: false,
      })
    );
  };

  const getUserName = (payment: any) => {
    if (!payment.user) return '—';
    const first = currentLang === 'ar' ? payment.user.firstName?.ar : payment.user.firstName?.en;
    const last = currentLang === 'ar' ? payment.user.lastName?.ar : payment.user.lastName?.en;
    return `${first || ''} ${last || ''}`.trim() || payment.user.email || '—';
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

  const getTypeBadgeVariant = (type: string): string => {
    switch (type) {
      case 'HOME_SERVICE': return 'bg-purple-100 text-purple-800 hover:bg-purple-200';
      case 'AMENITY': return 'bg-blue-100 text-blue-800 hover:bg-blue-200';
      case 'MAINTENANCE': return 'bg-orange-100 text-orange-800 hover:bg-orange-200';
      case 'RENT': return 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200';
      case 'COLLECTION': return 'bg-teal-100 text-teal-800 hover:bg-teal-200';
      default: return 'bg-gray-100 text-gray-800 hover:bg-gray-200';
    }
  };

  const getStatusVariant = (status: string): string => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'FAILED': return 'bg-red-100 text-red-800';
      case 'PENDING_VERIFICATION': return 'bg-amber-100 text-amber-800';
      case 'REJECTED': return 'bg-red-100 text-red-800';
      case 'REFUNDED': return 'bg-slate-200 text-slate-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      HOME_SERVICE: 'Home Service',
      AMENITY: 'Amenity Booking',
      MAINTENANCE: 'Maintenance',
      RENT: 'Rent Payment',
      COLLECTION: 'Building Charges',
    };
    return labels[type] || type;
  };

  const getTenantName = (tenant: any) => {
    const first = currentLang === 'ar' ? tenant.firstName?.ar : tenant.firstName?.en;
    const last = currentLang === 'ar' ? tenant.lastName?.ar : tenant.lastName?.en;
    return `${first || ''} ${last || ''}`.trim() || tenant.email || 'Unknown Tenant';
  };

  const pieData = summary
    ? [
        { name: 'Paid', value: summary.totalPaidAmount, color: '#10b981' },
        { name: 'Unpaid', value: summary.totalUnpaidAmount, color: '#ef4444' },
      ]
    : [];

    const PaymentTooltip = ({ active, payload }: any) => {
  if (!active || !payload?.length) return null

  const item = payload[0]
  const key = item.dataKey // "paid" | "unpaid"
  const value = item.value

  const isPaid = key === "paid"

  return (
    <div className="rounded-lg border bg-background px-3 py-2 shadow-md">
      <div className="flex items-center gap-2 text-sm">
        <span
          className={`h-2.5 w-2.5 rounded-full ${
            isPaid ? "bg-green-600" : "bg-red-600"
          }`}
        />

        <span className="font-medium">
          {isPaid ? "Paid" : "Unpaid"}
        </span>
      </div>

      <div className="mt-1 text-sm text-muted-foreground">
        AED {Number(value).toFixed(2)}
      </div>
    </div>
  )
}


  return (
    <div className="space-y-4 p-4 sm:p-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Payments</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-20" /> : totalCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-indigo-100">
              <CreditCard className="h-7 w-7 text-indigo-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Completed</span>
              <span className="text-2xl font-bold text-green-600">
                {loading || statusCounts.completed === null ? <Skeleton className="h-10 w-20" /> : completedCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-green-100">
              <CreditCard className="h-7 w-7 text-green-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Pending</span>
              <span className="text-2xl font-bold text-amber-600">
                {loading || statusCounts.pending === null ? <Skeleton className="h-10 w-20" /> : pendingCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-amber-100">
              <CreditCard className="h-7 w-7 text-amber-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <CardTitle className="text-lg font-semibold">Payments History</CardTitle>

            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
              <Input placeholder="Search payments" aria-label="Search payments" value={search} onChange={(e) => setSearch(e.target.value)} className="sm:w-48" />
              <Select 
                value={filterTenantId || 'all'} 
                onValueChange={(val) => {
                  setFilterTenantId(val === 'all' ? '' : val);
                  setPage(1);
                }}
              >
                <SelectTrigger className="w-full sm:w-64">
                  <SelectValue placeholder={tenantsLoading ? "Loading tenants..." : "All Tenants"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Tenants</SelectItem>
                  {tenants.map((tenant: any) => (
                    <SelectItem key={tenant.id} value={tenant.id}>
                      {getTenantName(tenant)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={filterBuildingId || 'all'} onValueChange={(val) => {
                setFilterBuildingId(val === 'all' ? '' : val);
                setPage(1);
              }}>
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
                  <SelectItem value="COLLECTION">Building Charges</SelectItem>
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
                  <SelectItem value="PENDING_VERIFICATION">Proof to review</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                  <SelectItem value="REFUNDED">Refunded</SelectItem>
                </SelectContent>
              </Select>
              <DownloadButton
                label="Excel"
                title="Export the payment history for these filters"
                run={() =>
                  download(
                    '/payment/export',
                    {
                      type: selectedType === 'ALL' ? undefined : selectedType,
                      paymentStatus: selectedStatus === 'ALL' ? undefined : selectedStatus,
                      buildingId: filterBuildingId,
                      userId: filterTenantId,
                      searchKey,
                    },
                    `payments-${format(new Date(), 'yyyy-MM-dd')}.xlsx`
                  )
                }
              />
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="default" className="flex items-center gap-2">
                    <FileDown className="h-4 w-4" />
                  </Button>
                </DialogTrigger>

                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Download Tenant-wise Payment Report</DialogTitle>
                    <div className="text-sm text-muted-foreground">
                      Optionally filter by date range and tenant
                    </div>
                  </DialogHeader>

                  <div className="grid gap-5 py-4">
                    {/* From Date */}
                    <div className="grid gap-2">
                      <Label>From Date (Optional)</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full justify-start text-left font-normal"
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {reportFromDate ? (
                              format(parseISO(reportFromDate), 'PPP')
                            ) : (
                              <span>Pick a date</span>
                            )}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={reportFromDate ? parseISO(reportFromDate) : undefined}
                            onSelect={(date) =>
                              date && setReportFromDate(format(date, 'yyyy-MM-dd'))
                            }
                            disabled={(date) => date > new Date()}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    {/* To Date */}
                    <div className="grid gap-2">
                      <Label>To Date (Optional)</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button
                            variant="outline"
                            className="w-full justify-start text-left font-normal"
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {reportToDate ? (
                              format(parseISO(reportToDate), 'PPP')
                            ) : (
                              <span>Pick a date</span>
                            )}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar
                            mode="single"
                            selected={reportToDate ? parseISO(reportToDate) : undefined}
                            onSelect={(date) =>
                              date && setReportToDate(format(date, 'yyyy-MM-dd'))
                            }
                            disabled={(date) => date > new Date()}
                            initialFocus
                          />
                        </PopoverContent>
                      </Popover>
                    </div>

                    {/* Tenant Select */}
                    <div className="grid gap-2">
                      <Label>Tenant (Optional)</Label>
                      <Select value={reportUserId} onValueChange={setReportUserId}>
                        <SelectTrigger className="w-full">
                          <SelectValue placeholder="All Tenants" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Tenants</SelectItem>
                          {tenants.map((tenant: any) => (
                            <SelectItem key={tenant.id} value={tenant.id}>
                              {getTenantName(tenant)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <DialogFooter className="flex flex-col sm:flex-row gap-3">
                    <Button
                      variant="outline"
                      onClick={() => {
                        setReportFromDate('');
                        setReportToDate('');
                        setReportUserId('');
                      }}
                    >
                      Clear Filters
                    </Button>

                    <Button
                      onClick={handleDownloadReport}
                      disabled={reportLoading}
                      className="flex items-center gap-2"
                    >
                      {reportLoading ? (
                        <>Downloading...</>
                      ) : (
                        <>
                          <Download className="h-4 w-4" />
                          Download PDF Report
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
                  <TableHead>Invoice</TableHead>
                  <TableHead>Event Type</TableHead>
                  <TableHead>Tenant</TableHead>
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
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    </TableRow>
                  ))
                ) : payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground text-lg">
                      No payments found
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-medium">
                        <button
                          onClick={() => downloadInvoice(payment.id, payment.invoiceNumber)}
                          className="text-blue-600 hover:underline flex items-center gap-1.5 group transition-all"
                        >
                          Invoice
                          <Download className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                        </button>
                      </TableCell>

                      <TableCell>
                        <Badge className={getTypeBadgeVariant(payment.type)}>
                          {getTypeLabel(payment.type)}
                        </Badge>
                      </TableCell>

                      <TableCell>
                        <button
                          onClick={() => payment.user?.id && openUserSummary(payment.user.id)}
                          className="flex items-center gap-2 hover:text-blue-600 transition-colors group"
                        >
                          <User className="h-4 w-4 text-muted-foreground group-hover:text-blue-600" />
                          <span className="font-medium">{getUserName(payment)}</span>
                        </button>
                      </TableCell>

                      <TableCell>
                        {payment?.building?.name?.[currentLang] || '—'}
                      </TableCell>

                      <TableCell>
                        {payment?.property?.name?.[currentLang] || '—'}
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

          {totalPages > 1 && (
            <div className="mt-4 flex justify-center">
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
                    const pageNum = totalPages <= 7
                      ? i + 1
                      : page <= 4
                        ? i + 1
                        : page >= totalPages - 3
                          ? totalPages - 6 + i
                          : page - 3 + i;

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

      <Drawer open={!!selectedUserId} onOpenChange={(open: any) => !open && closeDrawer()}>
        <DrawerContent className="max-h-[90vh]">
          <DrawerHeader>
            <DrawerTitle className="text-2xl">Payment Summary</DrawerTitle>
          </DrawerHeader>

          <div className="p-6 overflow-y-auto">
            {summaryLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-64 w-full" />
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-32" />
                  ))}
                </div>
              </div>
            ) : summary ? (
              <div className="space-y-8">
                <div className="bg-gray-50 rounded-lg p-5">
                  <h3 className="font-semibold text-lg mb-3">Tenant Details</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-muted-foreground">Name</p>
                      <p className="font-medium">{summary.firstName} {summary.lastName}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p className="font-medium">{summary.email || '—'}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Building</p>
                      <p className="font-medium">{summary.building}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Property</p>
                      <p className="font-medium">{summary.property}</p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-4 items-end">
                  <div className="flex-1">
                    <Label>From Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {fromDate ? format(parseISO(fromDate), 'PPP') : <span>Pick a date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={parseISO(fromDate)}
                          onSelect={(date) => date && setFromDate(format(date, 'yyyy-MM-dd'))}
                          disabled={(date) =>
                            date > new Date() || date > parseISO(toDate)
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <div className="flex-1">
                    <Label>To Date</Label>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button variant="outline" className="w-full justify-start text-left font-normal">
                          <CalendarIcon className="mr-2 h-4 w-4" />
                          {toDate ? format(parseISO(toDate), 'PPP') : <span>Pick a date</span>}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={parseISO(toDate)}
                          onSelect={(date) => date && setToDate(format(date, 'yyyy-MM-dd'))}
                          disabled={(date) =>
                            date > new Date() || date < parseISO(fromDate)
                          }
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </div>

                  <Button variant="outline" size="lg">
                    <CalendarIcon className="h-4 w-4 mr-2" />
                    Apply Range
                  </Button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  <Card className="flex flex-col">
                    <CardHeader className="items-center pb-4">
                      <CardTitle>Payment Overview</CardTitle>
                      <CardDescription>Paid vs Unpaid</CardDescription>
                    </CardHeader>
                    <CardContent className="flex-1 pb-0">
                      <ChartContainer
                        config={{
                          paid: { label: "Paid", color: "hsl(142, 71%, 45%)" }, 
                          unpaid: { label: "Unpaid", color: "hsl(0, 84%, 60%)" }, 
                        }}
                        className="mx-auto aspect-4/3 max-w-[320px] max-h-[280px]" 
                      >
                        <RadialBarChart
                          data={[{
                            paid: summary.totalPaidAmount,
                            unpaid: summary.totalUnpaidAmount,
                          }]}
                          startAngle={180}
                          endAngle={0}
                          innerRadius={80}
                          outerRadius={130}
                        >
                          <ChartTooltip
                            cursor={false}
                            content={<ChartTooltipContent hideLabel formatter={(value) => `AED ${(value as number).toFixed(2)}`} />}
                          />
                          <PolarRadiusAxis tick={false} tickLine={false} axisLine={false}>
                            <Customized
                              component={({ width, height }: any) => {
                                const cx = width / 2;
                                const cy = height / 2;
                                return (
                                  <text x={cx} y={cy} textAnchor="middle" dominantBaseline="middle">
                                    <tspan x={cx} y={cy - 15} className="fill-foreground text-2xl font-bold">
                                      AED {summary.totalOutstanding.toFixed(2)}
                                    </tspan>
                                    <tspan x={cx} y={cy + 15} className="fill-muted-foreground text-sm">
                                      Outstanding
                                    </tspan>
                                  </text>
                                );
                              }}
                            />
                          </PolarRadiusAxis>
                          <RadialBar dataKey="paid" stackId="a" cornerRadius={2} fill="var(--color-paid)" className="stroke-transparent" />
                          <RadialBar dataKey="unpaid" stackId="a" cornerRadius={2} fill="var(--color-unpaid)" className="stroke-transparent" />
                        </RadialBarChart>
                      </ChartContainer>
                    </CardContent>
                    <CardFooter className="flex-col gap-3 pt-4 text-sm">
                      <div className="flex items-center justify-center gap-6">
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-full bg-green-600" />
                          <span>Paid: AED {summary.totalPaidAmount.toFixed(2)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-full bg-red-600" />
                          <span>Unpaid: AED {summary.totalUnpaidAmount.toFixed(2)}</span>
                        </div>
                      </div>
                    </CardFooter>
                  </Card>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Card className="relative h-40 p-6 rounded-xl border border-indigo-100 bg-linear-to-br from-indigo-50 to-white shadow-sm hover:shadow-md transition-all">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                              Total Amount
                            </p>
                            <p className="text-2xl font-bold text-indigo-600 mt-3">
                              AED {(summary.totalAmount + summary.totalHomeServiceCharges).toFixed(2)}
                            </p>
                          </div>
                          <div className="w-10 h-10 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 text-lg">
                            <DollarSign size={20}/>
                          </div>
                        </div>
                      </Card>
                      <p className="text-xs text-muted-foreground mt-2">
                        Total invoice value including home services charges
                      </p>
                    </div>

                    <div>
                      <Card className="relative h-40 p-6 rounded-xl border border-green-100 bg-linear-to-br from-green-50 to-white shadow-sm hover:shadow-md transition-all">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-green-600"></span>
                              Total Paid
                            </p>
                            <p className="text-2xl font-bold text-green-600 mt-3">
                              AED {summary.totalPaidAmount.toFixed(2)}
                            </p>
                            <p className="text-sm text-green-600 mt-1">
                              {summary.paidCount} invoices
                            </p>
                          </div>
                          <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center text-green-600 text-lg">
                            ✔
                          </div>
                        </div>
                      </Card>
                      <p className="text-xs text-muted-foreground mt-2">
                        Amount successfully received
                      </p>
                    </div>

                    <div>
                      <Card className="relative h-40 p-6 rounded-xl border border-red-100 bg-linear-to-br from-red-50 to-white shadow-sm hover:shadow-md transition-all">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-red-600"></span>
                              Total Unpaid
                            </p>
                            <p className="text-2xl font-bold text-red-600 mt-3">
                              AED {summary.totalUnpaidAmount.toFixed(2)}
                            </p>
                            <p className="text-sm text-red-600 mt-1">
                              {summary.unpaidCount} invoices
                            </p>
                          </div>
                          <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center text-red-600 text-lg">
                            ⚠
                          </div>
                        </div>
                      </Card>
                      <p className="text-xs text-muted-foreground mt-2">
                        Invoices pending payment
                      </p>
                    </div>

                    <div>
                      <Card className="relative h-40 p-6 rounded-xl border border-orange-100 bg-linear-to-br from-orange-50 to-white shadow-sm hover:shadow-md transition-all">
                        <div className="flex items-start justify-between">
                          <div>
                            <p className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-orange-600"></span>
                              Outstanding
                            </p>
                            <p className="text-2xl font-bold text-orange-600 mt-3">
                              AED {summary.totalOutstanding.toFixed(2)}
                            </p>
                          </div>
                          <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600 text-lg">
                            <Hourglass size={20}/>
                          </div>
                        </div>
                      </Card>
                      <p className="text-xs text-muted-foreground mt-2">
                        Balance yet to be cleared
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                No payment summary available for the selected date range.
              </div>
            )}
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
}
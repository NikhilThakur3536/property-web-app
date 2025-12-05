'use client';

import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDashboard, clearDashboardError } from '@/redux/slices/domain/domainDashBoardSlice';
import { listPayments } from '@/redux/actions/domain/payment';
import { AppDispatch, RootState } from '@/redux/store';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import { AlertCircle, DollarSign, Home, Calendar, FileText, User, ArrowRight } from 'lucide-react';
import { format } from 'date-fns';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

const DashboardLayout = () => {
  const dispatch = useDispatch<AppDispatch>();
  const router = useRouter();

  const { data: dashboardData, loading: dashLoading, error } = useSelector((state: RootState) => state.dashboard);
  const { payments = [], loading: paymentsLoading } = useSelector((state: RootState) => state.payment);

  const [isErrorDialogOpen, setIsErrorDialogOpen] = useState(true);

  useEffect(() => {
    dispatch(fetchDashboard({}));
    dispatch(listPayments({ limit: 3, offset: 0 }));
  }, [dispatch]);

  useEffect(() => {
    setIsErrorDialogOpen(!!error);
  }, [error]);

  const barChartData = React.useMemo(() => {
    if (!dashboardData) return [];

    const bookingMap = new Map<string, { date: string; homeService: number; amenity: number }>();

    dashboardData.homeServiceBookings.forEach((booking: any) => {
      const dateKey = booking.bookingDate || booking.createdAt;
      const date = format(new Date(dateKey), 'MMM dd');
      const entry = bookingMap.get(date) || { date, homeService: 0, amenity: 0 };
      entry.homeService += 1;
      bookingMap.set(date, entry);
    });

    dashboardData.amenityBookings.forEach((booking: any) => {
      const date = format(new Date(booking.amenityDate), 'MMM dd');
      const entry = bookingMap.get(date) || { date, homeService: 0, amenity: 0 };
      entry.amenity += 1;
      bookingMap.set(date, entry);
    });

    return Array.from(bookingMap.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(item => ({
        ...item,
        total: item.homeService + item.amenity,
      }));
  }, [dashboardData]);

  const getTypeBadgeVariant = (type: string): string => {
    switch (type) {
      case 'HOME_SERVICE': return 'bg-purple-100 text-purple-800 hover:bg-purple-200';
      case 'AMENITY': return 'bg-blue-100 text-blue-800 hover:bg-blue-200';
      case 'MAINTENANCE': return 'bg-orange-100 text-orange-800 hover:bg-orange-200';
      case 'RENT': return 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200';
      default: return 'bg-gray-100 text-gray-800 hover:bg-gray-200';
    }
  };

  const getStatusVariant = (status: string): string => {
    switch (status) {
      case 'COMPLETED': return 'bg-green-100 text-green-800';
      case 'PENDING': return 'bg-yellow-100 text-yellow-800';
      case 'FAILED': return 'bg-red-100 text-red-800';
      case 'REFUNDED': return 'bg-indigo-100 text-indigo-800';
      default: return 'bg-gray-100 text-gray-800';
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

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getUserName = (payment: any) => {
    if (!payment.user) return '—';
    const first = payment.user.firstName?.en || '';
    const last = payment.user.lastName?.en || '';
    return `${first} ${last}`.trim() || payment.user.email;
  };

  if (dashLoading) {
    return (
      <div className="p-6 space-y-8 bg-gray-50 min-h-screen">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <>
        <div className="p-6 bg-gray-50 min-h-screen blur-sm pointer-events-none"></div>
        <AlertDialog open={isErrorDialogOpen} onOpenChange={setIsErrorDialogOpen}>
          <AlertDialogContent className="max-w-md">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-3 text-lg">
                <AlertCircle className="h-6 w-6 text-red-600" />
                Failed to Load Dashboard
              </AlertDialogTitle>
              <AlertDialogDescription className="text-base text-muted-foreground">
                {error}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-3 sm:gap-4">
              <AlertDialogAction
                onClick={() => {
                  setIsErrorDialogOpen(false);
                  dispatch(fetchDashboard({}));
                }}
                className="px-6"
              >
                Retry
              </AlertDialogAction>
              <AlertDialogAction
                onClick={() => {
                  dispatch(clearDashboardError());
                  setIsErrorDialogOpen(false);
                }}
              >
                Dismiss
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </>
    );
  }

  if (!dashboardData) return null;

  return (
    <div className="p-6 space-y-8 min-h-screen">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="shadow-sm hover:shadow-md transition-shadow overflow-hidden">
          <div className="flex items-center h-full">
            <div className="flex-1 pl-6 py-6">
              <CardTitle className="text-sm font-medium text-gray-600">Total Revenue</CardTitle>
              <div className="mt-3 text-4xl font-bold">AED {dashboardData.totalRevenue.toLocaleString()}</div>
              <p className="text-xs text-gray-500 mt-2">All time revenue</p>
            </div>
            <div className="flex items-center justify-center pr-6">
              <div className="bg-emerald-100 p-5 rounded-3xl">
                <DollarSign className="h-8 w-8 text-green-600" />
              </div>
            </div>
          </div>
        </Card>

        <Card className="shadow-sm hover:shadow-md transition-shadow overflow-hidden">
          <div className="flex items-center h-full">
            <div className="flex-1 pl-6 py-6">
              <CardTitle className="text-sm font-medium text-gray-600">Home Services</CardTitle>
              <div className="mt-3 text-4xl font-bold">AED {dashboardData.homeServiceRevenue.toLocaleString()}</div>
              <p className="text-xs text-gray-500 mt-2">Service bookings</p>
            </div>
            <div className="flex items-center justify-center pr-6">
              <div className="bg-blue-100 p-5 rounded-3xl">
                <Home className="h-8 w-8 text-blue-600" />
              </div>
            </div>
          </div>
        </Card>

        <Card className="shadow-sm hover:shadow-md transition-shadow overflow-hidden">
          <div className="flex items-center h-full">
            <div className="flex-1 pl-6 py-6">
              <CardTitle className="text-sm font-medium text-gray-600">Amenity Revenue</CardTitle>
              <div className="mt-3 text-4xl font-bold">AED {dashboardData.amenityRevenue.toLocaleString()}</div>
              <p className="text-xs text-gray-500 mt-2">Facility bookings</p>
            </div>
            <div className="flex items-center justify-center pr-6">
              <div className="bg-purple-100 p-5 rounded-3xl">
                <Calendar className="h-8 w-8 text-purple-600" />
              </div>
            </div>
          </div>
        </Card>

        <Card className="shadow-sm hover:shadow-md transition-shadow overflow-hidden">
          <div className="flex items-center h-full">
            <div className="flex-1 pl-6 py-6">
              <CardTitle className="text-sm font-medium text-gray-600">Total Reports</CardTitle>
              <div className="mt-3 text-4xl font-bold text-orange-600">{dashboardData.totalReports}</div>
              <p className="text-xs text-gray-500 mt-2">All submitted reports</p>
            </div>
            <div className="flex items-center justify-center pr-6">
              <div className="bg-orange-100 p-5 rounded-3xl">
                <FileText className="h-8 w-8 text-orange-600" />
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Booking Trends</CardTitle>
            <CardDescription>Daily bookings breakdown</CardDescription>
          </CardHeader>
          <CardContent className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barChartData} margin={{ top: 20, right: 30, left: 0, bottom: 10 }}>
                <CartesianGrid strokeDasharray="4 4" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#6b7280' }} axisLine={false} tickLine={false} />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: 'rgba(255, 255, 255, 0.95)',
                    border: '1px solid #e5e7eb',
                    borderRadius: '12px',
                    boxShadow: '0 10px 25px rgba(0,0,0,0.1)',
                  }}
                  labelStyle={{ fontWeight: 'bold', color: '#1f2937' }}
                />
                <Bar dataKey="homeService" stackId="a" radius={[8, 8, 0, 0]}>
                  {barChartData.map((_, index) => (
                    <Cell key={`home-${index}`} fill="#64C7A7" className="drop-shadow-md" />
                  ))}
                </Bar>
                <Bar dataKey="amenity" stackId="a" radius={[8, 8, 0, 0]}>
                  {barChartData.map((_, index) => (
                    <Cell key={`amenity-${index}`} fill="#F5A627" className="drop-shadow-md" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
          <CardFooter className="flex justify-center gap-8 border-t pt-6 bg-gray-50/50">
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded bg-emerald-500"></div>
              <span className="text-sm font-medium text-gray-700">Home Services</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-4 h-4 rounded bg-orange-500"></div>
              <span className="text-sm font-medium text-gray-700">Amenity Bookings</span>
            </div>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Property Overview</CardTitle>
            <CardDescription>
              {dashboardData.totalProperties} properties • {dashboardData.occupiedProperties} occupied • {dashboardData.availableProperties} available
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {Array.from({ length: dashboardData.totalProperties }, (_, i) => {
                const isOccupied = i < dashboardData.occupiedProperties;
                return (
                  <div key={i} className="flex flex-col items-center group">
                    <div
                      className={cn(
                        "w-full rounded-t-lg shadow-md hover:shadow-xl transition-all duration-300",
                        isOccupied ? "bg-[#F5A627]" : "bg-[#64C7A7]"
                      )}
                      style={{ height: "140px" }}
                    />
                  </div>
                );
              })}
            </div>
          </CardContent>
          <CardFooter className="border-t pt-6 bg-gray-50/50">
            <div className="w-full space-y-6">
              <div className="flex justify-center gap-8 text-sm font-medium">
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-[#F5A627]"></div>
                  <span>Occupied ({dashboardData.occupiedProperties})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-5 h-5 rounded bg-[#64C7A7]"></div>
                  <span>Available ({dashboardData.availableProperties})</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div className="text-center bg-blue-50 p-4 rounded-xl border border-blue-200">
                  <p className="text-3xl font-bold text-blue-600">{dashboardData.totalProperties}</p>
                  <p className="text-xs text-gray-700 mt-1">Total</p>
                </div>
                <div className="text-center bg-[#F5A627]/20 p-4 rounded-xl border border-[#e69513]/50">
                  <p className="text-3xl font-bold text-[#F5A627]">{dashboardData.occupiedProperties}</p>
                  <p className="text-xs text-gray-700 mt-1">Occupied</p>
                </div>
                <div className="text-center bg-green-50 p-4 rounded-xl border border-green-200">
                  <p className="text-3xl font-bold text-green-600">{dashboardData.availableProperties}</p>
                  <p className="text-xs text-gray-700 mt-1">Available</p>
                </div>
              </div>
            </div>
          </CardFooter>
        </Card>
      </div>

      <Card className="col-span-full">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-2xl">Recent Payments</CardTitle>
            <CardDescription>Latest transaction activity</CardDescription>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push('/admin/payments')}
            className="gap-2"
          >
            View All
            <ArrowRight className="h-4 w-4" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>User</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paymentsLoading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                      <TableCell><Skeleton className="h-8 w-24 rounded-full" /></TableCell>
                    </TableRow>
                  ))
                ) : payments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-12 text-muted-foreground">
                      No recent payments
                    </TableCell>
                  </TableRow>
                ) : (
                  payments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-medium">
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-blue-600 hover:underline cursor-help">
                                {payment.invoiceNumber}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Ref: {payment.refNumber || 'N/A'}</p>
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
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardLayout;
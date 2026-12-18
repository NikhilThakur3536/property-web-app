'use client';

import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchDashboard, clearDashboardError } from '@/redux/slices/domain/domainDashBoardSlice';
import { listPayments } from '@/redux/actions/domain/payment';
import { AppDispatch, RootState } from '@/redux/store';
import { cn } from '@/lib/utils';
import { formatCurrency, enumLabel } from '@/lib/format';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { ChartContainer, ChartTooltip,ChartTooltipContent } from '@/components/ui/chart';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

import { AlertCircle, DollarSign, Home, Calendar, FileText, User, ArrowRight,TrendingUp,CalendarDays,Clock} from 'lucide-react';
import { format } from 'date-fns';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');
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
      <div className="p-4 sm:p-5 space-y-4 bg-gray-50 min-h-screen">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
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

  // The API can report more occupied units than it counts in total; keep the figures consistent.
  const occupied = Number(dashboardData.occupiedProperties) || 0;
  const available = Math.max(0, Number(dashboardData.availableProperties) || 0);
  const totalUnits = Math.max(Number(dashboardData.totalProperties) || 0, occupied + available);

  return (
    <div className="p-4 sm:p-5 space-y-4 min-h-screen">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="shadow-sm hover:shadow-md transition-shadow overflow-hidden h-32">
          <div className="flex items-center h-full">
            <div className="flex-1 pl-6 py-6">
              <CardTitle className="text-sm font-medium text-gray-600" role="heading" aria-level={2}>Total Revenue</CardTitle>
              <div className="mt-3 text-2xl font-bold">{formatCurrency(dashboardData.totalRevenue)}</div>
              <p className="text-xs text-gray-500 mt-2">All time revenue</p>
            </div>
            <div className="flex items-center justify-center pr-6">
              <div className="bg-emerald-100 p-5 rounded-3xl">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
            </div>
          </div>
        </Card>

        <Card className="shadow-sm hover:shadow-md transition-shadow overflow-hidden h-32">
          <div className="flex items-center h-full">
            <div className="flex-1 pl-6 py-6">
              <CardTitle className="text-sm font-medium text-gray-600" role="heading" aria-level={2}>Home Services</CardTitle>
              <div className="mt-3 text-2xl font-bold">{formatCurrency(dashboardData.homeServiceRevenue)}</div>
              <p className="text-xs text-gray-500 mt-2">Service bookings</p>
            </div>
            <div className="flex items-center justify-center pr-6">
              <div className="bg-blue-100 p-5 rounded-3xl">
                <Home className="h-6 w-6 text-blue-600" />
              </div>
            </div>
          </div>
        </Card>

        <Card className="shadow-sm hover:shadow-md transition-shadow overflow-hidden h-32">
          <div className="flex items-center h-full">
            <div className="flex-1 pl-6 py-6">
              <CardTitle className="text-sm font-medium text-gray-600" role="heading" aria-level={2}>Amenity Revenue</CardTitle>
              <div className="mt-3 text-2xl font-bold">{formatCurrency(dashboardData.amenityRevenue)}</div>
              <p className="text-xs text-gray-500 mt-2">Facility bookings</p>
            </div>
            <div className="flex items-center justify-center pr-6">
              <div className="bg-purple-100 p-5 rounded-3xl">
                <Calendar className="h-6 w-6 text-purple-600" />
              </div>
            </div>
          </div>
        </Card>

        <Card className="shadow-sm hover:shadow-md transition-shadow overflow-hidden h-32">
          <div className="flex items-center h-full">
            <div className="flex-1 pl-6 py-6">
              <CardTitle className="text-sm font-medium text-gray-600" role="heading" aria-level={2}>Total Issues</CardTitle>
              <div className="mt-3 text-2xl font-bold text-orange-600">{dashboardData.totalReports}</div>
              <p className="text-xs text-gray-500 mt-2">All raised issues</p>
            </div>
            <div className="flex items-center justify-center pr-6">
              <div className="bg-orange-100 p-5 rounded-3xl">
                <FileText className="h-6 w-6 text-orange-600" />
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="max-h-[390px]">
          <CardHeader>
            <CardTitle className="text-xl" role="heading" aria-level={2}>Booking Trends</CardTitle>
            <CardDescription>Daily bookings breakdown</CardDescription>
          </CardHeader>

          <CardContent className="h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={barChartData}
                margin={{ top: 20, right: 30, left: 0, bottom: 10 }}
              >
                <defs>
                  <pattern
                    id="pattern-home"
                    patternUnits="userSpaceOnUse"
                    width="8"
                    height="8"
                    patternTransform="rotate(40)"
                  >
                    <rect width="8" height="8" fill="#10b981" opacity="0.35" />
                    <line x1="0" y1="0" x2="0" y2="8" stroke="#10b981" strokeWidth="2" opacity={0.4} />
                  </pattern>

                  <pattern
                    id="pattern-amenity"
                    patternUnits="userSpaceOnUse"
                    width="6"
                    height="6"
                  >
                    <rect width="6" height="6" fill="#f59e0b" opacity="0.35" />
                    <circle cx="3" cy="3" r="1" fill="#f59e0b" opacity="0.4" />
                  </pattern>
                </defs>

                <CartesianGrid strokeDasharray="4 4" stroke="#f3f4f6" vertical />

                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 12, fill: "#6b7280" }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 12, fill: "#6b7280" }}
                  axisLine={false}
                  tickLine={false}
                />

                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: "rgba(255, 255, 255, 0.95)",
                    border: "1px solid #e5e7eb",
                    borderRadius: "12px",
                    boxShadow: "0 10px 25px rgba(0,0,0,0.1)",
                  }}
                  labelStyle={{ fontWeight: "bold", color: "#1f2937" }}
                />

                <Bar dataKey="homeService" stackId="a" radius={[0, 0, 0, 0]}>
                  {barChartData.map((_, index) => (
                    <Cell
                      key={`home-${index}`}
                      fill="url(#pattern-home)"
                      stroke="#10b981"
                      strokeWidth={1.6}
                      strokeDasharray="4 3"
                    />
                  ))}
                </Bar>

                <Bar dataKey="amenity" stackId="a" radius={[8, 8, 0, 0]}>
                  {barChartData.map((_, index) => (
                    <Cell
                      key={`amenity-${index}`}
                      fill="url(#pattern-amenity)"
                      stroke="#f59e0b"
                      strokeWidth={1.6}
                      strokeDasharray="4 3"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>

          <CardFooter className="flex justify-center gap-8 border-t pt-3 bg-gray-50/50">

            <div className="flex items-center gap-3">
              <svg width="18" height="18">
                <rect
                  width="18"
                  height="18"
                  fill="url(#pattern-home)"
                  stroke="#10b981"
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                  rx="3"
                />
              </svg>
              <span className="text-sm font-medium text-gray-700">Home Services</span>
            </div>

            <div className="flex items-center gap-3">
              <svg width="18" height="18">
                <rect
                  width="18"
                  height="18"
                  fill="url(#pattern-amenity)"
                  stroke="#f59e0b"
                  strokeWidth="1.6"
                  strokeDasharray="4 3"
                  rx="3"
                />
              </svg>
              <span className="text-sm font-medium text-gray-700">Amenity Bookings</span>
            </div>

          </CardFooter>
        </Card>


        <Card className="max-h-[390px]">
          <CardHeader>
            <CardTitle className="text-xl" role="heading" aria-level={2}>Property Overview</CardTitle>
            <CardDescription>
              {totalUnits} properties • {occupied} occupied • {available} available
            </CardDescription>
          </CardHeader>
          <CardContent>
            {(() => {
              const barData = [
                {
                  status: "occupied",
                  count: occupied,
                  pattern: "pattern-occupied",
                  colorVar: "var(--color-occupied)",
                },
                {
                  status: "available",
                  count: available,
                  pattern: "pattern-available",
                  colorVar: "var(--color-available)",
                },
              ];

              return (
                <ChartContainer
                  config={{
                    occupied: {
                      label: "Occupied",
                      color: "hsl(36.99, 91.15%, 55.69%)",
                    },
                    available: {
                      label: "Available",
                      color: "hsl(160.61, 46.92%, 58.63%)",
                    },
                  }}
                  style={
                    {
                      ['--color-occupied' as any]: 'hsl(36.99, 91.15%, 55.69%)',
                      ['--color-available' as any]: 'hsl(160.61, 46.92%, 58.63%)'
                    } as React.CSSProperties
                  }
                  className="h-[220px] ml-2"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      accessibilityLayer
                      data={barData}
                      layout="vertical"
                      margin={{ left: 12, right: 12, top: 20, bottom: 20 }}
                    >
                      <defs>
                        <pattern id="pattern-occupied" patternUnits="userSpaceOnUse" width="8" height="8">
                          <rect width="8" height="8" fill={barData[0].colorVar} opacity="0.6" />
                          <path d="M0 8L8 0" stroke="#f59e0b" strokeWidth="1" opacity="0.4" />
                        </pattern>

                        <pattern id="pattern-available" patternUnits="userSpaceOnUse" width="6" height="6">
                          <rect width="6" height="6" fill={barData[1].colorVar} opacity="0.6" />
                          <circle cx="3" cy="3" r="1" fill="#10b981" opacity="0.4" />
                        </pattern>
                        <linearGradient id="grad-occupied" x1="0" x2="1">
                          <stop offset="0%" stopColor="rgba(255,255,255,0.06)" />
                          <stop offset="100%" stopColor="rgba(0,0,0,0.02)" />
                        </linearGradient>
                      </defs>

                      <YAxis
                        dataKey="status"
                        type="category"
                        tickLine={false}
                        axisLine={false}
                        tickMargin={10}
                        tickFormatter={(value) => (value === "occupied" ? "Occupied" : "Available")}
                        style={{ fontSize: "14px", fill: "#374151" }}
                      />
                      <XAxis dataKey="count" type="number" hide />

                      <ChartTooltip
                        cursor={false}
                        content={
                          <ChartTooltipContent
                            labelFormatter={(_, payload) =>
                              payload?.[0]?.payload?.status === "occupied"
                                ? "Occupied"
                                : "Available"
                            }
                            formatter={(value) => `${value} properties`}
                          />
                        }
                      />
                      <Bar dataKey="count" layout="vertical" radius={8}>
                        {barData.map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={`url(#${entry.pattern})`}
                            stroke={`var(--color-${entry.status})`}    
                            strokeWidth={1.8}
                            strokeDasharray="4 3"
                            fillOpacity={0.9}
                            style={{ transition: "0.25s ease" }}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              );
            })()}
          </CardContent>
          <CardFooter className="flex-col items-center gap-4 border-t pt-4 bg-gray-50/50 text-sm">
            <div className="flex gap-6 transform -translate-y-2">
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-md"
                  style={{ backgroundColor: "hsl(36.99, 91.15%, 55.69%)" }}
                />
                <span className="font-medium text-gray-700">
                  Occupied: {occupied}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-md"
                  style={{ backgroundColor: "hsl(160.61, 46.92%, 58.63%)" }}
                />
                <span className="font-medium text-gray-700">
                  Available: {available}
                </span>
              </div>
            </div>
          </CardFooter>
        </Card>
      </div>

      <Card className="col-span-full">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-2xl" role="heading" aria-level={2}>Recent Payments</CardTitle>
            <CardDescription>Latest transaction activity</CardDescription>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push('/payments')}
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
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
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
                        {formatCurrency(parseFloat(payment.amount))}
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

      <Card className="col-span-full mt-4">
  <CardHeader className="flex flex-row items-center justify-between">
    <div>
      <CardTitle className="text-2xl" role="heading" aria-level={2}>Recent Bookings</CardTitle>
      <CardDescription>Latest home service & amenity bookings</CardDescription>
    </div>
    <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="gap-2">
                View All
                <ArrowRight className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem
                onClick={() => router.push('/service-bookings')}
                className="gap-2 cursor-pointer"
              >
                <Home className="h-4 w-4" />
                Service Bookings
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => router.push('/amenity-bookings')}
                className="gap-2 cursor-pointer"
              >
                <CalendarDays className="h-4 w-4" />
                Amenity Bookings
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
  </CardHeader>
  <CardContent>
    <div className="rounded-md border overflow-hidden">
      <Table>
        <TableHeader className="bg-gray-50">
          <TableRow>
            <TableHead>Type</TableHead>
            <TableHead>User</TableHead>
            <TableHead>Building</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {dashLoading ? (
            Array.from({ length: 6 }).map((_, i) => (
              <TableRow key={i}>
                <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                <TableCell><Skeleton className="h-8 w-24 rounded-full" /></TableCell>
              </TableRow>
            ))
          ) : (
            [...dashboardData.homeServiceBookings, ...dashboardData.amenityBookings]
              .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
              .slice(0, 10)
              .map((booking: any) => {
                const isHomeService = 'homeService' in booking;
                const isAmenity = 'amenity' in booking;

                const bookingType = isHomeService
                  ? 'HOME_SERVICE'
                  : isAmenity
                  ? 'AMENITY'
                  : 'UNKNOWN';

                const title = isHomeService
                  ? booking.homeService?.title?.en || 'Home Service'
                  : isAmenity
                  ? booking.amenity?.name?.en || 'Amenity'
                  : '—';

                const userName =
                  booking.user
                    ? `${booking.user.firstName?.en || ''} ${booking.user.lastName?.en || ''}`.trim() ||
                      booking.user.email
                    : '—';

                const date = isHomeService
                  ? booking.bookingDate || booking.createdAt
                  : booking.amenityDate || booking.createdAt;

                const status = isHomeService
                  ? booking.homeServiceStatus || 'PENDING'
                  : (() => {
                      const st = booking.amenityBookingStatus || booking.amenityStatus || 'CONFIRMED';
                      return st === 'CONFIRMED' && new Date(date).getTime() < Date.now() ? 'COMPLETED' : st;
                    })();

                return (
                  <TableRow key={booking.id}>
                    <TableCell>
                      <Badge className={getTypeBadgeVariant(bookingType)}>
                        {getTypeLabel(bookingType)}
                      </Badge>
                    </TableCell>

                    <TableCell>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">{userName}</span>
                      </div>
                    </TableCell>

                    <TableCell className="max-w-xs">
                      {booking.building?.name?.[currentLang]}
                    </TableCell>

                    <TableCell className="text-sm">
                      <div className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                        {format(new Date(date), 'dd MMM yyyy • hh:mm a')}
                      </div>
                    </TableCell>

                    <TableCell>
                      <Badge
                        className={cn(
                          status === 'COMPLETED' && 'bg-green-100 text-green-800',
                          status === 'CONFIRMED' && 'bg-blue-100 text-blue-800',
                          status === 'PENDING' && 'bg-yellow-100 text-yellow-800',
                          status === 'CANCELLED' && 'bg-red-100 text-red-800',
                          !['COMPLETED', 'CONFIRMED', 'PENDING', 'CANCELLED'].includes(status) && 'bg-gray-100 text-gray-800'
                        )}
                      >
                        {enumLabel(status)}
                      </Badge>
                    </TableCell>
                  </TableRow>
                );
              })
          )}
          {!dashLoading && 
           [...dashboardData.homeServiceBookings, ...dashboardData.amenityBookings].length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                No recent bookings
              </TableCell>
            </TableRow>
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
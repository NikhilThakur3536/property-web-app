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
import { Bell, Search, CheckCircle, CircleX,  } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import {
  listNotifications,
  markNotificationsAsRead,
  markOneAsRead,
} from '@/redux/slices/domain/notificationSlice';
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

export default function NotificationsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { list: notifications, total, loading, error } = useSelector(
    (state: RootState) => state.notification || {}
  );

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));

  const fetchNotifications = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listNotifications({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
          // You can extend search if backend supports it
        })
      );
    },
    [dispatch]
  );

  const debouncedSearch = useCallback(
    debounce((term: string) => {
      setPage(1);
      fetchNotifications(1);
    }, 500),
    [fetchNotifications]
  );

  useEffect(() => {
    fetchNotifications(page);
  }, [page, fetchNotifications]);

  useEffect(() => {
    if (searchTerm) debouncedSearch(searchTerm);
    return () => debouncedSearch.cancel();
  }, [searchTerm, debouncedSearch]);

  useEffect(() => {
    if (error) toast.error(error);
  }, [error]);

  const handleMarkAllAsRead = async () => {
    const unreadIds = notifications.filter(n => !n.isRead).map(n => n.id);
    if (unreadIds.length === 0) return;

    const result = await dispatch(markNotificationsAsRead({ notificationIds: unreadIds }));

    if (markNotificationsAsRead.fulfilled.match(result)) {
      toast.success('All notifications marked as read');
    } else {
      toast.error(result.payload || 'Failed to mark as read');
    }
  };

  const handleMarkOneAsRead = (id: string) => {
    dispatch(markOneAsRead(id));
    // Optional: optimistic backend sync
    dispatch(markNotificationsAsRead({ notificationIds: [id] })).unwrap().catch(() => {
      // Revert if failed (optional)
      toast.error('Failed to mark notification as read');
    });
  };

  const getTimeAgo = (date: string) => {
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: true });
    } catch {
      return 'Just now';
    }
  };

  return (
    <div className="space-y-8 p-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Notifications</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : total}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-blue-100">
              <Bell className="h-8 w-8 text-blue-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Unread</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : unreadCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-red-100">
              <CircleX className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Read</span>
              <span className="text-4xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : total - unreadCount}
              </span>
            </div>
            <div className="p-3 rounded-xl bg-teal-100">
              <CheckCircle className="h-8 w-8 text-teal-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="p-4">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl font-bold">Notifications</CardTitle>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search notifications..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>

              {unreadCount > 0 && (
                <Button
                  onClick={handleMarkAllAsRead}
                  variant="outline"
                  className="gap-2"
                >
                  <CheckCircle className="h-4 w-4" />
                  Mark All as Read
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          <div className="rounded-md border overflow-hidden">
            <Table>
              <TableHeader className="bg-gray-100">
                <TableRow>
                  <TableHead className="w-10"></TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Message</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 6 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-5 w-5 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-72" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                      <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                      <TableCell className="text-right"><Skeleton className="h-8 w-20 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : notifications.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-16 text-muted-foreground">
                      <div className="flex flex-col items-center gap-3">
                        <Bell className="h-12 w-12 text-gray-300" />
                        <p>No notifications yet</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  notifications.map((notif:any) => (
                    <TableRow
                      key={notif.id}
                      className={!notif.isRead ? 'bg-blue-50/50 font-medium' : ''}
                    >
                      <TableCell>
                        {!notif.isRead ? (
                          <div className="h-3 w-3 rounded-full bg-blue-600" />
                        ) : (
                          <div className="h-3 w-3" />
                        )}
                      </TableCell>
                      <TableCell className="font-medium">
                        {notif.title || 'Untitled'}
                        {!notif.isRead && <Badge className="ml-2" variant="default">New</Badge>}
                      </TableCell>
                      <TableCell className="max-w-md truncate">
                        {notif.message}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{notif.eventType}</Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {getTimeAgo(notif.createdAt)}
                      </TableCell>
                      <TableCell className="text-right">
                        {!notif.isRead && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleMarkOneAsRead(notif.id)}
                          >
                            Mark as Read
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Pagination */}
          <div className="mt-6 flex justify-center">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    onClick={(e) => {
                      e.preventDefault();
                      if (page > 1) setPage(page - 1);
                    }}
                    className={page === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>

                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (page <= 3) pageNum = i + 1;
                  else if (page >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = page - 2 + i;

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
                    className={page === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
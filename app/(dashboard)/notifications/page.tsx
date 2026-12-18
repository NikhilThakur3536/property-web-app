'use client';

import { useEffect, useCallback, useState } from 'react';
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
import { Bell, Search, CheckCircle, CircleX, Settings } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { toast } from 'sonner';
import {
  listNotificationConfigs,
  editNotificationConfig,
  NotificationConfig,
} from '@/redux/actions/domain/notificationConfig'; 
import { listNotifications,markNotificationsAsRead, markOneAsRead } from '@/redux/slices/domain/notificationSlice';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';

const ITEMS_PER_PAGE = 10;

export default function NotificationsTable() {
  const dispatch = useDispatch<AppDispatch>();

  const { list: notifications, total, loading, error } = useSelector(
    (state: RootState) => state.notification || {}
  );

  const [config, setConfig] = useState<NotificationConfig | null>(null);
  const [isConfigLoading, setIsConfigLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const currentLang = useSelector((state: RootState) => (state.language?.code || 'en') as 'en' | 'ar');

  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const totalPages = Math.max(1, Math.ceil(total / ITEMS_PER_PAGE));

  const fetchConfig = useCallback(async () => {
    setIsConfigLoading(true);
    try {
      const result = await dispatch(listNotificationConfigs({ limit: 1, offset: 0 })).unwrap();
      if (result.rows.length > 0) {
        setConfig(result.rows[0]);
      }
    } catch (err: any) {
      toast.error(err || 'Failed to load notification settings');
    } finally {
      setIsConfigLoading(false);
    }
  }, [dispatch]);

  // Save config
  const handleSaveConfig = async () => {
    if (!config) return;

    setIsSaving(true);
    try {
      await dispatch(editNotificationConfig({
        domainEmailNotification: config.domainEmailNotification,
        buildingManagerEmailNotification: config.buildingManagerEmailNotification,
        otherEmailNotification: config.otherEmailNotification,
        domainPushNotification: config.domainPushNotification,
        buildingManagerPushNotification: config.buildingManagerPushNotification,
      })).unwrap();

      toast.success('Notification settings saved successfully');
      setIsDialogOpen(false);
    } catch (err: any) {
      toast.error(err || 'Failed to save settings');
    } finally {
      setIsSaving(false);
    }
  };

  const fetchNotifications = useCallback(
    (currentPage: number, search?: string) => {
      dispatch(
        listNotifications({
          limit: ITEMS_PER_PAGE,
          offset: (currentPage - 1) * ITEMS_PER_PAGE,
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
    dispatch(markNotificationsAsRead({ notificationIds: [id] })).unwrap().catch(() => {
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
    <div className="space-y-4 p-4 sm:p-5">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Total Notifications</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : total}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-100">
              <Bell className="h-6 w-6 text-blue-700" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Unread</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : unreadCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-red-100">
              <CircleX className="h-6 w-6 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-sm">
          <CardContent className="flex items-center justify-between p-4">
            <div className="flex flex-col">
              <span className="text-sm text-muted-foreground">Read</span>
              <span className="text-2xl font-bold">
                {loading ? <Skeleton className="h-10 w-24" /> : total - unreadCount}
              </span>
            </div>
            <div className="p-2.5 rounded-xl bg-teal-100">
              <CheckCircle className="h-6 w-6 text-teal-700" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <CardTitle className="text-lg font-semibold">Notifications</CardTitle>
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative w-full sm:w-auto">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search notifications..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10 w-full sm:w-64"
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

              {/* Settings Icon */}
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      fetchConfig();
                      setIsDialogOpen(true);
                    }} aria-label="Settings" title="Settings">
                    <Settings className="h-5 w-5" />
                  </Button>
                </DialogTrigger>

                <DialogContent className="sm:max-w-md">
                  <DialogHeader>
                    <DialogTitle>Notification Settings</DialogTitle>
                    <DialogDescription>
                      Configure how notifications are sent for your domain.
                    </DialogDescription>
                  </DialogHeader>

                  {isConfigLoading ? (
                    <div className="space-y-6">
                      <Skeleton className="h-10 w-full mb-4" />
                      <Skeleton className="h-10 w-full mb-4" />
                      <Skeleton className="h-10 w-full" />
                    </div>
                  ) : config ? (
                    <div className="space-y-6 py-4">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="domain-email" className="flex flex-col">
                          <span>Domain Email Notifications</span>
                          <span className="text-sm font-normal text-muted-foreground">
                            Send to domain-level recipients
                          </span>
                        </Label>
                        <Switch
                          id="domain-email"
                          checked={config.domainEmailNotification}
                          onCheckedChange={(checked) =>
                            setConfig({ ...config, domainEmailNotification: checked })
                          }
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <Label htmlFor="manager-email" className="flex flex-col">
                          <span>Building Manager Email</span>
                          <span className="text-sm font-normal text-muted-foreground">
                            Notify building managers
                          </span>
                        </Label>
                        <Switch
                          id="manager-email"
                          checked={config.buildingManagerEmailNotification}
                          onCheckedChange={(checked) =>
                            setConfig({ ...config, buildingManagerEmailNotification: checked })
                          }
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <Label htmlFor="domain-push" className="flex flex-col">
                          <span>Domain Push Notifications</span>
                        </Label>
                        <Switch
                          id="domain-push"
                          checked={config.domainPushNotification}
                          onCheckedChange={(checked) =>
                            setConfig({ ...config, domainPushNotification: checked })
                          }
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <Label htmlFor="manager-push" className="flex flex-col">
                          <span>Building Manager Push</span>
                        </Label>
                        <Switch
                          id="manager-push"
                          checked={config.buildingManagerPushNotification}
                          onCheckedChange={(checked) =>
                            setConfig({ ...config, buildingManagerPushNotification: checked })
                          }
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="other-emails">Other Email Recipients</Label>
                        <Input
                          id="other-emails"
                          placeholder="admin@example.com, support@example.com"
                          value={config.otherEmailNotification || ''}
                          onChange={(e) =>
                            setConfig({ ...config, otherEmailNotification: e.target.value || null })
                          }
                        />
                        <p className="text-xs text-muted-foreground">
                          Comma-separated list of additional emails
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-8">
                      No notification configuration found.
                    </p>
                  )}

                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleSaveConfig} disabled={isSaving || !config}>
                      {isSaving ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardHeader>

        {/* Rest of your table remains 100% unchanged */}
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
                    <TableCell colSpan={6} className="text-center py-10 text-muted-foreground">
                      <div className="flex flex-col items-center gap-3">
                        <Bell className="h-12 w-12 text-gray-300" />
                        <p>No notifications yet</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  notifications.map((notif: any) => (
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
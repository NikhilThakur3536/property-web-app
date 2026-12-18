'use client';

import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Globe, User, Bell, CheckCircle, RefreshCw } from "lucide-react"; 
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "@/redux/store";
import { setLanguage } from "@/redux/slices/languageSlice";
import { getProfile } from "@/redux/slices/domainAuthProfile";
import { listNotifications, markNotificationsAsRead } from "@/redux/slices/domain/notificationSlice";
import { toast } from "sonner";
import { SidebarTrigger } from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

import { useTopbarSlotRef, useTopbarSubtitle, useTopbarTitle } from "@/components/DashBoardLayout/PageTitle";

export default function Topbar() {
  const pathname = usePathname();
  const segments = pathname.split("/").filter(Boolean)
  const looksLikeId = (v: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v) || /^\d+$/.test(v)
  const singular = (v: string) => v.replace(/-/g, " ").replace(/ies$/, "y").replace(/s$/, "")
  const last = segments[segments.length - 1] ?? ""
  const parent = segments[segments.length - 2] ?? ""
  // detail pages (/rent/invoices/<uuid>) get "Invoice Details" and /new pages "New Agreement", never the raw id
  const rawTitle = !last
    ? "Dashboard"
    : looksLikeId(last)
      ? `${singular(parent)} details`
      : last === "new" && parent
        ? `new ${singular(parent)}`
        : last.replace(/-/g, " ")
  const pageTitle = useTopbarTitle()
  const subtitle = useTopbarSubtitle()
  const setSlot = useTopbarSlotRef()
  const TITLE_OVERRIDES: Record<string, string> = { useractivity: "User Activity", movein: "Move-In", moveout: "Move-Out" }
  const title = pageTitle ?? (TITLE_OVERRIDES[rawTitle] ?? rawTitle)
  const router = useRouter();

  const dispatch = useDispatch<AppDispatch>();
  const lang = useSelector((state: RootState) => state.language.code);
  const { profile, loading: profileLoading } = useSelector((state: RootState) => state.domainAuthProfile);
  const { list: notifications, total, loading: notifLoading } = useSelector(
    (state: RootState) => state.notification || { list: [], total: 0 }
  );

  useEffect(() => {
    const t = String(title).replace(/\b\w/g, (c) => c.toUpperCase());
    document.title = `${t} | Property Management`;
  }, [title]);

  // Keep the document language and direction in step with the selected language.
  useEffect(() => {
    document.documentElement.lang = lang;
    // UI text is English-only for now, so keep layout direction LTR until translations exist.
    document.documentElement.dir = "ltr";
  }, [lang]);

  const [openLang, setOpenLang] = useState(false);
  const [openNotif, setOpenNotif] = useState(false);

  useEffect(() => {
    if (!profile && !profileLoading) {
      dispatch(getProfile());
    }
  }, [dispatch, profile, profileLoading]);

  useEffect(() => {
    dispatch(listNotifications({ limit: 50, offset: 0 }));
  }, [dispatch]);

  const unreadCount = notifications.filter(n => !n.isRead).length;
  const recentNotifications = notifications.slice(0, 8);

  const getDisplayName = () => {
    if (profile?.name) return profile.name;
    const first = profile?.firstName?.[lang] ?? "";
    const last = profile?.lastName?.[lang] ?? "";
    return first || last ? `${first} ${last}`.trim() : "Loading...";
  };

  const displayName = getDisplayName();
  const displayEmail = profile?.email || "";
  const avatarUrl = profile?.media?.url;

  const handleMarkAllAsRead = async () => {
    const unreadIds = notifications.filter(n => !n.isRead).map(n => n.id);
    if (unreadIds.length === 0) return;

    const result = await dispatch(markNotificationsAsRead({ notificationIds: unreadIds }));
    if (markNotificationsAsRead.fulfilled.match(result)) {
      toast.success("All notifications marked as read");
      dispatch(listNotifications({ limit: 50, offset: 0 }));
    }
  };

  // New refresh handler
  const handleRefresh = () => {
    dispatch(listNotifications({ limit: 50, offset: 0 }));
    toast.success("Notifications refreshed");
  };

  const getTimeAgo = (date: string) => {
    try {
      return formatDistanceToNow(new Date(date), { addSuffix: true });
    } catch {
      return "Just now";
    }
  };

  return (
    <header className="w-full px-4 bg-white">
      <div className="w-full border-b flex items-center justify-between h-14 relative">

        <div className="flex min-w-0 items-center gap-2">
          <SidebarTrigger aria-label="Open menu" className="md:hidden shrink-0" />
          <div className="min-w-0">
            <h1 className="truncate text-lg sm:text-xl font-semibold leading-tight">{String(title).replace(/\b\w/g, (c) => c.toUpperCase())}</h1>
            {subtitle && <div className="hidden truncate text-xs leading-tight text-muted-foreground md:block">{subtitle}</div>}
          </div>
        </div>

        {/* a page's primary actions (Create, Export, …) are placed here */}
        <div ref={setSlot} className="ml-auto mr-3 hidden min-w-0 items-center justify-end gap-2 md:flex" />

        <div className="flex shrink-0 items-center gap-2 sm:gap-6">

          <div className="relative">
            <button
              onClick={() => setOpenLang(!openLang)}
              aria-label="Change language"
              className="flex items-center gap-1 border rounded-md px-2 py-1 bg-white hover:bg-gray-50 transition"
            >
              <Globe className="w-4 h-4" />
              <span className="text-sm font-medium">{lang.toUpperCase()}</span>
            </button>

            {openLang && (
              <div className="absolute right-0 mt-2 w-36 bg-white border rounded-md shadow-lg z-50">
                <button
                  className="w-full text-left px-4 py-2.5 hover:bg-gray-100 text-sm"
                  onClick={() => { dispatch(setLanguage("en")); setOpenLang(false); }}
                >
                  English (EN)
                </button>
                <button
                  className="w-full text-left px-4 py-2.5 hover:bg-gray-100 text-sm"
                  onClick={() => { dispatch(setLanguage("ar")); setOpenLang(false); }}
                >
                  Arabic (AR)
                </button>
              </div>
            )}
          </div>

          <DropdownMenu open={openNotif} onOpenChange={setOpenNotif}>
            <DropdownMenuTrigger asChild>
              <button aria-label="Notifications" className="relative p-2 hover:bg-gray-100 rounded-full transition">
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <Badge
                    className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center text-xs font-bold bg-red-500 text-white border-2 border-white"
                  >
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </Badge>
                )}
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-80 p-0">
              <div className="flex items-center justify-between p-4 border-b">
                <h3 className="font-semibold">Notifications</h3>
                <div className="flex items-center gap-4">
                  <button
                    onClick={handleRefresh}
                    disabled={notifLoading}
                    className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1 disabled:opacity-50"
                    title="Refresh notifications"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${notifLoading ? 'animate-spin' : ''}`} />
                  </button>

                  {unreadCount > 0 && (
                    <button
                      onClick={handleMarkAllAsRead}
                      className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-1"
                    >
                      <CheckCircle className="w-3.5 h-3.5" />
                      Mark all as read
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-96 overflow-y-auto">
                {notifLoading ? (
                  <div className="p-8 text-center text-muted-foreground">
                    Loading notifications...
                  </div>
                ) : recentNotifications.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    <Bell className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                    <p>No notifications yet</p>
                  </div>
                ) : (
                  recentNotifications.map((notif) => (
                    <DropdownMenuItem
                      key={notif.id}
                      className="p-4 border-b last:border-b-0 cursor-pointer hover:bg-gray-50"
                      onSelect={(e) => e.preventDefault()}
                    >
                      <div className="flex gap-3 w-full">
                        <div className="shrink-0">
                          {notif.isRead ? (
                            <div className="w-2 h-2 mt-2 rounded-full bg-gray-400" />
                          ) : (
                            <div className="w-2 h-2 mt-2 rounded-full bg-blue-600" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-sm font-medium ${!notif.isRead ? 'text-foreground' : 'text-muted-foreground'}`}>
                            {notif.title}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                            {notif.message}
                          </p>
                          <p className="text-xs text-muted-foreground mt-2">
                            {getTimeAgo(notif.createdAt)}
                          </p>
                        </div>
                      </div>
                    </DropdownMenuItem>
                  ))
                )}
              </div>

              {total > recentNotifications.length && (
                <div className="p-3 border-t text-center">
                  <button className="text-sm text-blue-600 hover:text-blue-700" onClick={() => router.push('/notifications')}>
                    View all notifications
                  </button>
                </div>
              )}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* User Profile */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden border-2 border-white shadow-sm">
              {profileLoading ? (
                <div className="w-full h-full bg-gray-300 animate-pulse" />
              ) : avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={displayName}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
                  <User className="w-5 h-5 text-white" />
                </div>
              )}
            </div>

            <div className="hidden sm:flex flex-col leading-tight">
              <span className="text-sm font-medium">{displayName}</span>
              <span className="text-xs text-gray-500">{displayEmail || "..."}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
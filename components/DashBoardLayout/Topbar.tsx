'use client';

import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Globe, User } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import type { RootState, AppDispatch } from "@/redux/store";
import { setLanguage } from "@/redux/slices/languageSlice";
import { getProfile } from "@/redux/slices/domainAuthProfile"; 
export default function Topbar() {
  const pathname = usePathname();
  const title = pathname.split("/").filter(Boolean).pop()?.replace(/-/g, " ") || "Dashboard";

  const dispatch = useDispatch<AppDispatch>();
  const lang = useSelector((state: RootState) => state.language.code);
  const { profile, loading } = useSelector((state: RootState) => state.domainAuthProfile);

  const [open, setOpen] = useState(false);

  // Fetch profile on mount
  useEffect(() => {
    if (!profile && !loading) {
      dispatch(getProfile());
    }
  }, [dispatch, profile, loading]);

  const displayName = profile?.name || "Loading...";
  const displayEmail = profile?.email || "";
  const avatarUrl = profile?.media?.url;

  return (
    <div className="w-full px-4 bg-white">
      <div className="w-full border-b flex items-center justify-between h-16 relative">

        <div className="text-xl font-semibold capitalize">{title}</div>

        <div className="flex items-center gap-6">

          {/* Language Switcher */}
          <div className="relative">
            <button
              onClick={() => setOpen(!open)}
              className="flex items-center gap-1 border rounded-md px-2 py-1 bg-white hover:bg-gray-50"
            >
              <Globe className="w-4 h-4" />
              <span className="text-sm font-medium">{lang}</span>
            </button>

            {open && (
              <div className="absolute right-0 mt-2 w-28 bg-white border rounded-md shadow-md z-20">
                <button
                  className="w-full text-left px-3 py-2 hover:bg-gray-100"
                  onClick={() => { dispatch(setLanguage("en")); setOpen(false); }}
                >
                  English (EN)
                </button>
                <button
                  className="w-full text-left px-3 py-2 hover:bg-gray-100"
                  onClick={() => { dispatch(setLanguage("ar")); setOpen(false); }}
                >
                  Arabic (AR)
                </button>
              </div>
            )}
          </div>

          {/* Dynamic User Info */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden border-2 border-white shadow-sm">
              {loading ? (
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

            <div className="flex flex-col leading-tight">
              <span className="text-sm font-medium">{displayName}</span>
              <span className="text-xs text-gray-500">{displayEmail || "..."}</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
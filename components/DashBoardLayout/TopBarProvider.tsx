'use client';

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch } from "@/redux/store";
import { getProfile } from "@/redux/slices/domainAuthProfile";
import { listNotifications } from "@/redux/slices/domain/notificationSlice";
import { RootState } from "@/redux/store";

export default function TopbarDataProvider({ children }: { children: React.ReactNode }) {
  const dispatch = useDispatch<AppDispatch>();
  
  const { profile, loading: profileLoading } = useSelector((state: RootState) => state.domainAuthProfile);
  const { list: notifications, loading: notifLoading } = useSelector((state: RootState) => state.notification);

  useEffect(() => {
    if (!profile && !profileLoading) {
      dispatch(getProfile());
    }
  }, [dispatch]);

  useEffect(() => {
    if (notifications.length === 0 && !notifLoading) {
      dispatch(listNotifications({ limit: 50, offset: 0 }));
    }
  }, [dispatch]);

  useEffect(() => {
    const interval = setInterval(() => {
      dispatch(listNotifications({ limit: 50, offset: 0 }));
    }, 60000); 

    return () => clearInterval(interval);
  }, [dispatch]);

  return <>{children}</>;
}
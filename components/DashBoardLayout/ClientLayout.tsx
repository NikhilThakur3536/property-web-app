"use client";

import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/DashBoardLayout/Sidebar";
import { Provider } from "react-redux";
import { Toaster } from "sonner";
import { store } from "@/redux/store";
import { PermissionsProvider } from "@/components/finance/permissions";
import { PageTitleProvider } from "@/components/DashBoardLayout/PageTitle";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export function ClientLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [authed, setAuthed] = useState(false);

  useEffect(() => {
    const check = () => {
      const token =
        localStorage.getItem("authToken") ||
        localStorage.getItem("superAdminToken") ||
        localStorage.getItem("domainToken");
      if (!token || token === "null") {
        setAuthed(false);
        router.replace("/");
      } else {
        setAuthed(true);
      }
    };
    check();
    // Re-check when the page is restored from the back/forward cache.
    window.addEventListener("pageshow", check);
    return () => window.removeEventListener("pageshow", check);
  }, [router]);

  if (!authed) return null;

  return (
     <Provider store={store}>
    <PermissionsProvider>
    <PageTitleProvider>
    <SidebarProvider>
      <Toaster richColors position="bottom-right" />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        Skip to main content
      </a>
      <div className="flex h-screen w-screen">
        <AppSidebar />
        <main id="main-content" className="flex-1 overflow-auto" >{children}</main>
      </div>
    </SidebarProvider>
    </PageTitleProvider>
    </PermissionsProvider>
    </Provider>
  );
}

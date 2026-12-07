"use client";

import { SidebarProvider } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/DashBoardLayout/Sidebar";
import { Provider } from "react-redux";
import { Toaster } from "sonner";
import { store } from "@/redux/store";
import { PermissionsProvider } from "@/components/finance/permissions";

export function ClientLayout({ children }: { children: React.ReactNode }) {
  return (
     <Provider store={store}>
    <PermissionsProvider>
    <SidebarProvider>
      <Toaster richColors position="bottom-right" />
      <div className="flex h-screen w-screen">
        <AppSidebar />
        <main className="flex-1 overflow-auto" >{children}</main>
      </div>
    </SidebarProvider>
    </PermissionsProvider>
    </Provider>
  );
}

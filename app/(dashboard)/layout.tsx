import { ClientLayout } from "@/components/DashBoardLayout/ClientLayout";
import Topbar from "@/components/DashBoardLayout/Topbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClientLayout>
      <Topbar />
      <div className="flex-1">{children}</div>
    </ClientLayout>
  );
}

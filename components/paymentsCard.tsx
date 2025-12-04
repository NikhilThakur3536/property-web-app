"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/redux/store";
import { getHomeSummary } from "@/redux/actions/domainAnalytics";
import { listPayments } from "@/redux/actions/domain/payment"; // Add this import
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Filler,
} from "chart.js";
import { CreditCard, TrendingUp } from "lucide-react";

ChartJS.register(LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Filler);

export default function PaymentMetricCards() {
  const dispatch = useDispatch<AppDispatch>();
  
  const { homeSummary, homeSummaryLoading } = useSelector(
    (state: RootState) => state.domainAnalytics
  );

  const { payments = [], loading: paymentsLoading } = useSelector(
    (state: RootState) => state.payment || {}
  );

  useEffect(() => {
    dispatch(getHomeSummary({ domainId: "your-domain-id" }));
    // Fetch latest 5 payments
    dispatch(listPayments({ limit: 5, offset: 0 }));
  }, [dispatch]);

  const n = (val: number | undefined) => val ?? 0;

  const trendUp = [10, 14, 12, 18, 22, 20];
  const trendFlat = [20, 20, 20, 20, 20, 20];
  const trendSlightUp = [15, 16, 15, 17, 19, 22];

  const data = [
    {
      heading: "Total Properties",
      content: n(homeSummary?.totalProperties?.count).toLocaleString(),
      comparison:
        homeSummary?.totalProperties?.thisMonth === 0
          ? "No change"
          : `+${n(homeSummary?.totalProperties?.thisMonth)}`,
      isPositive: true,
      footer: "This month",
      chart: trendFlat,
    },
    {
      heading: "Total Amenities",
      content: n(homeSummary?.totalAmenities?.count).toLocaleString(),
      comparison: `+${n(homeSummary?.totalAmenities?.thisMonth)}`,
      isPositive: true,
      footer: "New this month",
      chart: trendSlightUp,
    },
    {
      heading: "Home Services",
      content: n(homeSummary?.totalHomeServices?.count).toLocaleString(),
      comparison: `+${n(homeSummary?.totalHomeServices?.thisMonth)}`,
      isPositive: true,
      footer: "Active services",
      chart: trendUp,
    },
    {
      heading: "Total Buildings",
      content: n(homeSummary?.totalBuildings?.count).toLocaleString(),
      comparison:
        homeSummary?.totalBuildings?.thisMonth === 0
          ? "No change"
          : `+${n(homeSummary?.totalBuildings?.thisMonth)}`,
      isPositive: true,
      footer: "Managed buildings",
      chart: trendFlat,
    },
    {
      heading: "Total Users",
      content: n(homeSummary?.totalUsers).toLocaleString(),
      comparison: "+13",
      isPositive: true,
      footer: "Residents & managers",
      chart: trendUp,
    },
  ];

  // Format payment for display
  const formatPayment = (p: any) => ({
    user: p.user ? `${p.user.firstName?.en || ''} ${p.user.lastName?.en || ''}`.trim() || p.user.email : 'Unknown',
    amount: `AED ${parseFloat(p.amount).toFixed(2)}`,
    type: p.type === 'AMENITY' ? 'Amenity' : p.type === 'HOME_SERVICE' ? 'Service' : p.type,
    status: p.paymentStatus,
    isSuccess: p.paymentStatus === 'COMPLETED',
  });

  const latestPayments = payments.slice(0, 7).map(formatPayment);

  if (homeSummaryLoading) {
    return <div className="text-center py-8 text-gray-500">Loading dashboard...</div>;
  }

  return (
    <div className="flex flex-col w-full h-full gap-6">
      {/* Original Metric Cards */}
      {/* <div className="flex flex-col w-full gap-4">
        {data.map((item, i) => {
          const chartData = {
            labels: item.chart.map((_, i) => i.toString()),
            datasets: [
              {
                data: item.chart,
                borderColor: item.isPositive ? "#10B981" : "#EF4444",
                backgroundColor: item.isPositive
                  ? "rgba(16, 185, 129, 0.15)"
                  : "rgba(239, 68, 68, 0.15)",
                fill: true,
                tension: 0.4,
                borderWidth: 2,
                pointRadius: 0,
              },
            ],
          };

          const chartOptions = {
            responsive: true,
            plugins: { legend: { display: false }, tooltip: { enabled: false } },
            scales: { x: { display: false }, y: { display: false } },
          };

          return (
            <div
              key={i}
              className={`p-3 flex items-center justify-between bg-white rounded-lg shadow-sm border ${
                i !== data.length - 1 ? "border-b border-gray-200" : ""
              }`}
            >
              <div className="flex flex-col gap-1">
                <h2 className="text-base font-semibold text-gray-800">
                  {item.heading}
                </h2>

                <div className="flex items-center gap-2">
                  <p className="text-2xl font-bold">{item.content}</p>

                  <span
                    className={`px-2.5 py-1 text-xs font-semibold rounded-full ${
                      item.isPositive
                        ? "bg-emerald-100 text-emerald-700"
                        : "bg-red-100 text-red-700"
                    }`}
                  >
                    {item.comparison}
                  </span>
                </div>

                <p className="text-xs text-gray-500">{item.footer}</p>
              </div>

              <div className="w-28 h-16">
                <Line data={chartData} options={chartOptions} />
              </div>
            </div>
          );
        })}
      </div> */}

      {/* New: Latest 5 Payments */}
      <div className="bg-white rounded-lg shadow-sm border">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CreditCard className="h-5 w-5 text-emerald-600" />
              <h3 className="font-semibold text-gray-900">Latest Payments</h3>
              {latestPayments.some(p => p.isSuccess) && (
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              )}
            </div>
            <span className="text-xs text-gray-500">
              {paymentsLoading ? 'Loading...' : `${latestPayments.length} recent`}
            </span>
          </div>
        </div>

        <div className="divide-y divide-gray-100">
          {latestPayments.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-sm">
              No payments yet
            </div>
          ) : (
            latestPayments.map((payment, i) => (
              <div key={i} className="p-4 flex items-center justify-between hover:bg-gray-50 transition">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                    payment.isSuccess ? 'bg-emerald-100' : 'bg-[#E69200]/30'
                  }`}>
                    <CreditCard className={`h-5 w-5 ${
                      payment.isSuccess ? 'text-emerald-700' : 'text-orange-700'
                    }`} />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{payment.user}</p>
                    <p className="text-xs text-gray-500">{payment.type}</p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="font-semibold text-gray-900">{payment.amount}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    payment.isSuccess
                      ? 'bg-green-100 text-green-700'
                      : 'bg-[#E69200]/10 text-orange-700'
                  }`}>
                    {payment.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
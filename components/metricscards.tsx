"use client";

import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/redux/store";
import { getHomeSummary } from "@/redux/actions/domainAnalytics";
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

ChartJS.register(LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Filler);

export default function MetricCards() {
  const dispatch = useDispatch<AppDispatch>();
  const { homeSummary, homeSummaryLoading } = useSelector(
    (state: RootState) => state.domainAnalytics
  );

  useEffect(() => {
    dispatch(getHomeSummary({ domainId: "your-domain-id" })); 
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

  if (homeSummaryLoading) {
    return <div className="text-center py-8 text-gray-500">Loading...</div>;
  }

  return (
    <div className="flex flex-col w-full h-full gap-4">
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
          plugins: { legend: { display: false }, tooltip: { enabled: false }, dottedBackground: false, },
          scales: { x: { display: false }, y: { display: false } },
        };

        return (
          <div
            key={i}
            className={`p-2 flex items-center justify-between ${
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
                  className={`px-2 py-0.5 text-xs font-semibold rounded-md ${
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

            <div className="w-24 h-16">
              <Line data={chartData} options={chartOptions} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
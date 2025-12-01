"use client";

import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Filler
} from "chart.js";

ChartJS.register(
  LineElement,
  PointElement,
  CategoryScale,
  LinearScale,
  Tooltip,
  Filler
);

export default function MetricCards() {
  const data = [
    {
      heading: "Total Users",
      content: "12,450",
      comparison: "+8.2%",
      footer: "Since Last Month",
      chart: [10, 14, 12, 18, 22, 20],
    },
    {
      heading: "Active Sessions",
      content: "3,980",
      comparison: "-2.4%",
      footer: "User Engagement",
      chart: [30, 28, 32, 29, 25, 27],
    },
    {
      heading: "Revenue",
      content: "$24,700",
      comparison: "+12.5%",
      footer: "Monthly Growth",
      chart: [12, 18, 22, 20, 25, 30],
    },
    {
      heading: "Bounce Rate",
      content: "34%",
      comparison: "-3.1%",
      footer: "Site Performance",
      chart: [40, 38, 35, 36, 34, 33],
    },
    {
      heading: "New Signups",
      content: "1,240",
      comparison: "+5.6%",
      footer: "Traffic Insight",
      chart: [5, 7, 9, 8, 12, 14],
    },
  ];

  return (
    <div className="flex flex-col w-full h-full gap-4">
      {data.map((item, i) => {
        const chartData = {
          labels: item.chart.map((_, i) => i.toString()),
          datasets: [
            {
              data: item.chart,
              borderColor: item.comparison.includes("+") ? "#10B981" : "#EF4444",
              backgroundColor: item.comparison.includes("+")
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
          <div key={i} className={`p-2 flex items-center justify-between  ${
          i !== data.length - 1 ? "border-b border-gray-200" : ""}`}>
            
            {/* LEFT SIDE */}
            <div className="flex flex-col gap-1">
              <h2 className="text-base font-semibold text-gray-800">
                {item.heading}
              </h2>

              <div className="flex items-center gap-2">
                <p className="text-2xl font-bold">{item.content}</p>

                <span
                  className={`px-2 py-0.5 text-xs font-semibold rounded-md ${
                    item.comparison.includes("+")
                      ? "bg-emerald-100 text-emerald-700"
                      : "bg-red-100 text-red-700"
                  }`}
                >
                  {item.comparison}
                </span>
              </div>

              <p className="text-xs text-gray-500">{item.footer}</p>
            </div>

            {/* RIGHT SIDE - MINI CHART */}
            <div className="w-24 h-16">
              <Line data={chartData} options={chartOptions} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
  ChartOptions,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { format, subDays } from 'date-fns';
import type { ChartData } from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

ChartJS.register({
  id: 'dottedBackground',
  afterDatasetsDraw(chart: any) {
    const {
      ctx,
      chartArea: { left, top, right, bottom },
    } = chart;
    if (!left || !top) return;

    ctx.save();
    ctx.fillStyle = 'rgba(156, 163, 175, 0.28)';
    const spacing = 10;
    const radius = .9;

    for (let x = left; x <= right; x += spacing) {
      for (let y = top; y <= bottom; y += spacing) {
        const offsetX = Math.floor(y / spacing) % 2 === 0 ? spacing / 2 : 0;
        ctx.beginPath();
        ctx.arc(x + offsetX, y, radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  },
});

export default function AmenitiesVsHomeServiceChart() {
  const [filter, setFilter] = useState<'today' | 'yesterday' | '7days'>('7days');

  const getLabels = (): string[] => {
    if (filter === 'today' || filter === 'yesterday') {
      return ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '23:59'];
    }
    return Array.from({ length: 7 }, (_, i) =>
      format(subDays(new Date(), 6 - i), 'MMM dd')
    );
  };

  const amenitiesData: number[] =
    filter === 'today'
      ? [12, 19, 15, 25, 22, 30, 28, 35, 40, 55, 68, 72, 80, 85, 90, 88, 82, 75, 70, 65, 60, 55, 45, 38]
      : filter === 'yesterday'
        ? [45, 48, 55, 70, 85, 78, 65]
        : [320, 380, 410, 490, 550, 620, 680];

  const homeServiceData: number[] =
    filter === 'today'
      ? [8, 12, 10, 18, 20, 25, 30, 38, 45, 58, 65, 70, 75, 80, 82, 78, 72, 68, 62, 55, 48, 42, 35, 30]
      : filter === 'yesterday'
        ? [35, 38, 45, 60, 75, 70, 58]
        : [280, 310, 340, 390, 450, 480, 520];

  const data: ChartData<'line'> = {
    labels: getLabels(),
    datasets: [
      {
        label: 'Amenities',
        data: amenitiesData,
        borderColor: '#f59e0b',
        backgroundColor: 'transparent',
        fill: false,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: '#f59e0b',
        borderWidth: 3,
      },
      {
        label: 'Home Services',
        data: homeServiceData,
        borderColor: '#10b981',
        backgroundColor: (context) => {
          const chart = context.chart;
          const { ctx, chartArea } = chart;
          if (!chartArea) return 'rgba(16, 185, 129, 0.1)';

          const gradient = ctx.createLinearGradient(0, chartArea.bottom, 0, chartArea.top);
          gradient.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
          gradient.addColorStop(1, 'rgba(16, 185, 129, 0.05)');
          return gradient;
        },
        fill: true,
        tension: 0.4,
        pointRadius: 3,
        pointBackgroundColor: '#10b981',
        borderWidth: 3,
      },
    ],
  };

  const options: ChartOptions<'line'> = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display:false
      },
      tooltip: {
        mode: 'nearest',
        intersect: false,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          display: false, 
        },
        ticks: {
          font: { size: 12 },
          color: '#374151',
          padding: 8,
          stepSize: 20,
          maxTicksLimit: 6,
        },
      },
      x: {
        grid: { display: false },
        ticks: {
          font: { size: 12 },
          color: '#374151',
          padding: 10,
          maxRotation: 0,
        },
      },
    },
  };

  return (
    <div className="h-full flex flex-col bg-transparent">
      <div className="flex justify-between items-center mb-3">
        <h3 className="text-sm font-semibold text-gray-800">Amenities vs Home Services</h3>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-md text-xs">
          {(['today', 'yesterday', '7days'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1 rounded transition font-medium ${
                filter === f
                  ? 'bg-white text-amber-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              {f === '7days' ? '7D' : f === 'today' ? 'Today' : 'Yest'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <Line data={data} options={options} />
      </div>
    </div>
  );
}
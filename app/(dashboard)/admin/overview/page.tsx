import MetricCards from "@/components/metricscards";
import PaymentMetricCards from "@/components/paymentsCard";
import TowersPerBuildingRadialChart from "@/components/radialChart";
import AmenitiesVsHomeServiceChart from "@/components/revenuechart";

export default function Overview() {
  return (
    <div className="w-full h-[98vh] p-6">
      <div className="grid grid-cols-12 grid-rows-2 gap-6 h-full">
        <div className="col-span-4 row-span-1 bg-white border border-gray-200 rounded-xl p-5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <MetricCards />
        </div>

        <div className="col-span-8 row-span-1 bg-white border border-gray-200 rounded-xl p-6 overflow-hidden">
          <AmenitiesVsHomeServiceChart />
        </div>

        <div className="col-span-8 row-span-1 border border-gray-200 rounded-xl p-6 overflow-hidden">
            <TowersPerBuildingRadialChart/>
        </div>


        <div className="col-span-4 row-span-1 bg-white border border-gray-200 rounded-xl p-5 overflow-y-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <PaymentMetricCards/>
        </div>
        
      </div>
    </div>
  );
}
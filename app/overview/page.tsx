import MetricCards from "@/components/metricscards";
import AmenitiesVsHomeServiceChart from "@/components/revenuechart";

export default function Overview () {
    return(
        <div className="w-full h-[90vh] p-4 overflow-y-hidden">
           <div className="w-full h-full grid grid-cols-12 gap-4 row-auto">
                <div className="overflow-y-auto col-span-4 border border-grey/30 rounded-lg px-4 py-4 h-[350px] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    <MetricCards/>
                </div>
                <div className="col-span-8 border border-grey/30 rounded-lg p-6 row-span-25 h-[350px] overflow-hidden">
                    <AmenitiesVsHomeServiceChart/>
                </div>
           </div>
        </div>
    )
}
'use client';

import { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { TrendingUp } from 'lucide-react';
import { LabelList, RadialBar, RadialBarChart } from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { AppDispatch, RootState } from '@/redux/store';
import { listDomainBuildings } from '@/redux/actions/domainBuilding';
import { listDomainBuildingTowers } from '@/redux/actions/domainBuildingTower';

const chartConfig = {
  towers: {
    label: 'Towers',
  },
} satisfies ChartConfig;

export default function TowersPerBuildingRadialChart() {
  const dispatch = useDispatch<AppDispatch>();

  const buildings = useSelector((state: RootState) => state.domainBuilding.buildings || []);
  const buildingLoading = useSelector((state: RootState) => state.domainBuilding.loading);

  const towerState = useSelector((state: RootState) => state.domainBuildingTower);
  const lastFetchedBuildingId = towerState.towers.length > 0 ? towerState.towers[0]?.buildingId : null;

  const towersByBuilding = useMemo(() => {
    const map: Record<string, number> = {};
    buildings.forEach(b => (map[b.id] = 0));

    if (lastFetchedBuildingId && towerState.totalCount > 0) {
      map[lastFetchedBuildingId] = towerState.totalCount;
    }

    return map;
  }, [buildings, lastFetchedBuildingId, towerState.totalCount]);

  useEffect(() => {
    dispatch(listDomainBuildings({ domainId: 'your-domain-id' }));
  }, [dispatch]);

  useEffect(() => {
    if (buildings.length > 0) {
      buildings.forEach((building, i) => {
        setTimeout(() => {
          dispatch(
            listDomainBuildingTowers({
              domainId: 'your-domain-id',
              buildingId: building.id,
              limit: 100,
            })
          );
        }, i * 100);
      });
    }
  }, [buildings, dispatch]);

  const chartData = buildings
    .map((building) => ({
      name: building.name?.en || 'Unnamed',
      towers: towersByBuilding[building.id] || 0,
      fill: getColor(building.id),
    }))
    .filter(item => item.towers > 0) 
    .slice(0, 6); 

  // Simple color generator
  function getColor(id: string) {
    const colors = [
      'var(--chart-1)',
      'var(--chart-2)',
      'var(--chart-3)',
      'var(--chart-4)',
      'var(--chart-5)',
      'var(--chart-6)',
    ];
    return colors[id.charCodeAt(id.length - 1) % colors.length];
  }

  const totalTowers = chartData.reduce((sum, item) => sum + item.towers, 0);

  if (buildingLoading) {
    return (
      <Card className="flex flex-col">
        <CardContent className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Loading towers...</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col">
      <CardHeader className="items-center pb-0">
        <CardTitle>Towers per Building</CardTitle>
        <CardDescription>Active buildings with towers</CardDescription>
      </CardHeader>

      <CardContent className="flex-1 pb-0">
        <ChartContainer
          config={chartConfig}
          className="mx-auto aspect-square max-h-[300px]"
        >
          <RadialBarChart
            data={chartData}
            startAngle={-90}
            endAngle={380}
            innerRadius={60}
            outerRadius={130}
          >
            <ChartTooltip
              cursor={false}
              content={<ChartTooltipContent hideLabel nameKey="name" />}
            />
            <RadialBar
              dataKey="towers"
              cornerRadius={10}
              background
            >
              <LabelList
                dataKey="name"
                position="insideStart"
                className="fill-white capitalize mix-blend-luminosity font-medium"
                fontSize={12}
              />
              <LabelList
                dataKey="towers"
                position="center"
                className="fill-white font-bold text-lg"
                formatter={(value: number) => `${value}`}
              />
            </RadialBar>
          </RadialBarChart>
        </ChartContainer>
      </CardContent>

      <CardFooter className="flex-col gap-2 text-sm">
        <div className="flex items-center gap-2 font-medium leading-none">
          Total {totalTowers} towers across {chartData.length} buildings
          {totalTowers > 10 && <TrendingUp className="h-4 w-4" />}
        </div>
        <div className="text-muted-foreground leading-none">
          Showing top active buildings
        </div>
      </CardFooter>
    </Card>
  );
}
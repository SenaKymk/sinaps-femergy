import { CircleDollarSign, CloudSun, Network, PlugZap, Sun, Waves, Wind } from "lucide-react";
import { ForecastChart } from "@/components/ForecastChart";
import { MetricCard } from "@/components/MetricCard";
import { ScoreCard } from "@/components/ScoreCard";
import { formatNumber } from "@/lib/scoring";
import type { ForecastPoint, Plant, ScenarioControls, SimulationResult } from "@/lib/types";

interface DashboardScreenProps {
  selectedPlant: Plant;
  controls: ScenarioControls;
  simulation: {
    forecast: ForecastPoint[];
    result: SimulationResult;
  };
  windTotal: number;
  solarTotal: number;
  hydroTotal: number;
}

export function DashboardScreen({
  selectedPlant,
  controls,
  simulation,
  windTotal,
  solarTotal,
  hydroTotal
}: DashboardScreenProps) {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Beklenen toplam üretim"
          value={`${formatNumber(simulation.result.totalProductionMWh, 0)} MWh`}
          detail={`${selectedPlant.type} ağırlıklı tahmin.`}
          icon={CloudSun}
          tone="green"
        />
        <MetricCard
          title="Rüzgar katkısı"
          value={`${formatNumber(windTotal, 0)} MWh`}
          detail={`Toplam üretimin %${formatNumber((windTotal / Math.max(1, simulation.result.totalProductionMWh)) * 100, 0)} bölümü.`}
          icon={Wind}
          tone="green"
        />
        <MetricCard
          title="Elektrik piyasa fiyatı"
          value={`${formatNumber(simulation.forecast[14]?.price ?? 0, 0)} $/MWh`}
          detail="Gün ortası referans."
          icon={CircleDollarSign}
          tone="yellow"
        />
        <MetricCard
          title="Şebeke limiti"
          value={`${controls.gridLimitMW} MW`}
          detail={`Enerji kaybı riski: ${formatNumber(simulation.result.lostEnergyMWh, 1)} MWh`}
          icon={Network}
          tone="blue"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <ScoreCard
          score={simulation.result.femergyScore}
          subtitle={`${selectedPlant.city} lokasyonundaki ${selectedPlant.name} için işletme skoru.`}
        />
        <ForecastChart data={simulation.forecast} />
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard title="Güneş üretimi" value={`${formatNumber(solarTotal, 0)} MWh`} icon={Sun} tone="yellow" />
        <MetricCard title="Rüzgar üretimi" value={`${formatNumber(windTotal, 0)} MWh`} icon={Wind} tone="green" />
        <MetricCard title="HES üretimi" value={`${formatNumber(hydroTotal, 0)} MWh`} icon={Waves} tone="blue" />
      </div>
    </div>
  );
}

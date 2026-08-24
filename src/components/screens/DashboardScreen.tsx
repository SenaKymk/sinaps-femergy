import { BatteryCharging, CircleDollarSign, CloudSun, Network, Sun, Waves, Wind } from "lucide-react";
import { ForecastChart } from "@/components/ForecastChart";
import { MetricCard } from "@/components/MetricCard";
import { ModelPredictionPanel } from "@/components/model/ModelPredictionPanel";
import { ScoreCard } from "@/components/ScoreCard";
import { WeatherPanel } from "@/components/weather/WeatherPanel";
import { formatNumber, formatOperationalPercent } from "@/lib/scoring";
import type { ForecastPoint, ModelPrediction, Plant, PlantWeather, ScenarioControls, SimulationResult } from "@/lib/types";

interface DashboardScreenProps {
  selectedPlant: Plant;
  controls: ScenarioControls;
  simulation: {
    forecast: ForecastPoint[];
    result: SimulationResult;
  };
  weather: PlantWeather | null;
  weatherError?: string;
  weatherLoading: boolean;
  modelPrediction: ModelPrediction | null;
  modelPredictionError?: string;
  modelPredictionLoading: boolean;
  isWeatherDrivenSimulation: boolean;
  windTotal: number;
  solarTotal: number;
  hydroTotal: number;
  onRefreshWeather: () => void;
  onRefreshModelPrediction: () => void;
}

export function DashboardScreen({
  selectedPlant,
  controls,
  simulation,
  weather,
  weatherError,
  weatherLoading,
  modelPrediction,
  modelPredictionError,
  modelPredictionLoading,
  isWeatherDrivenSimulation,
  windTotal,
  solarTotal,
  hydroTotal,
  onRefreshWeather,
  onRefreshModelPrediction
}: DashboardScreenProps) {
  const batteryThroughput = simulation.forecast.reduce((sum, point) => sum + point.batteryCharge + point.batteryDischarge, 0);
  const resourceMetric =
    selectedPlant.type === "RES"
      ? {
          title: "Rüzgar katkısı",
          value: `${formatNumber(windTotal, 1)} MWh`,
          detail: `Toplam üretimin %${formatNumber((windTotal / Math.max(1, simulation.result.totalProductionMWh)) * 100, 1)} bölümü.`,
          icon: Wind,
          tone: "green" as const
        }
      : selectedPlant.type === "HES"
        ? {
            title: "HES katkısı",
            value: `${formatNumber(hydroTotal, 1)} MWh`,
            detail: `Toplam üretimin %${formatNumber((hydroTotal / Math.max(1, simulation.result.totalProductionMWh)) * 100, 1)} bölümü.`,
            icon: Waves,
            tone: "blue" as const
          }
        : selectedPlant.type === "BATARYA"
          ? {
              title: "Batarya çevrimi",
              value: `${formatNumber(batteryThroughput, 1)} MWh`,
              detail: "Şarj ve deşarj toplamı.",
              icon: BatteryCharging,
              tone: "pink" as const
            }
          : {
              title: selectedPlant.type === "HIBRIT" ? "Güneş + depolama katkısı" : "Güneş katkısı",
              value: `${formatNumber(solarTotal, 1)} MWh`,
              detail: `Toplam üretimin %${formatNumber((solarTotal / Math.max(1, simulation.result.totalProductionMWh)) * 100, 1)} bölümü.`,
              icon: Sun,
              tone: "yellow" as const
            };
  const resourceCards = [
    selectedPlant.type === "RES"
      ? <MetricCard key="wind" title="Rüzgar üretimi" value={`${formatNumber(windTotal, 1)} MWh`} icon={Wind} tone="green" />
      : null,
    selectedPlant.type === "GES" || selectedPlant.type === "HIBRIT"
      ? <MetricCard key="solar" title="Güneş üretimi" value={`${formatNumber(solarTotal, 1)} MWh`} icon={Sun} tone="yellow" />
      : null,
    selectedPlant.type === "HES"
      ? <MetricCard key="hydro" title="HES üretimi" value={`${formatNumber(hydroTotal, 1)} MWh`} icon={Waves} tone="blue" />
      : null,
    selectedPlant.type === "HIBRIT" || selectedPlant.type === "BATARYA"
      ? (
          <MetricCard
            key="battery"
            title="Batarya kullanımı"
            value={`%${formatOperationalPercent(simulation.result.batteryUtilization)}`}
            detail={`${controls.batteryCapacityMWh} MWh senaryo kapasitesi.`}
            icon={BatteryCharging}
            tone="pink"
          />
        )
      : null
  ].filter(Boolean);

  return (
    <div className="space-y-6">
      <WeatherPanel
        selectedPlant={selectedPlant}
        weather={weather}
        loading={weatherLoading}
        error={weatherError}
        onRefresh={onRefreshWeather}
      />

      {selectedPlant.id === "bandirma-hibrit-bess" ? (
        <ModelPredictionPanel
          prediction={modelPrediction}
          loading={modelPredictionLoading}
          error={modelPredictionError}
          onRefresh={onRefreshModelPrediction}
        />
      ) : null}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Beklenen toplam üretim"
          value={`${formatNumber(simulation.result.totalProductionMWh, 1)} MWh`}
          detail={isWeatherDrivenSimulation ? "Canlı hava tahminine dayalı üretim." : `${selectedPlant.type} ağırlıklı demo tahmin.`}
          icon={CloudSun}
          tone="green"
        />
        <MetricCard {...resourceMetric} />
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
        <ForecastChart data={simulation.forecast} source={isWeatherDrivenSimulation ? "weather" : "demo"} />
      </div>

      {resourceCards.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{resourceCards}</div> : null}
    </div>
  );
}

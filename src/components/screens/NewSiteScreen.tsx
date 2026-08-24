import type { Dispatch, SetStateAction } from "react";
import { BatteryCharging, CloudSun, Gauge, Network, RefreshCw, Sun, Wind } from "lucide-react";
import { NumberInput } from "@/components/forms/NumberInput";
import { DynamicTurkeyMap } from "@/components/map/DynamicTurkeyMap";
import { MetricCard } from "@/components/MetricCard";
import { cityCoordinates, type NewSiteConfig } from "@/lib/newSite";
import { formatNumber, formatOperationalPercent, formatScore } from "@/lib/scoring";
import type { ForecastPoint, Plant, SimulationResult } from "@/lib/types";

interface NewSiteScreenProps {
  selectedPlant: Plant;
  newSiteConfig: NewSiteConfig;
  newSitePlant: Plant;
  newSitePosition: { lat: number; lng: number } | null;
  newSiteAnalyzed: boolean;
  newSiteSimulation: {
    forecast: ForecastPoint[];
    result: SimulationResult;
  };
  onActivateNewSite: () => void;
  onAnalyzedChange: Dispatch<SetStateAction<boolean>>;
  onConfigChange: Dispatch<SetStateAction<NewSiteConfig>>;
  onPositionChange: Dispatch<SetStateAction<{ lat: number; lng: number } | null>>;
}

export function NewSiteScreen({
  selectedPlant,
  newSiteConfig,
  newSitePlant,
  newSitePosition,
  newSiteAnalyzed,
  newSiteSimulation,
  onActivateNewSite,
  onAnalyzedChange,
  onConfigChange,
  onPositionChange
}: NewSiteScreenProps) {
  return (
    <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
      <section className="panel rounded-lg p-5">
        <p className="text-xs uppercase text-femergy-teal">Yeni kurulacak alan</p>
        <h2 className="mt-2 text-xl font-semibold text-white">Haritada pin bırak veya şehir seç</h2>
        <div className="mt-5 grid gap-4">
          <label className="block">
            <span className="text-sm text-slate-300">Şehir</span>
            <select
              value={newSiteConfig.city}
              onChange={(event) => onConfigChange((current) => ({ ...current, city: event.target.value }))}
              className="mt-2 w-full rounded-md border border-white/10 bg-white px-3 py-3 text-slate-950 outline-none"
            >
              {Object.keys(cityCoordinates).map((city) => (
                <option key={city}>{city}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm text-slate-300">Kaynak türü</span>
            <select
              value={newSiteConfig.resourceType}
              onChange={(event) =>
                onConfigChange((current) => ({ ...current, resourceType: event.target.value as NewSiteConfig["resourceType"] }))
              }
              className="mt-2 w-full rounded-md border border-white/10 bg-white px-3 py-3 text-slate-950 outline-none"
            >
              {["RES", "GES", "HES", "Depolama", "Hibrit"].map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
          <NumberInput
            label="Kurulu güç"
            value={newSiteConfig.capacityMW}
            suffix="MW"
            onChange={(value) => onConfigChange((current) => ({ ...current, capacityMW: value }))}
          />
          <NumberInput
            label="Depolama kapasitesi"
            value={newSiteConfig.batteryMWh}
            suffix="MWh"
            onChange={(value) => onConfigChange((current) => ({ ...current, batteryMWh: value }))}
          />
          <NumberInput
            label="Şebeke/kota limiti"
            value={newSiteConfig.gridLimitMW}
            suffix="MW"
            onChange={(value) => onConfigChange((current) => ({ ...current, gridLimitMW: value }))}
          />
          <label className="block">
            <span className="text-sm text-slate-300">Optimizasyon hedefi</span>
            <select
              value={newSiteConfig.objective}
              onChange={(event) => onConfigChange((current) => ({ ...current, objective: event.target.value }))}
              className="mt-2 w-full rounded-md border border-white/10 bg-white px-3 py-3 text-slate-950 outline-none"
            >
              {["Maksimum gelir", "Minimum enerji kaybı", "Maksimum yenilenebilir kullanım", "Dengeli senaryo"].map((objective) => (
                <option key={objective}>{objective}</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={() => onAnalyzedChange(true)}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-femergy-green px-4 py-3 font-semibold text-[#06110f]"
          >
            <RefreshCw className="h-4 w-4" />
            Alanı analiz et
          </button>
        </div>
      </section>

      <div className="space-y-6">
        <section className="panel rounded-lg p-5">
          <p className="mb-4 text-sm text-slate-300">Haritaya tıklayarak yeni alan işaretini mor/pembe olarak bırakabilirsin.</p>
          <DynamicTurkeyMap
            selectedPlant={selectedPlant}
            newSitePosition={newSitePosition}
            onMapClick={(lat, lng) => onPositionChange({ lat, lng })}
            heightClass="h-[420px]"
          />
        </section>

        {newSiteAnalyzed ? (
          <section className="panel rounded-lg p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs uppercase text-femergy-teal">Analiz sonucu</p>
                <h2 className="mt-2 text-xl font-semibold text-white">{newSitePlant.name}</h2>
              </div>
              <button
                type="button"
                onClick={onActivateNewSite}
                className="rounded-md border border-femergy-green/30 bg-femergy-green/10 px-4 py-2.5 text-sm font-semibold text-femergy-green"
              >
                Bu alanı seç
              </button>
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              <MetricCard
                title="Tahmini üretim potansiyeli"
                value={`${formatNumber(newSiteSimulation.result.totalProductionMWh, 0)} MWh`}
                icon={CloudSun}
                tone="green"
              />
              <MetricCard title="Güneş potansiyeli skoru" value={`%${newSiteConfig.resourceType === "RES" ? 62 : 86}`} icon={Sun} tone="yellow" />
              <MetricCard title="Rüzgar potansiyeli skoru" value={`%${newSiteConfig.resourceType === "GES" ? 58 : 83}`} icon={Wind} tone="green" />
              <MetricCard
                title="Depolama ihtiyacı"
                value={`${formatNumber(Math.max(18, newSiteConfig.capacityMW * 0.72), 0)} MWh`}
                icon={BatteryCharging}
                tone="pink"
              />
              <MetricCard
                title="Şebeke uyum skoru"
                value={`%${formatOperationalPercent(newSiteSimulation.result.gridCompliance)}`}
                icon={Network}
                tone="blue"
              />
              <MetricCard title="Femergy Score" value={formatScore(newSiteSimulation.result.femergyScore)} icon={Gauge} tone="teal" />
            </div>
            <p className="mt-5 rounded-md border border-femergy-teal/20 bg-femergy-teal/10 p-4 text-sm leading-6 text-slate-200">
              {newSiteConfig.resourceType === "RES"
                ? "Rüzgar potansiyeli yüksek; şebeke limitiyle birlikte planlandığında gelir potansiyeli artar."
                : "Bu bölgede GES + depolama senaryosu daha verimli görünüyor."}
            </p>
          </section>
        ) : null}
      </div>
    </div>
  );
}

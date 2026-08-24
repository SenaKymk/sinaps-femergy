"use client";

import { BatteryCharging, CloudSun, DollarSign, Gauge, Network, PlugZap, Sun, Waves, Wind } from "lucide-react";
import type { Plant, ScenarioControls, SimulationResult } from "@/lib/types";
import { formatCurrency, formatNumber, formatOperationalPercent, formatScore } from "@/lib/scoring";
import { MetricCard } from "@/components/MetricCard";

interface DigitalTwinSimulationProps {
  plant: Plant;
  controls: ScenarioControls;
  result: SimulationResult;
  onControlsChange: (controls: ScenarioControls) => void;
}

function TwinNode({
  icon: Icon,
  title,
  value,
  tone
}: {
  icon: typeof Wind;
  title: string;
  value: string;
  tone: string;
}) {
  return (
    <div className="min-w-32 rounded-lg border border-white/10 bg-white/5 p-4 text-center">
      <div className={`mx-auto grid h-11 w-11 place-items-center rounded-md border ${tone}`}>
        <Icon className="h-5 w-5" />
      </div>
      <p className="mt-3 text-sm font-semibold text-white">{title}</p>
      <p className="mt-1 text-xs text-slate-400">{value}</p>
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  suffix,
  onChange
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="block rounded-lg border border-white/10 bg-white/5 p-4">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-slate-200">{label}</span>
        <span className="rounded-md bg-femergy-teal/10 px-2 py-1 text-femergy-teal">
          {value}
          {suffix}
        </span>
      </div>
      <input
        className="range-control mt-4 w-full"
        type="range"
        min={min}
        max={max}
        step={step ?? 1}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

export function DigitalTwinSimulation({ plant, controls, result, onControlsChange }: DigitalTwinSimulationProps) {
  const updateControl = (key: keyof ScenarioControls, value: number) => {
    onControlsChange({ ...controls, [key]: value });
  };

  return (
    <div className="space-y-6">
      <section className="panel rounded-lg p-5">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
          <div>
            <p className="text-xs uppercase text-femergy-teal">Dijital İkiz Simülasyonu</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">{plant.name} sanal temsil modeli</h2>
            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-300">
              Santralin sanal temsilinde üretim, depolama ve şebeke senaryolarını hızlıca test edebilirsin.
            </p>
          </div>
          <div className="rounded-md border border-femergy-green/25 bg-femergy-green/10 px-4 py-3 text-sm text-femergy-green">
            Canlı senaryo hesaplaması
          </div>
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-lg border border-white/10 bg-slate-50/90 p-4">
            <div className="grid gap-4 md:grid-cols-5">
              <TwinNode icon={CloudSun} title="Hava verisi" value="Işınım + rüzgar" tone="border-femergy-teal/25 bg-femergy-teal/10 text-femergy-teal" />
              <TwinNode icon={Gauge} title="Üretim tahmini" value={`${formatNumber(result.totalProductionMWh, 0)} MWh`} tone="border-femergy-green/25 bg-femergy-green/10 text-femergy-green" />
              <TwinNode icon={BatteryCharging} title="Depolama" value={`%${formatOperationalPercent(result.batteryUtilization)} kullanım`} tone="border-femergy-pink/25 bg-femergy-pink/10 text-femergy-pink" />
              <TwinNode icon={Network} title="Şebeke" value={`%${formatOperationalPercent(result.gridCompliance)} uyum`} tone="border-femergy-blue/25 bg-femergy-blue/10 text-femergy-blue" />
              <TwinNode icon={DollarSign} title="Gelir etkisi" value={formatCurrency(result.revenueUsd, false)} tone="border-femergy-yellow/25 bg-femergy-yellow/10 text-femergy-yellow" />
            </div>
            <div className="mt-5 hidden items-center gap-3 md:flex">
              {["Hava verisi", "Üretim tahmini", "Depolama", "Şebeke", "Gelir etkisi"].map((label, index) => (
                <div key={label} className="flex flex-1 items-center gap-3">
                  <span className="whitespace-nowrap text-xs text-slate-400">{label}</span>
                  {index < 4 ? <div className="flow-line flex-1 rounded-full" /> : null}
                </div>
              ))}
            </div>
            <p className="mt-4 text-center text-sm text-slate-300 md:hidden">
              Hava verisi → Üretim tahmini → Depolama → Şebeke → Gelir etkisi
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <TwinNode icon={Wind} title="RES" value={`${plant.type === "RES" ? plant.capacityMW : Math.round(plant.capacityMW * 0.08)} MW`} tone="border-femergy-green/25 bg-femergy-green/10 text-femergy-green" />
            <TwinNode icon={Sun} title="GES" value={`+%${controls.solarBoostPercent} kapasite`} tone="border-femergy-yellow/25 bg-femergy-yellow/10 text-femergy-yellow" />
            <TwinNode icon={Waves} title="HES" value={plant.type === "HES" ? `${plant.capacityMW} MW` : "dengeleyici"} tone="border-femergy-blue/25 bg-femergy-blue/10 text-femergy-blue" />
            <TwinNode icon={PlugZap} title="Şebeke limiti" value={`${controls.gridLimitMW} MW`} tone="border-white/20 bg-white/5 text-slate-100" />
          </div>
        </div>
      </section>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <MetricCard title="Femergy Score" value={formatScore(result.femergyScore)} detail="Senaryo değişimlerine göre anlık güncellenir." icon={Gauge} tone="green" />
        <MetricCard title="Tahmini gelir" value={formatCurrency(result.revenueUsd, false)} detail="24 saatlik gelir etkisi." icon={DollarSign} tone="yellow" />
        <MetricCard title="Enerji kaybı" value={`${formatNumber(result.lostEnergyMWh, 1)} MWh`} detail="Şebeke limiti ve depolama ile etkilenir." icon={Network} tone="blue" />
        <MetricCard title="Depolama kullanımı" value={`%${formatOperationalPercent(result.batteryUtilization)}`} detail="Çevrim yoğunluğu." icon={BatteryCharging} tone="pink" />
      </div>

      <section className="panel rounded-lg p-5">
        <div>
          <p className="text-xs uppercase text-femergy-teal">Senaryo parametreleri</p>
          <h2 className="mt-2 text-xl font-semibold text-white">Kapasite, depolama, şebeke ve fiyat etkisini test et</h2>
        </div>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <Slider
            label="GES kapasitesi artırılırsa ne olur?"
            value={controls.solarBoostPercent}
            min={0}
            max={80}
            suffix="%"
            onChange={(value) => updateControl("solarBoostPercent", value)}
          />
          <Slider
            label="Depolama kapasitesi artırılırsa ne olur?"
            value={controls.batteryCapacityMWh}
            min={20}
            max={260}
            suffix=" MWh"
            onChange={(value) => updateControl("batteryCapacityMWh", value)}
          />
          <Slider
            label="Şebeke limiti düşerse ne olur?"
            value={controls.gridLimitMW}
            min={10}
            max={Math.max(20, Math.round(plant.capacityMW * 1.3))}
            suffix=" MW"
            onChange={(value) => updateControl("gridLimitMW", value)}
          />
          <Slider
            label="Elektrik fiyatı artarsa ne olur?"
            value={Number(controls.priceMultiplier.toFixed(2))}
            min={0.75}
            max={1.6}
            step={0.05}
            suffix="x"
            onChange={(value) => updateControl("priceMultiplier", value)}
          />
        </div>
      </section>
    </div>
  );
}

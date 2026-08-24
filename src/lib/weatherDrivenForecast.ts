import { summarizeSimulation } from "@/lib/mockEngine";
import type { ForecastPoint, Plant, PlantWeather, ScenarioControls } from "@/lib/types";

const bandirmaSolarMw = 29.4;

function round(value: number, digits = 1) {
  return Number(value.toFixed(digits));
}

function hourLabel(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";
  return new Intl.DateTimeFormat("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function weatherSolarMWh(radiationWm2: number, cloudCoverPercent: number, capacityMw: number) {
  const irradianceFactor = Math.max(0, Math.min(1.05, radiationWm2 / 1000));
  const cloudFactor = Math.max(0.35, 1 - cloudCoverPercent / 160);
  return capacityMw * irradianceFactor * cloudFactor * 0.88;
}

function windMWh(windSpeedKmh: number, capacityMw: number) {
  if (capacityMw <= 0) return 0;
  const cutIn = 10;
  const rated = 45;
  const normalized = Math.max(0, Math.min(1, (windSpeedKmh - cutIn) / (rated - cutIn)));
  return capacityMw * Math.pow(normalized, 1.6) * 0.9;
}

function demoPrice(hour: number, priceMultiplier: number) {
  const middayDiscount = hour >= 11 && hour <= 16 ? -12 : 0;
  const eveningPeak = hour >= 18 && hour <= 22 ? 34 : 0;
  const morningLift = hour >= 8 && hour <= 10 ? 9 : 0;
  return Math.max(38, (62 + middayDiscount + eveningPeak + morningLift) * priceMultiplier);
}

function plantCapacities(plant: Plant, controls: ScenarioControls) {
  const solarBoost = 1 + controls.solarBoostPercent / 100;

  if (plant.id === "bandirma-hibrit-bess") {
    return {
      solar: bandirmaSolarMw * solarBoost,
      wind: 0,
      hydro: 0,
    };
  }

  if (plant.type === "GES") return { solar: plant.capacityMW * solarBoost, wind: 0, hydro: 0 };
  if (plant.type === "RES") return { solar: plant.capacityMW * 0.18 * solarBoost, wind: plant.capacityMW, hydro: 0 };
  if (plant.type === "HES") return { solar: plant.capacityMW * 0.12 * solarBoost, wind: 0, hydro: plant.capacityMW };
  return { solar: plant.capacityMW * 0.45 * solarBoost, wind: plant.capacityMW * 0.25, hydro: plant.capacityMW * 0.15 };
}

export function buildWeatherDrivenSimulation(plant: Plant, controls: ScenarioControls, weather: PlantWeather) {
  const capacities = plantCapacities(plant, controls);
  const forecast: ForecastPoint[] = weather.forecast.slice(0, 24).map((item) => {
    const date = new Date(item.time);
    const hour = Number.isNaN(date.getTime()) ? 0 : date.getHours();
    const solar = weatherSolarMWh(item.shortwaveRadiationWm2, item.cloudCoverPercent, capacities.solar);
    const wind = windMWh(item.windSpeedKmh, capacities.wind);
    const hydro = capacities.hydro > 0 ? capacities.hydro * 0.55 : 0;
    const price = demoPrice(hour, controls.priceMultiplier);
    const rawProduction = solar + wind + hydro;
    const excess = Math.max(0, rawProduction - controls.gridLimitMW);
    const cheapSolarWindow = solar > capacities.solar * 0.45 && price < 64 * controls.priceMultiplier;
    const batteryCharge = Math.min(controls.batteryCapacityMWh * 0.14, excess + (cheapSolarWindow ? solar * 0.12 : 0));
    const batteryDischarge = hour >= 18 && hour <= 22 ? Math.min(controls.batteryCapacityMWh * 0.12, controls.gridLimitMW * 0.18) : 0;
    const gridExport = Math.min(controls.gridLimitMW, Math.max(0, rawProduction - batteryCharge + batteryDischarge));
    const loss = Math.max(0, rawProduction - batteryCharge - controls.gridLimitMW);

    return {
      hour: hourLabel(item.time),
      wind: round(wind),
      solar: round(solar),
      hydro: round(hydro),
      batteryCharge: round(batteryCharge),
      batteryDischarge: round(batteryDischarge),
      price: round(price),
      gridExport: round(gridExport),
      loss: round(loss),
    };
  });

  return {
    forecast,
    result: summarizeSimulation(forecast, controls),
  };
}

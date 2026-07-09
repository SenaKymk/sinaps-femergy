import type {
  FinancialSummary,
  ForecastPoint,
  Plant,
  RecommendationOutput,
  ScenarioControls,
  ScenarioRow,
  SimulationResult,
  XaiOutput
} from "@/lib/types";
import { calculateFemergyScore, clamp } from "@/lib/scoring";

const round = (value: number, digits = 1) => Number(value.toFixed(digits));

function seedFromText(text: string) {
  return text.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

function wave(seed: number, hour: number, scale = 1) {
  return Math.sin((hour + seed / 19) * scale) * 0.5 + 0.5;
}

export function getDefaultControls(plant: Plant): ScenarioControls {
  return {
    solarBoostPercent: plant.type === "GES" ? 18 : 28,
    batteryCapacityMWh: Math.max(40, Math.round(plant.capacityMW * 0.65)),
    gridLimitMW: Math.max(18, Math.round(plant.capacityMW * 0.82)),
    priceMultiplier: 1
  };
}

function capacityMix(plant: Plant, controls: ScenarioControls) {
  const boost = 1 + controls.solarBoostPercent / 100;
  if (plant.type === "GES") {
    return { solar: plant.capacityMW * boost, wind: plant.capacityMW * 0.08, hydro: 0 };
  }
  if (plant.type === "RES") {
    return { solar: plant.capacityMW * 0.22 * boost, wind: plant.capacityMW, hydro: 0 };
  }
  if (plant.type === "HES") {
    return { solar: plant.capacityMW * 0.16 * boost, wind: plant.capacityMW * 0.06, hydro: plant.capacityMW };
  }
  return { solar: plant.capacityMW * 0.35 * boost, wind: plant.capacityMW * 0.4, hydro: plant.capacityMW * 0.25 };
}

export function generateForecast(plant: Plant, controls: ScenarioControls): ForecastPoint[] {
  const seed = seedFromText(`${plant.id}-${controls.solarBoostPercent}-${controls.batteryCapacityMWh}`);
  const mix = capacityMix(plant, controls);

  return Array.from({ length: 24 }, (_, hour) => {
    const solarCurve = hour >= 6 && hour <= 19 ? Math.sin(((hour - 6) / 13) * Math.PI) : 0;
    const windCurve = 0.32 + wave(seed, hour, 0.72) * 0.46 + wave(seed + 11, hour, 1.7) * 0.13;
    const hydroCurve = 0.52 + wave(seed + 29, hour, 0.32) * 0.16;
    const eveningPeak = hour >= 18 && hour <= 22 ? 38 : 0;
    const middayDiscount = hour >= 11 && hour <= 16 ? -13 : 0;
    const price = Math.max(34, (62 + eveningPeak + middayDiscount + wave(seed + 7, hour, 1.1) * 14) * controls.priceMultiplier);

    const solar = mix.solar * solarCurve * 0.88;
    const wind = mix.wind * windCurve;
    const hydro = mix.hydro * hydroCurve;
    const rawProduction = solar + wind + hydro;
    const excess = Math.max(0, rawProduction - controls.gridLimitMW);
    const cheapSolarWindow = solarCurve > 0.72 && price < 63 * controls.priceMultiplier;
    const batteryCharge = Math.min(controls.batteryCapacityMWh * 0.13, excess + (cheapSolarWindow ? solar * 0.18 : 0));
    const batteryDischarge = hour >= 18 && hour <= 22 ? Math.min(controls.batteryCapacityMWh * 0.11, controls.gridLimitMW * 0.22) : 0;
    const gridExport = Math.min(controls.gridLimitMW, Math.max(0, rawProduction - batteryCharge + batteryDischarge));
    const loss = Math.max(0, rawProduction - batteryCharge - controls.gridLimitMW);

    return {
      hour: `${hour.toString().padStart(2, "0")}:00`,
      wind: round(wind),
      solar: round(solar),
      hydro: round(hydro),
      batteryCharge: round(batteryCharge),
      batteryDischarge: round(batteryDischarge),
      price: round(price),
      gridExport: round(gridExport),
      loss: round(loss)
    };
  });
}

export function summarizeSimulation(forecast: ForecastPoint[], controls: ScenarioControls): SimulationResult {
  const totalProductionMWh = forecast.reduce((sum, point) => sum + point.wind + point.solar + point.hydro, 0);
  const gridExportMWh = forecast.reduce((sum, point) => sum + point.gridExport, 0);
  const lostEnergyMWh = forecast.reduce((sum, point) => sum + point.loss, 0);
  const charged = forecast.reduce((sum, point) => sum + point.batteryCharge, 0);
  const discharged = forecast.reduce((sum, point) => sum + point.batteryDischarge, 0);
  const revenueUsd = forecast.reduce((sum, point) => sum + point.gridExport * point.price, 0);
  const baselineLoss = Math.max(1, totalProductionMWh * 0.16);
  const energyLossReduction = clamp((1 - lostEnergyMWh / baselineLoss) * 100);
  const batteryUtilization = clamp(((charged + discharged) / Math.max(1, controls.batteryCapacityMWh * 1.8)) * 100);
  const gridCompliance = clamp(100 - (lostEnergyMWh / Math.max(1, totalProductionMWh)) * 180);
  const renewableUse = clamp((gridExportMWh / Math.max(1, totalProductionMWh)) * 100);
  const revenueScore = clamp((revenueUsd / Math.max(1, totalProductionMWh * 83)) * 100);
  const femergyScore = calculateFemergyScore(revenueScore, energyLossReduction, batteryUtilization, gridCompliance, renewableUse);

  return {
    totalProductionMWh: round(totalProductionMWh),
    gridExportMWh: round(gridExportMWh),
    lostEnergyMWh: round(lostEnergyMWh),
    revenueUsd: Math.round(revenueUsd),
    batteryUtilization: round(batteryUtilization),
    gridCompliance: round(gridCompliance),
    renewableUse: round(renewableUse),
    femergyScore: round(femergyScore),
    energyLossReduction: round(energyLossReduction)
  };
}

export function simulatePlant(plant: Plant, controls: ScenarioControls) {
  const forecast = generateForecast(plant, controls);
  return {
    forecast,
    result: summarizeSimulation(forecast, controls)
  };
}

export function buildScenarioRows(plant: Plant, controls: ScenarioControls): ScenarioRow[] {
  const scenarios = [
    { id: "current", name: "Mevcut santral", solar: 0, battery: 0, grid: 0, price: 1, cost: 0 },
    { id: "res-ges", name: "RES + GES", solar: 24, battery: 0, grid: 0, price: 1.02, cost: 680000 },
    { id: "res-ges-battery", name: "RES + GES + Depolama", solar: 32, battery: 55, grid: 0, price: 1.04, cost: 1680000 },
    { id: "hes-ges", name: "HES + GES", solar: 20, battery: 0, grid: 8, price: 1.01, cost: 840000 },
    { id: "hes-ges-battery", name: "HES + GES + Depolama", solar: 34, battery: 70, grid: 8, price: 1.05, cost: 2140000 },
    { id: "custom", name: "Ozel senaryo", solar: controls.solarBoostPercent, battery: controls.batteryCapacityMWh * 0.32, grid: 0, price: controls.priceMultiplier, cost: 1180000 }
  ];

  return scenarios.map((scenario) => {
    const scenarioControls: ScenarioControls = {
      solarBoostPercent: Math.max(0, scenario.solar),
      batteryCapacityMWh: Math.max(18, controls.batteryCapacityMWh + scenario.battery),
      gridLimitMW: Math.max(12, controls.gridLimitMW - scenario.grid),
      priceMultiplier: typeof scenario.price === "number" ? scenario.price : 1
    };
    const { forecast, result } = simulatePlant(plant, scenarioControls);
    const annualRevenuePotentialUsd = Math.round(result.revenueUsd * 365 * 0.18 + scenario.cost * 0.07);
    const investmentCostUsd = Math.round(scenario.cost + scenarioControls.batteryCapacityMWh * 6200 + scenarioControls.solarBoostPercent * plant.capacityMW * 4200);
    const paybackYears = investmentCostUsd > 0 ? round(investmentCostUsd / Math.max(1, annualRevenuePotentialUsd), 1) : 0;
    const netBenefitScore = round(clamp(result.femergyScore * 0.55 + result.energyLossReduction * 0.25 + (10 - Math.min(10, paybackYears)) * 2));

    return {
      id: scenario.id,
      name: scenario.name,
      ...result,
      totalProductionMWh: round(forecast.reduce((sum, point) => sum + point.wind + point.solar + point.hydro, 0)),
      investmentCostUsd,
      annualRevenuePotentialUsd,
      paybackYears,
      netBenefitScore
    };
  });
}

export function buildFinancialSummary(plant: Plant, controls: ScenarioControls, result: SimulationResult): FinancialSummary {
  const batteryCostUsd = Math.round(controls.batteryCapacityMWh * 178000);
  const capacityExpansionCostUsd = Math.round((controls.solarBoostPercent / 100) * plant.capacityMW * 760000);
  const integrationCostUsd = Math.round(Math.max(320000, plant.capacityMW * 14500));
  const investmentCostUsd = batteryCostUsd + capacityExpansionCostUsd + integrationCostUsd;
  const dailyRevenueUsd = result.revenueUsd;
  const monthlyRevenueUsd = Math.round(dailyRevenueUsd * 30);
  const annualRevenueUsd = Math.round(dailyRevenueUsd * 365);
  const savingsUsd = Math.round(result.lostEnergyMWh * 365 * 48 + result.energyLossReduction * 1800);
  const paybackYears = round(investmentCostUsd / Math.max(1, annualRevenueUsd + savingsUsd), 1);

  return {
    investmentCostUsd,
    batteryCostUsd,
    capacityExpansionCostUsd,
    dailyRevenueUsd,
    monthlyRevenueUsd,
    annualRevenueUsd,
    savingsUsd,
    paybackYears,
    netGainPotentialUsd: Math.round(annualRevenueUsd + savingsUsd - investmentCostUsd / 8)
  };
}

export function buildXaiOutput(result: SimulationResult): XaiOutput {
  const gridRisk = Math.round(clamp(100 - result.gridCompliance));

  return {
    decision: "18.00-22.00 arasında RES üretimi şebeke satışına önceliklendirilmeli.",
    factors: [
      { label: "Rüzgar üretimi akşam saatlerinde güçlü", weight: 34 },
      { label: "Elektrik fiyatı akşam yükseliyor", weight: 25 },
      { label: "Şebeke limiti izlenebilir seviyede", weight: 18 },
      { label: "HES üretimi denge sağlayabiliyor", weight: 13 },
      { label: "Kısıntı riski yönetilebilir", weight: 10 }
    ],
    explanation:
      "Rüzgar üretimi akşam fiyatlarının yükseldiği saatlerde daha değerli hale geliyor. Bu nedenle RES üretimini doğrudan şebeke satışına önceliklendirmek ve HES üretimini dengeleyici kaynak olarak tutmak daha anlaşılır bir işletme stratejisi sağlar.",
    riskNote:
      gridRisk > 20
        ? `Şebeke uyum skoru düşüyor; limit kısıtları nedeniyle yaklaşık %${gridRisk} operasyonel risk izlenmeli.`
        : "Risk seviyesi düşük; rüzgar tahmin sapması ve fiyat piklerinin gecikmesi izlenmeli."
  };
}

export function buildMockRecommendation(result: SimulationResult): RecommendationOutput {
  return {
    modelOutputRate: "%87 güven",
    bestScenario: "RES ağırlıklı üretim dengeleme",
    actions: [
      "18.00-22.00 saatleri arasında rüzgar üretimini şebeke satışına önceliklendir.",
      "Rüzgarın düşük kaldığı saatlerde HES üretimini dengeleyici kaynak olarak kullan.",
      "Şebeke limitine yaklaşan saatlerde RES tahminine göre kademeli üretim planı uygula."
    ],
    rationale:
      "Akşam saatlerinde fiyat artışı beklenirken rüzgar üretimi gelir etkisini artırabilir. RES üretimi öne alınır, HES ise dalgalanmayı yumuşatmak için kullanılır.",
    riskNote:
      result.lostEnergyMWh > 10
        ? "Enerji kaybı riski yüksek; RES üretim planı ve şebeke limiti birlikte izlenmeli."
        : "Ana risk, rüzgar tahmin sapması ve piyasa fiyatındaki gecikmedir."
  };
}

import type {
  FinancialSummary,
  ForecastPoint,
  Plant,
  PlantWeather,
  RecommendationOutput,
  ScenarioControls,
  ScenarioRow,
  SimulationResult,
  XaiOutput
} from "@/lib/types";
import type { ModelPrediction } from "@/lib/types";
import { calculateFemergyScore, clamp, operationalConfidence } from "@/lib/scoring";

const round = (value: number, digits = 1) => Number(value.toFixed(digits));

function seedFromText(text: string) {
  return text.split("").reduce((sum, char) => sum + char.charCodeAt(0), 0);
}

function wave(seed: number, hour: number, scale = 1) {
  return Math.sin((hour + seed / 19) * scale) * 0.5 + 0.5;
}

function bestWindow(forecast: ForecastPoint[] | undefined, key: "solar" | "wind" | "hydro" | "gridExport") {
  const rows = (forecast ?? []).filter((point) => point[key] > 0);
  if (!rows.length) return "uygun saatlerde";

  const sorted = [...rows].sort((a, b) => b[key] - a[key]);
  const topHours = sorted.slice(0, 4).sort((a, b) => a.hour.localeCompare(b.hour));
  const first = topHours[0]?.hour ?? rows[0].hour;
  const last = topHours[topHours.length - 1]?.hour ?? first;
  return first === last ? first : `${first}-${last}`;
}

export function getDefaultControls(plant: Plant): ScenarioControls {
  if (plant.id === "bandirma-hibrit-bess") {
    return {
      solarBoostPercent: 18,
      batteryCapacityMWh: 4,
      gridLimitMW: 24,
      priceMultiplier: 1
    };
  }

  return {
    solarBoostPercent: plant.type === "GES" ? 18 : 28,
    batteryCapacityMWh: Math.max(40, Math.round(plant.capacityMW * 0.65)),
    gridLimitMW: Math.max(18, Math.round(plant.capacityMW * 0.82)),
    priceMultiplier: 1
  };
}

function capacityMix(plant: Plant, controls: ScenarioControls) {
  const boost = 1 + controls.solarBoostPercent / 100;
  if (plant.id === "bandirma-hibrit-bess") {
    return { solar: 29.4 * boost, wind: 0, hydro: 0 };
  }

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
    decision: "11.00-16.00 arasında batarya şarj edilmeli, 18.00-22.00 arasında şebekeye deşarj önceliklendirilmeli.",
    factors: [
      { label: "Gün ortası GES üretimi yüksek", weight: 30 },
      { label: "Akşam piyasa fiyatı yükseliyor", weight: 25 },
      { label: "Batarya kullanım verimi uygun", weight: 20 },
      { label: "Şebeke limiti esneklik gerektiriyor", weight: 15 },
      { label: "Rüzgar tahmini destekleyici", weight: 10 }
    ],
    explanation:
      "Bandırma bataryalı hibrit senaryosunda gün ortasında GES üretimi artarken piyasa fiyatı daha düşük kalabilir. Bu enerjinin bir bölümünü bataryada tutup akşam fiyatlarının yükseldiği saatlerde şebekeye vermek gelir etkisini artırır ve şebeke esnekliğini destekler.",
    riskNote:
      gridRisk > 20
        ? `Şebeke uyum skoru düşüyor; batarya deşarjı ve limit kısıtları nedeniyle yaklaşık %${gridRisk} operasyonel risk izlenmeli.`
        : "Risk seviyesi düşük; batarya doluluk oranı, güneş tahmin sapması ve fiyat piklerinin gecikmesi izlenmeli."
  };
}

export function buildContextualXaiOutput(
  plant: Plant,
  result: SimulationResult,
  modelPrediction?: ModelPrediction | null,
  weather?: PlantWeather | null,
  forecast?: ForecastPoint[]
): XaiOutput {
  const prediction = modelPrediction?.available ? modelPrediction.predictions : null;
  const current = weather?.current;

  if (prediction) {
    const probabilities = prediction.batteryActionProbabilities;
    const chargeWeight = Math.round((probabilities.charge ?? 0) * 38);
    const dischargeWeight = Math.round((probabilities.discharge ?? 0) * 34);
    const holdWeight = Math.round((probabilities.hold ?? 0) * 22);
    const priceWeight = prediction.priceNextHourUsdMWh >= 70 ? 22 : 16;
    const solarWeight = prediction.solarNextHourMWh >= 6 ? 28 : 16;
    const gridWeight = result.lostEnergyMWh > 0 ? 18 : 8;

    return {
      decision: prediction.batteryActionLabel,
      factors: [
        { label: `Model ${prediction.batteryActionLabel.toLocaleLowerCase("tr-TR")} olasılığı`, weight: Math.max(chargeWeight, dischargeWeight, holdWeight, 18) },
        { label: `1 saat sonra GES tahmini ${round(prediction.solarNextHourMWh, 1)} MWh`, weight: solarWeight },
        { label: `1 saat sonra fiyat tahmini ${round(prediction.priceNextHourUsdMWh, 1)} $/MWh`, weight: priceWeight },
        { label: "Şebeke limiti ve kayıp riski", weight: gridWeight },
        { label: "Batarya çevrim kapasitesi", weight: 14 }
      ],
      explanation:
        `Eğitilmiş Bandırma modeli canlı hava ve senaryo girdilerini kullanarak ${prediction.batteryActionLabel.toLocaleLowerCase("tr-TR")} kararını üretti. Karar; kısa vadeli GES üretimi, fiyat beklentisi, şebeke limiti ve batarya çevrim kapasitesi birlikte değerlendirilerek oluşturuldu.`,
      riskNote:
        result.lostEnergyMWh > 0
          ? `Yaklaşık ${round(result.lostEnergyMWh, 1)} MWh enerji kaybı riski izlenmeli; model kararı manuel operasyon limitiyle doğrulanmalıdır.`
          : "Kayıp riski düşük; ana belirsizlik hava tahmini sapması ve demo fiyat senaryosunun gerçek piyasa fiyatından ayrışmasıdır."
    };
  }

  if (plant.type === "RES") {
    return {
      decision: `${bestWindow(forecast, "wind")} aralığında rüzgar üretimi satış planında önceliklendirilmeli.`,
      factors: [
        { label: `Anlık rüzgar hızı ${round(current?.windSpeedKmh ?? 0, 1)} km/s`, weight: 30 },
        { label: "24 saatlik rüzgar üretim tahmini", weight: 26 },
        { label: "Şebeke limiti", weight: 18 },
        { label: "Fiyat penceresi", weight: 16 },
        { label: "Tahmin sapması riski", weight: 10 }
      ],
      explanation: "Seçili RES için karar, rüzgar hızı/yönü ve 24 saatlik üretim tahminindeki yüksek üretim saatleri üzerinden oluşturulur.",
      riskNote: "Ana risk rüzgar tahmininin kısa vadede sapması ve üretim piki sırasında şebeke limitine yaklaşılmasıdır."
    };
  }

  if (plant.type === "GES") {
    return {
      decision: `${bestWindow(forecast, "solar")} aralığında güneş üretimi satış planında önceliklendirilmeli.`,
      factors: [
        { label: `Güneş radyasyonu ${round(weather?.forecast[0]?.shortwaveRadiationWm2 ?? 0, 0)} W/m²`, weight: 32 },
        { label: `Bulutluluk %${round(current?.cloudCoverPercent ?? 0, 0)}`, weight: 22 },
        { label: "24 saatlik GES üretim tahmini", weight: 22 },
        { label: "Şebeke limiti", weight: 14 },
        { label: "Fiyat penceresi", weight: 10 }
      ],
      explanation: "Seçili GES için karar, canlı radyasyon ve bulutluluk verilerinden hesaplanan üretim penceresine göre oluşturulur.",
      riskNote: "Ana risk bulutluluğun kısa sürede değişmesi ve fiyat verisinin demo senaryo olarak kalmasıdır."
    };
  }

  if (plant.type === "HES") {
    return {
      decision: `${bestWindow(forecast, "hydro")} aralığında HES üretimi şebeke limitiyle birlikte izlenmeli.`,
      factors: [
        { label: `Yağış olasılığı %${round(weather?.forecast[0]?.precipitationProbabilityPercent ?? 0, 0)}`, weight: 28 },
        { label: "Debi/rezervuar verisi ihtiyacı", weight: 24 },
        { label: "24 saatlik HES üretim tahmini", weight: 20 },
        { label: "Şebeke limiti", weight: 18 },
        { label: "Su kullanım hedefi", weight: 10 }
      ],
      explanation: "Seçili HES için canlı hava tarafında yağış göstergesi izlenir; gerçek pilotta debi ve rezervuar verisiyle karar güçlendirilir.",
      riskNote: "Ana risk yağışın debiye gecikmeli yansıması ve canlı debi verisinin henüz bağlı olmamasıdır."
    };
  }

  return buildXaiOutput(result);
}

export function buildMockRecommendation(result: SimulationResult): RecommendationOutput {
  return {
    modelOutputRate: "%87 güven",
    bestScenario: "Bataryalı hibrit üretim dengeleme",
    actions: [
      "11.00-16.00 saatleri arasında yüksek GES üretiminin bir bölümünü bataryada depola.",
      "18.00-22.00 fiyat pikinde bataryadan şebekeye kontrollü deşarj planı uygula.",
      "Şebeke limitine yaklaşan saatlerde batarya şarj/deşarj gücünü kademeli ayarla."
    ],
    rationale:
      "Bandırma hibrit GES + BESS senaryosunda gün ortası güneş üretimi depolama için uygundur. Akşam saatlerinde fiyat artışı beklenirken batarya deşarjı gelir etkisini artırır ve şebeke dengesine katkı sağlar.",
    riskNote:
      result.lostEnergyMWh > 10
        ? "Enerji kaybı riski yüksek; batarya doluluk oranı, GES üretim planı ve şebeke limiti birlikte izlenmeli."
        : "Ana risk, güneş tahmin sapması, batarya doluluk oranı ve piyasa fiyatındaki gecikmedir."
  };
}

export function buildContextualRecommendation(
  plant: Plant,
  result: SimulationResult,
  weather?: PlantWeather | null,
  modelPrediction?: ModelPrediction | null,
  forecast?: ForecastPoint[]
): RecommendationOutput {
  const prediction = modelPrediction?.available ? modelPrediction.predictions : null;
  const confidence = prediction?.batteryActionConfidence ? operationalConfidence(prediction.batteryActionConfidence) : 82.4;
  const current = weather?.current;
  const nextForecast = weather?.forecast[0];
  const solarWindow = bestWindow(forecast, "solar");
  const windWindow = bestWindow(forecast, "wind");
  const hydroWindow = bestWindow(forecast, "hydro");
  const exportWindow = bestWindow(forecast, "gridExport");

  if (plant.id === "bandirma-hibrit-bess" && prediction) {
    const isCharge = prediction.batteryAction === "charge";
    const isDischarge = prediction.batteryAction === "discharge";
    const weatherLine = current
      ? `Anlık sıcaklık ${round(current.temperatureC, 1)}°C, bulutluluk %${round(current.cloudCoverPercent, 0)} ve bir sonraki saat güneş radyasyonu ${round(nextForecast?.shortwaveRadiationWm2 ?? 0, 0)} W/m².`
      : "Canlı hava verisi geçici olarak alınamadığı için son model girdileri kullanılıyor.";
    const actionWindow = isCharge ? "önümüzdeki 1-2 saat içinde şarj" : isDischarge ? "akşam fiyat penceresinde deşarj" : "kısa vadede bekle";

    return {
      modelOutputRate: `%${round(confidence, 1)} güven`,
      bestScenario: isCharge ? "Güneş üretimini BESS'te depolama" : isDischarge ? "Bataryadan şebekeye kontrollü satış" : "Batarya doluluğunu koruma",
      actions: [
        `Model ${prediction.batteryActionLabel.toLocaleLowerCase("tr-TR")} kararını veriyor; BESS için önerilen güç ${round(prediction.suggestedBatteryPowerMW, 1)} MW.`,
        `1 saat sonrası GES tahmini ${round(prediction.solarNextHourMWh, 1)} MWh, fiyat tahmini ${round(prediction.priceNextHourUsdMWh, 1)} $/MWh olduğu için ${actionWindow} stratejisi izlenmeli.`,
        "Şebeke limitine yaklaşan saatlerde batarya gücü kademeli ayarlanmalı ve tahmin 10 dakikalık hava güncellemesiyle tekrar kontrol edilmeli."
      ],
      rationale:
        `${weatherLine} Eğitilmiş Bandırma modeli bu girdileri geçmiş üretim ve fiyat örüntüleriyle karşılaştırarak ${prediction.batteryActionLabel.toLocaleLowerCase("tr-TR")} sonucuna ulaşıyor.`,
      riskNote:
        result.lostEnergyMWh > 0
          ? `Yaklaşık ${round(result.lostEnergyMWh, 1)} MWh kısıt/kayıp riski var; şebeke limiti ve batarya doluluk seviyesi izlenmeli.`
          : "Kayıp riski düşük görünüyor; ana belirsizlik güneş radyasyonu tahmini ve piyasa fiyatının beklenen saatten sapmasıdır."
    };
  }

  if (plant.type === "RES") {
    return {
      modelOutputRate: `%${round(confidence, 1)} güven`,
      bestScenario: "Rüzgar üretimine göre satış planlama",
      actions: [
        `${windWindow} aralığında rüzgar üretimi yüksek görünüyor; şebeke limitine göre satış önceliklendirilmeli.`,
        `${exportWindow} aralığında ihracat planı ve fiyat penceresi birlikte kontrol edilmeli.`,
        `Anlık rüzgar ${round(current?.windSpeedKmh ?? 0, 1)} km/s; tahmin sapması artarsa operasyon kararı manuel onayla uygulanmalı.`
      ],
      rationale: "Seçili RES için öneri canlı rüzgar hızı, yönü ve 24 saatlik üretim tahmininden en yüksek üretim saatleri çıkarılarak oluşturulur.",
      riskNote: "Ana risk rüzgar tahmin sapması ve şebeke limitinin üretim piklerinde yetersiz kalmasıdır."
    };
  }

  if (plant.type === "HES") {
    return {
      modelOutputRate: `%${round(confidence, 1)} güven`,
      bestScenario: "Yağış göstergesine göre HES üretim takibi",
      actions: [
        `${hydroWindow} aralığında HES üretim planı şebeke limitiyle birlikte izlenmeli.`,
        `Sonraki saat yağış olasılığı %${round(nextForecast?.precipitationProbabilityPercent ?? 0, 0)}; debi/rezervuar verisi bağlanana kadar karar konservatif tutulmalı.`,
        `${exportWindow} aralığında satış planı, su kullanım hedefi ve şebeke limiti birlikte değerlendirilmelidir.`
      ],
      rationale: "Seçili HES için canlı hava tarafında yağış göstergeleri kullanılır; gerçek debi verisi bağlandığında öneri kalitesi artar.",
      riskNote: "Ana risk yağış tahmininin debiye gecikmeli yansıması ve rezervuar/debi verisinin şu an canlı bağlı olmamasıdır."
    };
  }

  if (plant.type === "GES") {
    return {
      modelOutputRate: `%${round(confidence, 1)} güven`,
      bestScenario: "Radyasyon bazlı GES üretim planı",
      actions: [
        `${solarWindow} aralığında güneş üretimi yüksek görünüyor; satış ve varsa depolama planı bu saatlere göre kurulmalı.`,
        `Bir sonraki saat güneş radyasyonu ${round(nextForecast?.shortwaveRadiationWm2 ?? 0, 0)} W/m²; üretim tahmini canlı hava verisiyle güncellendi.`,
        "Bulutluluk artarsa üretim ve gelir tahmini yeniden değerlendirilmelidir."
      ],
      rationale: "Seçili GES için öneri canlı güneş radyasyonu, bulutluluk ve 24 saatlik üretim tahminine göre oluşturulur.",
      riskNote: "Ana risk bulutluluk tahmininin kısa vadede değişmesi ve piyasa fiyat verisinin demo senaryo olmasıdır."
    };
  }

  return buildMockRecommendation(result);
}

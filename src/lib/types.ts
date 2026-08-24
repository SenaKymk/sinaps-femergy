export type PlantType = "RES" | "GES" | "HES" | "BATARYA" | "HIBRIT";

export type IconType = "wind" | "solar" | "hydro" | "battery" | "hybrid";

export interface Plant {
  id: string;
  name: string;
  type: PlantType;
  city: string;
  lat: number;
  lng: number;
  capacityMW: number;
  commissioningYear: number;
  iconType: IconType;
  source: string;
  notes: string;
}

export interface ForecastPoint {
  hour: string;
  wind: number;
  solar: number;
  hydro: number;
  batteryCharge: number;
  batteryDischarge: number;
  price: number;
  gridExport: number;
  loss: number;
}

export interface ScenarioControls {
  solarBoostPercent: number;
  batteryCapacityMWh: number;
  gridLimitMW: number;
  priceMultiplier: number;
}

export interface SimulationResult {
  totalProductionMWh: number;
  gridExportMWh: number;
  lostEnergyMWh: number;
  revenueUsd: number;
  batteryUtilization: number;
  gridCompliance: number;
  renewableUse: number;
  femergyScore: number;
  energyLossReduction: number;
}

export interface ScenarioRow extends SimulationResult {
  id: string;
  name: string;
  investmentCostUsd: number;
  annualRevenuePotentialUsd: number;
  paybackYears: number;
  netBenefitScore: number;
}

export interface FinancialSummary {
  investmentCostUsd: number;
  batteryCostUsd: number;
  capacityExpansionCostUsd: number;
  dailyRevenueUsd: number;
  monthlyRevenueUsd: number;
  annualRevenueUsd: number;
  savingsUsd: number;
  paybackYears: number;
  netGainPotentialUsd: number;
}

export interface XaiFactor {
  label: string;
  weight: number;
}

export interface XaiOutput {
  decision: string;
  factors: XaiFactor[];
  explanation: string;
  riskNote: string;
}

export interface RecommendationOutput {
  modelOutputRate: string;
  bestScenario: string;
  actions: string[];
  rationale: string;
  riskNote: string;
}

export type RecommendationSource = "mock" | "openai";

export interface UserProfile {
  fullName: string;
  email: string;
  organization: string;
  role: string;
}

export interface WeatherCurrent {
  time: string;
  temperatureC: number;
  apparentTemperatureC: number;
  relativeHumidityPercent: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  windGustsKmh: number;
  cloudCoverPercent: number;
  precipitationMm: number;
  weatherCode: number;
  isDay: boolean;
}

export interface WeatherForecastHour {
  time: string;
  temperatureC: number;
  windSpeedKmh: number;
  windDirectionDeg: number;
  windGustsKmh: number;
  cloudCoverPercent: number;
  precipitationProbabilityPercent: number;
  precipitationMm: number;
  shortwaveRadiationWm2: number;
}

export interface PlantWeather {
  latitude: number;
  longitude: number;
  timezone: string;
  fetchedAt: string;
  current: WeatherCurrent;
  forecast: WeatherForecastHour[];
}

export type BatteryAction = "charge" | "discharge" | "hold";

export interface ModelPrediction {
  available: boolean;
  plantId?: string;
  generatedAt?: string;
  featureTimestamp?: string;
  historicalAnalogTimestamp?: string;
  predictions?: {
    solarNextHourMWh: number;
    priceNextHourUsdMWh: number;
    batteryAction: BatteryAction;
    batteryActionLabel: string;
    batteryActionConfidence: number;
    batteryActionProbabilities: Record<string, number>;
    suggestedBatteryPowerMW: number;
    expectedRevenueUsd: number;
  };
  modelInfo?: {
    algorithm: string;
    trainingMode: string;
    regressionMaxIter: number;
    classificationMaxIter: number;
    metrics?: {
      rows?: number;
      trainRows?: number;
      testRows?: number;
      trainPeriod?: { start?: string; end?: string };
      testPeriod?: { start?: string; end?: string };
      solarNextHour?: { mae?: number; rmse?: number; r2?: number };
      priceNextHour?: { mae?: number; rmse?: number; r2?: number };
      batteryAction?: { accuracy?: number; macroF1?: number; weightedF1?: number; classes?: string[] };
    };
  };
  inputSummary?: Record<string, unknown>;
  error?: string;
}

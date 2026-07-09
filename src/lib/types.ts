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

import type { Plant, PlantType, ScenarioControls } from "@/lib/types";

export interface NewSiteConfig {
  city: string;
  resourceType: "RES" | "GES" | "HES" | "Depolama" | "Hibrit";
  capacityMW: number;
  batteryMWh: number;
  gridLimitMW: number;
  objective: string;
}

export const cityCoordinates: Record<string, { lat: number; lng: number }> = {
  İzmir: { lat: 38.4237, lng: 27.1428 },
  Balıkesir: { lat: 39.6484, lng: 27.8826 },
  Kayseri: { lat: 38.7225, lng: 35.4875 },
  Adana: { lat: 37.0, lng: 35.3213 },
  Artvin: { lat: 41.1828, lng: 41.8183 }
};

export const defaultNewSiteConfig: NewSiteConfig = {
  city: "İzmir",
  resourceType: "Hibrit",
  capacityMW: 72,
  batteryMWh: 90,
  gridLimitMW: 58,
  objective: "Dengeli senaryo"
};

export function createNewSitePlant(config: NewSiteConfig, position: { lat: number; lng: number } | null): Plant {
  const coords = position ?? cityCoordinates[config.city] ?? cityCoordinates["İzmir"];
  const type =
    config.resourceType === "Hibrit" ? "HIBRIT" : config.resourceType === "Depolama" ? "BATARYA" : (config.resourceType as PlantType);

  return {
    id: `new-site-${config.city.toLowerCase()}`,
    name: `${config.city} Yeni Alan`,
    type,
    city: config.city,
    lat: coords.lat,
    lng: coords.lng,
    capacityMW: config.capacityMW,
    commissioningYear: 2027,
    iconType: type === "GES" ? "solar" : type === "RES" ? "wind" : type === "HES" ? "hydro" : "hybrid",
    source: "Kullanıcı girdisi",
    notes: "Yeni alan inceleme ekranında oluşturulmuş saha."
  };
}

export function createNewSiteControls(config: NewSiteConfig): ScenarioControls {
  return {
    solarBoostPercent: config.resourceType === "GES" || config.resourceType === "Hibrit" ? 36 : 10,
    batteryCapacityMWh: config.batteryMWh,
    gridLimitMW: config.gridLimitMW,
    priceMultiplier: 1
  };
}

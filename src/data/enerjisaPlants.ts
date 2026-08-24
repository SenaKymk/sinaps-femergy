import type { Plant } from "@/lib/types";

const coordinateNotes = "Yaklaşık koordinatlar; resmi santral koordinatı değildir.";

export const enerjisaPlants: Plant[] = [
  { id: "akhisar-res", name: "Akhisar RES", type: "RES", city: "Manisa", lat: 38.9189, lng: 27.8401, capacityMW: 62, commissioningYear: 2011, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "akkoy-res", name: "Akköy RES", type: "RES", city: "Aydın", lat: 37.845, lng: 27.8396, capacityMW: 25.2, commissioningYear: 2023, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "armutcuk-res", name: "Armutçuk RES", type: "RES", city: "Balıkesir", lat: 39.6484, lng: 27.8826, capacityMW: 84, commissioningYear: 2025, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "arturna-res", name: "Arturna RES", type: "RES", city: "Muğla", lat: 37.2153, lng: 28.3636, capacityMW: 90.4, commissioningYear: 2026, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "aydos-res", name: "Aydos RES", type: "RES", city: "İstanbul", lat: 40.9443, lng: 29.2416, capacityMW: 14, commissioningYear: 2021, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "balikesir-res", name: "Balıkesir RES", type: "RES", city: "Balıkesir", lat: 39.6533, lng: 27.89, capacityMW: 149.3, commissioningYear: 2012, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "canakkale-res", name: "Çanakkale RES", type: "RES", city: "Çanakkale", lat: 40.1467, lng: 26.4086, capacityMW: 29.9, commissioningYear: 2011, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "cesme-res", name: "Çeşme RES", type: "RES", city: "İzmir", lat: 38.3228, lng: 26.3064, capacityMW: 18.9, commissioningYear: 2015, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "dagpazari-res", name: "Dağpazarı RES", type: "RES", city: "Mersin", lat: 36.8121, lng: 34.6415, capacityMW: 53, commissioningYear: 2012, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "dampinar-res", name: "Dampınar RES", type: "RES", city: "Aydın", lat: 37.784, lng: 27.777, capacityMW: 46, commissioningYear: 2026, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "dikili-res", name: "Dikili RES", type: "RES", city: "Kocaeli", lat: 40.8533, lng: 29.8815, capacityMW: 7.2, commissioningYear: 2021, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "erciyes-res", name: "Erciyes RES", type: "RES", city: "Kayseri", lat: 38.7225, lng: 35.4875, capacityMW: 78.6, commissioningYear: 2022, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "hacihidirlar-res", name: "Hacıhıdırlar RES", type: "RES", city: "Aydın", lat: 37.775, lng: 28.01, capacityMW: 63, commissioningYear: 2025, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "harmancik-res", name: "Harmancık RES", type: "RES", city: "Çanakkale", lat: 40.094, lng: 26.54, capacityMW: 42, commissioningYear: 2024, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "ihlamur-res", name: "Ihlamur RES", type: "RES", city: "Balıkesir", lat: 39.76, lng: 27.63, capacityMW: 75, commissioningYear: 2026, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "kestanederesi-res", name: "Kestanederesi RES", type: "RES", city: "Manisa", lat: 38.614, lng: 27.429, capacityMW: 74, commissioningYear: 2026, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "ovacik-res", name: "Ovacık RES", type: "RES", city: "Çanakkale", lat: 40.18, lng: 26.73, capacityMW: 54.6, commissioningYear: 2024, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "uygar-res", name: "Uygar RES", type: "RES", city: "İzmir", lat: 38.4237, lng: 27.1428, capacityMW: 250, commissioningYear: 2025, iconType: "wind", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "bandirma-hibrit-bess", name: "Bandırma Hibrit GES + BESS", type: "HIBRIT", city: "Balıkesir / Bandırma", lat: 40.3522, lng: 27.9767, capacityMW: 31.4, commissioningYear: 2025, iconType: "hybrid", source: "Enerjisa Üretim", notes: "Bandırma Enerji Üssü'nde 29,4 MW hibrit GES ve Bandırma 2 sahasında 2 MW / 4 MWh batarya enerji depolama sistemi." },
  { id: "karabuk-ges", name: "Karabük GES", type: "GES", city: "Karabük", lat: 41.2061, lng: 32.6204, capacityMW: 7, commissioningYear: 2017, iconType: "solar", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "arkun-hes", name: "Arkun Barajı ve HES", type: "HES", city: "Artvin", lat: 41.1828, lng: 41.8183, capacityMW: 245, commissioningYear: 2014, iconType: "hydro", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "cambasi-hes", name: "Çambaşı HES", type: "HES", city: "Trabzon", lat: 41.0027, lng: 39.7168, capacityMW: 44.1, commissioningYear: 2013, iconType: "hydro", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "dagdelen-hes", name: "Dağdelen HES", type: "HES", city: "Kahramanmaraş", lat: 37.5753, lng: 36.9228, capacityMW: 8, commissioningYear: 2013, iconType: "hydro", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "dogancay-hes", name: "Doğançay HES", type: "HES", city: "Adana", lat: 37.0, lng: 35.3213, capacityMW: 62, commissioningYear: 2017, iconType: "hydro", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "hacininoglu-hes", name: "Hacınınoğlu HES", type: "HES", city: "Kahramanmaraş", lat: 37.62, lng: 36.86, capacityMW: 142, commissioningYear: 2011, iconType: "hydro", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "kandil-hes", name: "Kandil HES", type: "HES", city: "Kahramanmaraş", lat: 37.52, lng: 36.71, capacityMW: 208, commissioningYear: 2013, iconType: "hydro", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "kavsak-bendi-hes", name: "Kavşak Bendi HES", type: "HES", city: "Adana", lat: 37.07, lng: 35.4, capacityMW: 191, commissioningYear: 2013, iconType: "hydro", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "kopru-hes", name: "Köprü HES", type: "HES", city: "Adana", lat: 37.21, lng: 35.62, capacityMW: 156, commissioningYear: 2013, iconType: "hydro", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "kusakli-hes", name: "Kuşaklı HES", type: "HES", city: "Adana", lat: 37.12, lng: 35.51, capacityMW: 20, commissioningYear: 2013, iconType: "hydro", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "menge-hes", name: "Menge HES", type: "HES", city: "Adana", lat: 37.08, lng: 35.73, capacityMW: 89, commissioningYear: 2011, iconType: "hydro", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "sariguzel-hes", name: "Sarıgüzel HES", type: "HES", city: "Kahramanmaraş", lat: 37.69, lng: 36.78, capacityMW: 103, commissioningYear: 2013, iconType: "hydro", source: "Enerjisa seed", notes: coordinateNotes },
  { id: "yamanli-ii-hes", name: "Yamanlı II HES", type: "HES", city: "Adana", lat: 37.28, lng: 35.68, capacityMW: 82, commissioningYear: 2015, iconType: "hydro", source: "Enerjisa seed", notes: coordinateNotes }
];

export const defaultPlant = enerjisaPlants.find((plant) => plant.id === "bandirma-hibrit-bess") ?? enerjisaPlants[0];

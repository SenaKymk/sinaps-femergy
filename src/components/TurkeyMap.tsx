"use client";

import { useEffect } from "react";
import L from "leaflet";
import { MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from "react-leaflet";
import type { LatLngExpression } from "leaflet";
import type { Plant } from "@/lib/types";
import { enerjisaPlants } from "@/data/enerjisaPlants";

export interface TurkeyMapProps {
  selectedPlant?: Plant;
  onSelectPlant?: (plant: Plant) => void;
  onMapClick?: (lat: number, lng: number) => void;
  newSitePosition?: { lat: number; lng: number } | null;
  heightClass?: string;
}

const turkeyCenter: LatLngExpression = [39.0, 35.2];

const markerMeta = {
  wind: { src: "/icon-wind.png", className: "marker-wind" },
  solar: { src: "/icon-solar.png", className: "marker-solar" },
  hydro: { src: "/icon-hydro.png", className: "marker-hydro" },
  battery: { src: "/logo.png", className: "marker-battery" },
  hybrid: { src: "/icon-hybrid.png", className: "marker-hybrid" }
};

function makeIcon(iconType: Plant["iconType"], selected = false) {
  const meta = markerMeta[iconType];

  return L.divIcon({
    className: "",
    html: `<div class="map-marker ${meta.className}" style="${selected ? "transform: scale(1.14);" : ""}"><img src="${meta.src}" alt="" /></div>`,
    iconSize: [64, 64],
    iconAnchor: [32, 32],
    popupAnchor: [0, -28]
  });
}

function MapClick({ onMapClick }: { onMapClick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(event) {
      onMapClick?.(event.latlng.lat, event.latlng.lng);
    }
  });
  return null;
}

function MapFocus({ selectedPlant }: { selectedPlant?: Plant }) {
  const map = useMap();

  useEffect(() => {
    if (selectedPlant) {
      map.setView([selectedPlant.lat, selectedPlant.lng], 8, { animate: true });
    }
  }, [map, selectedPlant]);

  return null;
}

export default function TurkeyMap({
  selectedPlant,
  onSelectPlant,
  onMapClick,
  newSitePosition,
  heightClass = "h-[560px]"
}: TurkeyMapProps) {
  return (
    <div className={`relative overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm ${heightClass}`}>
      <MapContainer center={turkeyCenter} zoom={6} scrollWheelZoom className="h-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClick onMapClick={onMapClick} />
        <MapFocus selectedPlant={selectedPlant} />

        {enerjisaPlants.map((plant) => (
          <Marker
            key={plant.id}
            position={[plant.lat, plant.lng]}
            icon={makeIcon(plant.iconType, selectedPlant?.id === plant.id)}
          >
            <Popup>
              <div className="min-w-56">
                <p className="text-base font-semibold text-white">{plant.name}</p>
                <div className="mt-2 space-y-1 text-sm text-slate-300">
                  <p>Tür: {plant.type}</p>
                  <p>Şehir: {plant.city}</p>
                  <p>Kurulu güç: {plant.capacityMW} MW</p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectPlant?.(plant)}
                  className="mt-3 w-full rounded-md bg-femergy-green px-3 py-2 text-sm font-semibold text-white"
                >
                  Bu santrali seç
                </button>
              </div>
            </Popup>
          </Marker>
        ))}

        {newSitePosition ? (
          <Marker position={[newSitePosition.lat, newSitePosition.lng]} icon={makeIcon("hybrid", true)}>
            <Popup>Yeni alan noktası</Popup>
          </Marker>
        ) : null}
      </MapContainer>

      <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-md border border-slate-200 bg-white/90 p-3 text-xs text-slate-700 shadow-sm backdrop-blur">
        RES / GES / HES / Hibrit görsel santral işaretleri
      </div>
    </div>
  );
}

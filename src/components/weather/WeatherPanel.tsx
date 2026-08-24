import { CloudRain, CloudSun, Clock, RefreshCw, Sun, Thermometer, Wind } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { formatNumber } from "@/lib/scoring";
import type { Plant, PlantWeather, WeatherForecastHour } from "@/lib/types";

interface WeatherPanelProps {
  error?: string;
  loading: boolean;
  selectedPlant: Plant;
  weather: PlantWeather | null;
  onRefresh: () => void;
}

function formatTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--:--";
  return new Intl.DateTimeFormat("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Zaman bilgisi yok";
  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function windDirectionLabel(degrees: number) {
  const directions = ["K", "KD", "D", "GD", "G", "GB", "B", "KB"];
  const index = Math.round((((degrees % 360) + 360) % 360) / 45) % directions.length;
  return directions[index];
}

function plantWeatherMode(plant: Plant) {
  return {
    showWind: plant.type === "RES",
    showSolar: plant.type === "GES" || plant.type === "HIBRIT",
    showHydro: plant.type === "HES",
  };
}

function WeatherStat({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-2 text-xs uppercase text-femergy-teal">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
      <p className="mt-1 text-xs text-slate-500">{detail}</p>
    </div>
  );
}

function ForecastItem({ item, selectedPlant }: { item: WeatherForecastHour; selectedPlant: Plant }) {
  const { showWind, showSolar, showHydro } = plantWeatherMode(selectedPlant);

  return (
    <div className="min-w-[132px] rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
      <p className="font-semibold text-slate-950">{formatTime(item.time)}</p>
      <div className="mt-2 space-y-1 text-xs text-slate-600">
        <p>{formatNumber(item.temperatureC, 0)}°C</p>
        {showWind ? (
          <p>
            Rüzgar {formatNumber(item.windSpeedKmh, 0)} km/s · {windDirectionLabel(item.windDirectionDeg)}
          </p>
        ) : null}
        {showSolar ? <p>Güneş {formatNumber(item.shortwaveRadiationWm2, 0)} W/m²</p> : null}
        {showHydro ? (
          <p>
            Yağış %{formatNumber(item.precipitationProbabilityPercent, 0)} · {formatNumber(item.precipitationMm, 1)} mm
          </p>
        ) : null}
        {!showWind && !showSolar && !showHydro ? <p>Bulutluluk %{formatNumber(item.cloudCoverPercent, 0)}</p> : null}
      </div>
    </div>
  );
}

export function WeatherPanel({ error, loading, selectedPlant, weather, onRefresh }: WeatherPanelProps) {
  const current = weather?.current;
  const firstForecast = weather?.forecast[0];
  const { showWind, showSolar, showHydro } = plantWeatherMode(selectedPlant);
  const dataAccessNote = showWind
    ? "Hava verisi seçili RES koordinatından alınır; rüzgar üretim tahmini rüzgar hızı ve yönüne göre hesaplanır."
    : showSolar
      ? "Hava verisi seçili GES/hibrit koordinatından alınır; güneş üretim tahmini radyasyon ve bulutluluk verisiyle hesaplanır."
      : showHydro
        ? "Hava verisi seçili HES koordinatından alınır; yağış göstergeleri izlenir. Gerçek debi/rezervuar verisi için kurum erişimi gerekir."
        : "Hava verisi seçili santral koordinatından alınır; gerçek üretim verisi için kurum veri erişimi gerekir.";

  return (
    <section className="panel rounded-lg p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs uppercase text-femergy-teal">Canlı hava ve üretim girdileri</p>
          <h2 className="mt-2 text-xl font-semibold text-white">{selectedPlant.name}</h2>
          <p className="mt-1 text-sm text-slate-300">
            Koordinat: {selectedPlant.lat.toFixed(4)}, {selectedPlant.lng.toFixed(4)} · Otomatik 10 dakikada bir güncellenir.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-md border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Yenile
        </button>
      </div>

      {error ? (
        <div className="mt-4 rounded-md border border-femergy-danger/25 bg-femergy-danger/10 p-4 text-sm text-femergy-danger">
          {error}
        </div>
      ) : null}

      {!current && !error ? (
        <div className="mt-4 rounded-md border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
          {loading ? "Canlı hava verisi alınıyor..." : "Hava verisi bekleniyor."}
        </div>
      ) : null}

      {current ? (
        <>
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <WeatherStat
              icon={Clock}
              label="Anlık saat"
              value={formatTime(current.time)}
              detail={`${weather?.timezone ?? "Yerel zaman"} · ${formatDateTime(weather?.fetchedAt ?? "")} güncellendi`}
            />
            <WeatherStat
              icon={Thermometer}
              label="Sıcaklık"
              value={`${formatNumber(current.temperatureC, 1)}°C`}
              detail={`Hissedilen ${formatNumber(current.apparentTemperatureC, 1)}°C · Nem %${formatNumber(current.relativeHumidityPercent, 0)}`}
            />
            {showWind ? (
              <WeatherStat
                icon={Wind}
                label="Rüzgar"
                value={`${formatNumber(current.windSpeedKmh, 1)} km/s`}
                detail={`${windDirectionLabel(current.windDirectionDeg)} (${formatNumber(current.windDirectionDeg, 0)}°) · Hamle ${formatNumber(current.windGustsKmh, 1)} km/s`}
              />
            ) : null}
            {showSolar ? (
              <WeatherStat
                icon={CloudSun}
                label="Güneş / bulut"
                value={`${formatNumber(firstForecast?.shortwaveRadiationWm2 ?? 0, 0)} W/m²`}
                detail={`Bulutluluk %${formatNumber(current.cloudCoverPercent, 0)} · Yağış ${formatNumber(current.precipitationMm, 1)} mm`}
              />
            ) : null}
            {showHydro ? (
              <WeatherStat
                icon={CloudRain}
                label="Yağış göstergesi"
                value={`%${formatNumber(firstForecast?.precipitationProbabilityPercent ?? 0, 0)}`}
                detail={`Anlık yağış ${formatNumber(current.precipitationMm, 1)} mm · Nem %${formatNumber(current.relativeHumidityPercent, 0)}`}
              />
            ) : null}
          </div>

          <div className="mt-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
              <Sun className="h-4 w-4 text-femergy-yellow" />
              Sonraki saat tahmini
            </div>
            <div className="flex gap-3 overflow-x-auto pb-1">
              {weather?.forecast.slice(0, 8).map((item) => (
                <ForecastItem key={item.time} item={item} selectedPlant={selectedPlant} />
              ))}
            </div>
          </div>

          <div className="mt-4 flex gap-2 rounded-md border border-femergy-teal/20 bg-femergy-teal/10 p-3 text-xs leading-5 text-slate-200">
            <CloudRain className="mt-0.5 h-4 w-4 shrink-0 text-femergy-teal" />
            {dataAccessNote}
          </div>
        </>
      ) : null}
    </section>
  );
}

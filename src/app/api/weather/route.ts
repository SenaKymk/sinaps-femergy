import { NextResponse } from "next/server";
import type { PlantWeather, WeatherCurrent, WeatherForecastHour } from "@/lib/types";

const currentVariables = [
  "temperature_2m",
  "relative_humidity_2m",
  "apparent_temperature",
  "is_day",
  "precipitation",
  "weather_code",
  "cloud_cover",
  "wind_speed_10m",
  "wind_direction_10m",
  "wind_gusts_10m"
].join(",");

const hourlyVariables = [
  "temperature_2m",
  "wind_speed_10m",
  "wind_direction_10m",
  "wind_gusts_10m",
  "cloud_cover",
  "precipitation_probability",
  "precipitation",
  "shortwave_radiation"
].join(",");

function numberOrZero(value: unknown) {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

function stringOrEmpty(value: unknown) {
  return typeof value === "string" ? value : "";
}

function parseCurrent(payload: Record<string, unknown>): WeatherCurrent {
  const current = (payload.current ?? {}) as Record<string, unknown>;

  return {
    time: stringOrEmpty(current.time),
    temperatureC: numberOrZero(current.temperature_2m),
    apparentTemperatureC: numberOrZero(current.apparent_temperature),
    relativeHumidityPercent: numberOrZero(current.relative_humidity_2m),
    windSpeedKmh: numberOrZero(current.wind_speed_10m),
    windDirectionDeg: numberOrZero(current.wind_direction_10m),
    windGustsKmh: numberOrZero(current.wind_gusts_10m),
    cloudCoverPercent: numberOrZero(current.cloud_cover),
    precipitationMm: numberOrZero(current.precipitation),
    weatherCode: numberOrZero(current.weather_code),
    isDay: numberOrZero(current.is_day) === 1
  };
}

function parseHourlyForecast(payload: Record<string, unknown>) {
  const hourly = (payload.hourly ?? {}) as Record<string, unknown[]>;
  const times = Array.isArray(hourly.time) ? hourly.time : [];
  const now = Date.now();

  const rows: WeatherForecastHour[] = times.map((time, index) => ({
    time: stringOrEmpty(time),
    temperatureC: numberOrZero(hourly.temperature_2m?.[index]),
    windSpeedKmh: numberOrZero(hourly.wind_speed_10m?.[index]),
    windDirectionDeg: numberOrZero(hourly.wind_direction_10m?.[index]),
    windGustsKmh: numberOrZero(hourly.wind_gusts_10m?.[index]),
    cloudCoverPercent: numberOrZero(hourly.cloud_cover?.[index]),
    precipitationProbabilityPercent: numberOrZero(hourly.precipitation_probability?.[index]),
    precipitationMm: numberOrZero(hourly.precipitation?.[index]),
    shortwaveRadiationWm2: numberOrZero(hourly.shortwave_radiation?.[index])
  }));

  return rows.filter((row) => new Date(row.time).getTime() >= now).slice(0, 24);
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const latitude = Number(searchParams.get("lat"));
  const longitude = Number(searchParams.get("lng"));

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return NextResponse.json({ error: "Geçerli lat/lng parametresi gerekli." }, { status: 400 });
  }

  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("current", currentVariables);
  url.searchParams.set("hourly", hourlyVariables);
  url.searchParams.set("forecast_days", "2");
  url.searchParams.set("wind_speed_unit", "kmh");

  try {
    const response = await fetch(url, {
      next: { revalidate: 900 }
    });

    if (!response.ok) {
      throw new Error(`Open-Meteo API error ${response.status}`);
    }

    const payload = (await response.json()) as Record<string, unknown>;
    const weather: PlantWeather = {
      latitude,
      longitude,
      timezone: stringOrEmpty(payload.timezone),
      fetchedAt: new Date().toISOString(),
      current: parseCurrent(payload),
      forecast: parseHourlyForecast(payload)
    };

    return NextResponse.json({ weather });
  } catch {
    return NextResponse.json({ error: "Hava durumu verisi şu an alınamadı." }, { status: 502 });
  }
}

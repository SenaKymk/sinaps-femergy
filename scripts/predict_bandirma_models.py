from __future__ import annotations

import json
import math
import os
import sys
from datetime import datetime
from pathlib import Path
from typing import Any

os.environ.setdefault("LOKY_MAX_CPU_COUNT", "4")

import joblib
import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
MODEL_DIR = ROOT / "models" / "bandirma"
DATASET_PATH = ROOT / "veri" / "processed" / "bandirma_train_ready.csv"
BANDIRMA_PLANT_ID = "bandirma-hibrit-bess"
BANDIRMA_SOLAR_MW = 29.4
BANDIRMA_BATTERY_POWER_MW = 2.0


def unavailable(message: str) -> dict[str, Any]:
    return {
        "available": False,
        "error": message,
    }


def read_payload() -> dict[str, Any]:
    raw = sys.stdin.read().strip()
    if not raw:
        return {}
    return json.loads(raw)


def as_number(value: Any, fallback: float = 0.0) -> float:
    try:
        if value is None or value == "":
            return fallback
        return float(value)
    except (TypeError, ValueError):
        return fallback


def parse_time(value: Any) -> datetime:
    if isinstance(value, str) and value:
        normalized = value.replace("Z", "+00:00")
        try:
            return datetime.fromisoformat(normalized)
        except ValueError:
            pass
    return datetime.now()


def load_json(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


def load_bundle(name: str) -> dict[str, Any]:
    path = MODEL_DIR / f"{name}.joblib"
    if not path.exists():
        raise FileNotFoundError(f"Model dosyası bulunamadı: {path}")
    bundle = joblib.load(path)
    if not isinstance(bundle, dict) or "model" not in bundle:
        raise ValueError(f"Model paketi beklenen formatta değil: {path.name}")
    return bundle


def load_dataset() -> pd.DataFrame:
    if not DATASET_PATH.exists():
        raise FileNotFoundError(f"Eğitim verisi bulunamadı: {DATASET_PATH}")
    df = pd.read_csv(DATASET_PATH, parse_dates=["timestamp"])
    if df.empty:
        raise ValueError("Eğitim verisi boş.")
    return df.sort_values("timestamp").reset_index(drop=True)


def choose_analog_row(df: pd.DataFrame, timestamp: datetime, weather: dict[str, Any]) -> pd.Series:
    current = weather.get("current") or {}
    forecast = weather.get("forecast") or []
    first_forecast = forecast[0] if isinstance(forecast, list) and forecast else {}

    candidates = df[(df["timestamp"].dt.month == timestamp.month) & (df["timestamp"].dt.hour == timestamp.hour)].copy()
    if candidates.empty:
        candidates = df[df["timestamp"].dt.hour == timestamp.hour].copy()
    if candidates.empty:
        candidates = df.copy()

    temperature = as_number(current.get("temperatureC"), float(candidates["temperature_c"].median()))
    wind_speed = as_number(current.get("windSpeedKmh"), float(candidates["wind_speed_10m_kmh"].median()))
    cloud_cover = as_number(current.get("cloudCoverPercent"), float(candidates["cloud_cover_percent"].median()))
    radiation = as_number(
        first_forecast.get("shortwaveRadiationWm2"),
        float(candidates["shortwave_radiation_wm2"].median()),
    )

    distance = (
        (candidates["temperature_c"] - temperature).abs() * 0.7
        + (candidates["wind_speed_10m_kmh"] - wind_speed).abs() * 0.5
        + (candidates["cloud_cover_percent"] - cloud_cover).abs() * 0.08
        + (candidates["shortwave_radiation_wm2"] - radiation).abs() * 0.01
    )
    return candidates.loc[distance.idxmin()].copy()


def estimate_solar_mwh(radiation_wm2: float, cloud_cover_percent: float, solar_boost_percent: float) -> float:
    capacity_mw = BANDIRMA_SOLAR_MW * (1 + solar_boost_percent / 100)
    irradiance_factor = max(0.0, min(1.05, radiation_wm2 / 1000))
    cloud_factor = max(0.35, 1 - cloud_cover_percent / 160)
    return round(capacity_mw * irradiance_factor * cloud_factor * 0.88, 4)


def build_feature_row(payload: dict[str, Any], feature_columns: list[str], df: pd.DataFrame) -> tuple[pd.DataFrame, dict[str, Any]]:
    weather = payload.get("weather") or {}
    current = weather.get("current") or {}
    forecast = weather.get("forecast") or []
    first_forecast = forecast[0] if isinstance(forecast, list) and forecast else {}
    controls = payload.get("controls") or {}

    timestamp = parse_time(current.get("time") or first_forecast.get("time"))
    analog = choose_analog_row(df, timestamp, weather)
    row = {column: as_number(analog.get(column), 0.0) for column in feature_columns}

    hour = timestamp.hour
    month = timestamp.month
    day_of_week = timestamp.weekday()
    cloud_cover = as_number(current.get("cloudCoverPercent"), row.get("cloud_cover_percent", 0.0))
    radiation = as_number(first_forecast.get("shortwaveRadiationWm2"), row.get("shortwave_radiation_wm2", 0.0))
    solar_boost = as_number(controls.get("solarBoostPercent"), 0.0)
    price_multiplier = as_number(controls.get("priceMultiplier"), 1.0)
    estimated_solar = estimate_solar_mwh(radiation, cloud_cover, solar_boost)
    previous_solar = row.get("rt_gunes", 0.0)

    row.update(
        {
            "rt_gunes": estimated_solar,
            "rt_toplam": max(0.0, row.get("rt_toplam", 0.0) - previous_solar + estimated_solar),
            "ptf_usd_mwh": row.get("ptf_usd_mwh", 0.0) * price_multiplier,
            "ptf_try_mwh": row.get("ptf_try_mwh", 0.0) * price_multiplier,
            "smf_try_mwh": row.get("smf_try_mwh", 0.0) * price_multiplier,
            "temperature_c": as_number(current.get("temperatureC"), row.get("temperature_c", 0.0)),
            "cloud_cover_percent": cloud_cover,
            "cloud_cover_low_percent": cloud_cover * 0.45,
            "cloud_cover_mid_percent": cloud_cover * 0.35,
            "cloud_cover_high_percent": cloud_cover * 0.2,
            "wind_speed_10m_kmh": as_number(current.get("windSpeedKmh"), row.get("wind_speed_10m_kmh", 0.0)),
            "wind_direction_10m_deg": as_number(current.get("windDirectionDeg"), row.get("wind_direction_10m_deg", 0.0)),
            "precipitation_mm": as_number(current.get("precipitationMm"), row.get("precipitation_mm", 0.0)),
            "shortwave_radiation_wm2": radiation,
            "direct_radiation_wm2": radiation * max(0.0, 1 - cloud_cover / 130),
            "diffuse_radiation_wm2": radiation * min(0.8, 0.25 + cloud_cover / 180),
            "direct_normal_irradiance_wm2": radiation * max(0.0, 1 - cloud_cover / 150) * 1.05,
            "sunshine_duration_s": max(0.0, min(3600.0, radiation / 1000 * 3600 * max(0.25, 1 - cloud_cover / 120))),
            "hour": hour,
            "day_of_week": day_of_week,
            "month": month,
            "is_weekend": 1 if day_of_week >= 5 else 0,
            "hour_sin": math.sin(2 * math.pi * hour / 24),
            "hour_cos": math.cos(2 * math.pi * hour / 24),
            "month_sin": math.sin(2 * math.pi * month / 12),
            "month_cos": math.cos(2 * math.pi * month / 12),
        }
    )

    frame = pd.DataFrame([{column: row[column] for column in feature_columns}])
    summary = {
        "timestamp": timestamp.isoformat(),
        "historicalAnalogTimestamp": str(analog["timestamp"]),
        "currentPriceUsdMWh": round(float(row["ptf_usd_mwh"]), 2),
        "estimatedCurrentSolarMWh": estimated_solar,
        "radiationWm2": round(radiation, 2),
        "cloudCoverPercent": round(cloud_cover, 2),
        "temperatureC": round(float(row["temperature_c"]), 2),
        "windSpeedKmh": round(float(row["wind_speed_10m_kmh"]), 2),
    }
    return frame, summary


def compact_metrics(metrics: dict[str, Any]) -> dict[str, Any]:
    models = metrics.get("models") or {}
    battery = models.get("battery_action") or {}
    return {
        "rows": metrics.get("rows"),
        "trainRows": metrics.get("train_rows"),
        "testRows": metrics.get("test_rows"),
        "trainPeriod": metrics.get("train_period"),
        "testPeriod": metrics.get("test_period"),
        "solarNextHour": models.get("solar_next_hour"),
        "priceNextHour": models.get("price_next_hour"),
        "batteryAction": {
            "accuracy": battery.get("accuracy"),
            "macroF1": battery.get("macro_f1"),
            "weightedF1": battery.get("weighted_f1"),
            "classes": battery.get("classes"),
        },
    }


def predict(payload: dict[str, Any]) -> dict[str, Any]:
    selected_plant = payload.get("selectedPlant") or {}
    plant_id = selected_plant.get("id")
    if plant_id != BANDIRMA_PLANT_ID:
        return unavailable("Model entegrasyonu şu an Bandırma Hibrit GES + BESS için hazır.")

    required_paths = [
        MODEL_DIR / "solar_next_hour.joblib",
        MODEL_DIR / "price_next_hour.joblib",
        MODEL_DIR / "battery_action.joblib",
        MODEL_DIR / "feature_columns.json",
        MODEL_DIR / "metrics.json",
        DATASET_PATH,
    ]
    missing = [str(path.relative_to(ROOT)) for path in required_paths if not path.exists()]
    if missing:
        return unavailable(f"Eksik model/veri dosyası: {', '.join(missing)}")

    feature_columns = load_json(MODEL_DIR / "feature_columns.json")["feature_columns"]
    metrics = load_json(MODEL_DIR / "metrics.json")
    df = load_dataset()
    features, input_summary = build_feature_row(payload, feature_columns, df)

    solar_bundle = load_bundle("solar_next_hour")
    price_bundle = load_bundle("price_next_hour")
    battery_bundle = load_bundle("battery_action")

    solar_next = max(0.0, float(solar_bundle["model"].predict(features)[0]))
    price_next = max(0.0, float(price_bundle["model"].predict(features)[0]))

    classifier = battery_bundle["model"]
    encoder = battery_bundle["label_encoder"]
    predicted_encoded = classifier.predict(features)
    action = str(encoder.inverse_transform(predicted_encoded)[0])

    probabilities: dict[str, float] = {}
    confidence = 1.0
    if hasattr(classifier, "predict_proba"):
        raw_probabilities = classifier.predict_proba(features)[0]
        class_labels = [str(label) for label in encoder.classes_]
        probabilities = {
            label: round(float(probability), 4)
            for label, probability in zip(class_labels, raw_probabilities)
        }
        confidence = probabilities.get(action, float(max(raw_probabilities)))

    controls = payload.get("controls") or {}
    battery_capacity = max(0.0, as_number(controls.get("batteryCapacityMWh"), 4.0))
    battery_power = min(BANDIRMA_BATTERY_POWER_MW, max(0.0, battery_capacity / 2))
    if action == "discharge":
        suggested_power = -battery_power
        expected_revenue = battery_power * price_next
    elif action == "charge":
        suggested_power = battery_power
        current_price = input_summary["currentPriceUsdMWh"]
        expected_revenue = battery_power * max(0.0, price_next - current_price) * 0.9
    else:
        suggested_power = 0.0
        expected_revenue = 0.0

    return {
        "available": True,
        "plantId": plant_id,
        "generatedAt": datetime.now().isoformat(),
        "featureTimestamp": input_summary["timestamp"],
        "historicalAnalogTimestamp": input_summary["historicalAnalogTimestamp"],
        "predictions": {
            "solarNextHourMWh": round(solar_next, 2),
            "priceNextHourUsdMWh": round(price_next, 2),
            "batteryAction": action,
            "batteryActionLabel": {
                "charge": "Bataryayı şarj et",
                "discharge": "Bataryadan şebekeye satış",
                "hold": "Bekle ve izle",
            }.get(action, action),
            "batteryActionConfidence": round(float(confidence), 4),
            "batteryActionProbabilities": probabilities,
            "suggestedBatteryPowerMW": round(suggested_power, 2),
            "expectedRevenueUsd": round(expected_revenue, 2),
        },
        "modelInfo": {
            "algorithm": "HistGradientBoosting",
            "trainingMode": "Klasik ML; epoch kullanılmaz",
            "regressionMaxIter": 350,
            "classificationMaxIter": 300,
            "metrics": compact_metrics(metrics),
        },
        "inputSummary": input_summary,
    }


def main() -> None:
    try:
        result = predict(read_payload())
    except Exception as error:  # UI'nin kırılmaması için hatayı JSON olarak döndürüyoruz.
        result = unavailable(str(error))
    print(json.dumps(result, ensure_ascii=True))


if __name__ == "__main__":
    main()

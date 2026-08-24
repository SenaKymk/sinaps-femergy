from __future__ import annotations

import csv
from pathlib import Path
from typing import Iterable

import numpy as np
import pandas as pd


ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "veri"
OUT_DIR = DATA_DIR / "processed"
START = pd.Timestamp("2025-06-30 00:00")
END = pd.Timestamp("2026-06-30 23:00")


def sniff_delimiter(path: Path) -> str:
    text = path.read_text(encoding="utf-8-sig", errors="replace")[:4096]
    try:
        return csv.Sniffer().sniff(text, delimiters=";,\t,").delimiter
    except csv.Error:
        return ";"


def normalize_name(name: str) -> str:
    replacements = {
        "ı": "i",
        "İ": "i",
        "ğ": "g",
        "Ğ": "g",
        "ü": "u",
        "Ü": "u",
        "ş": "s",
        "Ş": "s",
        "ö": "o",
        "Ö": "o",
        "ç": "c",
        "Ç": "c",
        "(": "",
        ")": "",
        "/": "_",
        "²": "2",
        "°": "",
    }
    normalized = name.strip()
    for source, target in replacements.items():
        normalized = normalized.replace(source, target)
    return (
        normalized.lower()
        .replace(" ", "_")
        .replace("-", "_")
        .replace("__", "_")
        .strip("_")
    )


def parse_tr_number(series: pd.Series) -> pd.Series:
    if not pd.api.types.is_object_dtype(series):
        return pd.to_numeric(series, errors="coerce")

    cleaned = (
        series.astype(str)
        .str.strip()
        .str.replace(".", "", regex=False)
        .str.replace(",", ".", regex=False)
        .replace({"": None, "nan": None, "None": None})
    )
    return pd.to_numeric(cleaned, errors="coerce")


def parse_datetime(df: pd.DataFrame) -> pd.Series:
    if "time" in df.columns:
        return pd.to_datetime(df["time"], errors="coerce")

    if "Tarih" not in df.columns:
        raise ValueError("CSV dosyasında Tarih/time kolonu bulunamadı.")

    tarih = df["Tarih"].astype(str).str.strip()
    if tarih.str.contains(":", regex=False).any():
        return pd.to_datetime(tarih, format="%d.%m.%Y %H:%M", errors="coerce")

    saat = df.get("Saat", "0")
    saat = pd.Series(saat, index=df.index).astype(str).str.strip()
    saat = saat.str.replace(":00", "", regex=False).str.replace(":", "", regex=False)
    hour = pd.to_numeric(saat, errors="coerce").fillna(0).astype(int).astype(str).str.zfill(2)
    return pd.to_datetime(tarih + " " + hour + ":00", format="%d.%m.%Y %H:%M", errors="coerce")


def read_semicolon_csv(path: Path) -> pd.DataFrame:
    return pd.read_csv(path, sep=sniff_delimiter(path), encoding="utf-8-sig")


def clean_hourly_table(path: Path, prefix: str, skiprows: int = 0) -> pd.DataFrame:
    if skiprows:
        df = pd.read_csv(path, skiprows=skiprows)
    else:
        df = read_semicolon_csv(path)

    timestamp = parse_datetime(df)
    cleaned = pd.DataFrame({"timestamp": timestamp})

    for column in df.columns:
        if column in {"Tarih", "Saat", "time"}:
            continue
        normalized = normalize_name(column)
        cleaned[f"{prefix}_{normalized}"] = parse_tr_number(df[column])

    cleaned = cleaned.dropna(subset=["timestamp"])
    cleaned = cleaned[(cleaned["timestamp"] >= START) & (cleaned["timestamp"] <= END)]
    cleaned = cleaned.sort_values("timestamp")
    cleaned = cleaned.drop_duplicates(subset=["timestamp"], keep="last")
    return cleaned


def concat_files(paths: Iterable[Path], prefix: str) -> pd.DataFrame:
    frames = [clean_hourly_table(path, prefix) for path in sorted(paths)]
    combined = pd.concat(frames, ignore_index=True)
    return combined.sort_values("timestamp").drop_duplicates(subset=["timestamp"], keep="last")


def add_time_features(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["hour"] = out["timestamp"].dt.hour
    out["day_of_week"] = out["timestamp"].dt.dayofweek
    out["month"] = out["timestamp"].dt.month
    out["is_weekend"] = out["day_of_week"].isin([5, 6]).astype(int)
    out["hour_sin"] = np.sin(2 * np.pi * out["hour"] / 24)
    out["hour_cos"] = np.cos(2 * np.pi * out["hour"] / 24)
    out["month_sin"] = np.sin(2 * np.pi * out["month"] / 12)
    out["month_cos"] = np.cos(2 * np.pi * out["month"] / 12)
    return out


def add_model_targets(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["target_rt_gunes_next_1h"] = out["rt_gunes"].shift(-1)
    out["target_rt_toplam_next_1h"] = out["rt_toplam"].shift(-1)
    out["target_ptf_usd_next_1h"] = out["ptf_usd_mwh"].shift(-1)

    daily_key = out["timestamp"].dt.date
    daily_median_price = out.groupby(daily_key)["ptf_usd_mwh"].transform("median")
    daily_high_price = out.groupby(daily_key)["ptf_usd_mwh"].transform(lambda series: series.quantile(0.75))
    solar_threshold = out["rt_gunes"].quantile(0.65)

    charge = (
        (out["rt_gunes"] >= solar_threshold)
        & (out["shortwave_radiation_wm2"] > 250)
        & (out["ptf_usd_mwh"] <= daily_median_price)
    )
    discharge = (
        (out["hour"].between(18, 22))
        & (out["ptf_usd_mwh"] >= daily_high_price)
    )

    out["battery_action"] = np.select(
        [charge, discharge],
        ["charge", "discharge"],
        default="hold",
    )
    out["battery_action_score"] = np.select(
        [charge, discharge],
        [1, -1],
        default=0,
    )
    out["battery_power_mw_reference"] = 2
    out["battery_capacity_mwh_reference"] = 4
    return out


def add_quality_flags(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["is_missing_any_core"] = out[
        [
            "rt_toplam",
            "rt_dogal_gaz",
            "ptf_usd_mwh",
            "temperature_c",
            "shortwave_radiation_wm2",
            "target_rt_gunes_next_1h",
            "target_rt_toplam_next_1h",
            "target_ptf_usd_next_1h",
        ]
    ].isna().any(axis=1).astype(int)
    out["is_zero_total_generation"] = (out["rt_toplam"].fillna(0) == 0).astype(int)
    out["is_zero_price"] = (out["ptf_usd_mwh"].fillna(0) == 0).astype(int)
    out["model_train_ready"] = (
        (out["is_missing_any_core"] == 0)
        & (out["is_zero_total_generation"] == 0)
        & (out["is_zero_price"] == 0)
    ).astype(int)
    return out


def build_dataset() -> tuple[pd.DataFrame, dict[str, object]]:
    hourly_index = pd.DataFrame({"timestamp": pd.date_range(START, END, freq="h")})

    realtime_generation = concat_files(DATA_DIR.glob("Gercek_Zamanli_Uretim-*.csv"), "rt")
    settlement = concat_files(DATA_DIR.glob("Uzlastirma_Esas_Veris_Miktari-*.csv"), "settlement")
    consumption = clean_hourly_table(DATA_DIR / "Gercek_Zamanli_Tuketim-30062025-30062026.csv", "system")
    ptf = clean_hourly_table(DATA_DIR / "Piyasa_Takas_Fiyati-06-2025-07-2026.csv", "ptf")
    smf = clean_hourly_table(DATA_DIR / "Sistem_Marjinal_Fiyati-30062025-30062026.csv", "smf")
    weather = clean_hourly_table(DATA_DIR / "open-meteo-40.32N27.97E39m.csv", "weather", skiprows=3)

    dataset = hourly_index
    for frame in [realtime_generation, settlement, consumption, ptf, smf, weather]:
        dataset = dataset.merge(frame, on="timestamp", how="left")

    rename_map = {
        "system_tuketim_miktarimwh": "system_consumption_mwh",
        "ptf_ptf_tl_mwh": "ptf_try_mwh",
        "ptf_ptf_usd_mwh": "ptf_usd_mwh",
        "ptf_ptf_eur_mwh": "ptf_eur_mwh",
        "smf_smf_tl_mwh": "smf_try_mwh",
        "weather_temperature_2m_c": "temperature_c",
        "weather_cloud_cover_%": "cloud_cover_percent",
        "weather_cloud_cover_low_%": "cloud_cover_low_percent",
        "weather_cloud_cover_mid_%": "cloud_cover_mid_percent",
        "weather_cloud_cover_high_%": "cloud_cover_high_percent",
        "weather_wind_speed_10m_km_h": "wind_speed_10m_kmh",
        "weather_wind_direction_10m": "wind_direction_10m_deg",
        "weather_wind_direction_10m_": "wind_direction_10m_deg",
        "weather_precipitation_mm": "precipitation_mm",
        "weather_shortwave_radiation_w_m2": "shortwave_radiation_wm2",
        "weather_direct_radiation_w_m2": "direct_radiation_wm2",
        "weather_diffuse_radiation_w_m2": "diffuse_radiation_wm2",
        "weather_direct_normal_irradiance_w_m2": "direct_normal_irradiance_wm2",
        "weather_sunshine_duration_s": "sunshine_duration_s",
    }
    dataset = dataset.rename(columns=rename_map)

    dataset = add_time_features(dataset)
    dataset = add_model_targets(dataset)
    dataset = add_quality_flags(dataset)

    report = {
        "rows": len(dataset),
        "start": dataset["timestamp"].min(),
        "end": dataset["timestamp"].max(),
        "train_ready_rows": int(dataset["model_train_ready"].sum()),
        "missing_core_rows": int(dataset["is_missing_any_core"].sum()),
        "zero_generation_rows": int(dataset["is_zero_total_generation"].sum()),
        "zero_price_rows": int(dataset["is_zero_price"].sum()),
        "columns": len(dataset.columns),
    }
    return dataset, report


def write_report(report: dict[str, object], dataset: pd.DataFrame) -> None:
    target_columns = [
        "rt_toplam",
        "rt_dogal_gaz",
        "rt_gunes",
        "ptf_usd_mwh",
        "shortwave_radiation_wm2",
        "wind_speed_10m_kmh",
        "temperature_c",
        "model_train_ready",
    ]
    lines = [
        "# Bandırma Veri Hazırlama Raporu",
        "",
        f"- Satır sayısı: {report['rows']}",
        f"- Tarih aralığı: {report['start']} - {report['end']}",
        f"- Kolon sayısı: {report['columns']}",
        f"- Eğitim için hazır satır: {report['train_ready_rows']}",
        f"- Temel alan eksiği olan satır: {report['missing_core_rows']}",
        f"- Sıfır toplam üretim satırı: {report['zero_generation_rows']}",
        f"- Sıfır fiyat satırı: {report['zero_price_rows']}",
        "",
        "## Önerilen Model Hedefleri",
        "",
        "- `rt_gunes`: Bandırma hibrit GES üretim tahmini için ana hedef.",
        "- `rt_toplam`: tesis toplam üretim tahmini için hedef.",
        "- `target_rt_gunes_next_1h`: 1 saat sonrası GES üretim tahmini hedefi.",
        "- `target_ptf_usd_next_1h`: 1 saat sonrası fiyat tahmini hedefi.",
        "- `battery_action`: fiyat, GES üretimi ve saat etkisine göre demo karar etiketi (`charge`, `discharge`, `hold`).",
        "",
        "## Kritik Kolon Dolulukları",
        "",
    ]

    for column in target_columns:
        if column in dataset.columns:
            missing = int(dataset[column].isna().sum())
            zero = int((dataset[column].fillna(0) == 0).sum())
            lines.append(f"- `{column}`: eksik={missing}, sıfır={zero}")

    lines.extend(
        [
            "",
            "## Not",
            "",
            "Bu çıktı model eğitimi için doğrudan kullanılabilir bir saatlik master dataset üretir. "
            "Ancak sıfır üretim saatleri gerçek duruş/bakım mı yoksa veri eksikliği mi kontrol edilmelidir.",
        ]
    )

    (OUT_DIR / "bandirma_data_quality_report.md").write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    dataset, report = build_dataset()
    dataset.to_csv(OUT_DIR / "bandirma_hourly_dataset.csv", index=False, encoding="utf-8")
    train = dataset[dataset["model_train_ready"] == 1].copy()
    train.to_csv(OUT_DIR / "bandirma_train_ready.csv", index=False, encoding="utf-8")
    write_report(report, dataset)
    print(f"Wrote {OUT_DIR / 'bandirma_hourly_dataset.csv'} ({len(dataset)} rows)")
    print(f"Wrote {OUT_DIR / 'bandirma_train_ready.csv'} ({len(train)} rows)")
    print(f"Wrote {OUT_DIR / 'bandirma_data_quality_report.md'}")


if __name__ == "__main__":
    main()

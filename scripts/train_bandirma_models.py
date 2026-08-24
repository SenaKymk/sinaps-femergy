from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import HistGradientBoostingClassifier, HistGradientBoostingRegressor
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    f1_score,
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)
from sklearn.preprocessing import LabelEncoder


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_DATASET = ROOT / "veri" / "processed" / "bandirma_train_ready.csv"
DEFAULT_OUTPUT_DIR = ROOT / "models" / "bandirma"
PREPARE_SCRIPT = ROOT / "scripts" / "prepare_bandirma_dataset.py"
RANDOM_STATE = 42


FEATURE_COLUMNS = [
    "rt_gunes",
    "rt_toplam",
    "rt_dogal_gaz",
    "system_consumption_mwh",
    "ptf_usd_mwh",
    "ptf_try_mwh",
    "smf_try_mwh",
    "temperature_c",
    "cloud_cover_percent",
    "cloud_cover_low_percent",
    "cloud_cover_mid_percent",
    "cloud_cover_high_percent",
    "wind_speed_10m_kmh",
    "wind_direction_10m_deg",
    "precipitation_mm",
    "shortwave_radiation_wm2",
    "direct_radiation_wm2",
    "diffuse_radiation_wm2",
    "direct_normal_irradiance_wm2",
    "sunshine_duration_s",
    "hour",
    "day_of_week",
    "month",
    "is_weekend",
    "hour_sin",
    "hour_cos",
    "month_sin",
    "month_cos",
]


REGRESSION_TARGETS = {
    "solar_next_hour": "target_rt_gunes_next_1h",
    "price_next_hour": "target_ptf_usd_next_1h",
}

CLASSIFICATION_TARGETS = {
    "battery_action": "battery_action",
}


def ensure_dataset(path: Path, rebuild: bool) -> None:
    if rebuild or not path.exists():
        if not PREPARE_SCRIPT.exists():
            raise FileNotFoundError(f"Veri hazırlama scripti bulunamadı: {PREPARE_SCRIPT}")
        subprocess.run([sys.executable, str(PREPARE_SCRIPT)], cwd=ROOT, check=True)

    if not path.exists():
        raise FileNotFoundError(f"Eğitim verisi bulunamadı: {path}")


def load_dataset(path: Path) -> pd.DataFrame:
    df = pd.read_csv(path, parse_dates=["timestamp"])
    missing_features = [column for column in FEATURE_COLUMNS if column not in df.columns]
    missing_targets = [
        target
        for target in list(REGRESSION_TARGETS.values()) + list(CLASSIFICATION_TARGETS.values())
        if target not in df.columns
    ]

    if missing_features:
        raise ValueError(f"Eksik feature kolonları: {missing_features}")
    if missing_targets:
        raise ValueError(f"Eksik hedef kolonları: {missing_targets}")

    df = df.sort_values("timestamp").reset_index(drop=True)
    return df


def chronological_split(df: pd.DataFrame, test_ratio: float) -> tuple[pd.DataFrame, pd.DataFrame]:
    if not 0 < test_ratio < 0.5:
        raise ValueError("--test-ratio 0 ile 0.5 arasında olmalı.")

    split_index = int(len(df) * (1 - test_ratio))
    train_df = df.iloc[:split_index].copy()
    test_df = df.iloc[split_index:].copy()

    if train_df.empty or test_df.empty:
        raise ValueError("Train/test split boş veri üretti.")

    return train_df, test_df


def regression_metrics(y_true: pd.Series, y_pred: np.ndarray) -> dict[str, float]:
    rmse = mean_squared_error(y_true, y_pred) ** 0.5
    return {
        "mae": round(float(mean_absolute_error(y_true, y_pred)), 4),
        "rmse": round(float(rmse), 4),
        "r2": round(float(r2_score(y_true, y_pred)), 4),
    }


def train_regressor(train_df: pd.DataFrame, test_df: pd.DataFrame, target: str) -> tuple[HistGradientBoostingRegressor, dict[str, float]]:
    train_data = train_df.dropna(subset=[target])
    test_data = test_df.dropna(subset=[target])
    model = HistGradientBoostingRegressor(
        learning_rate=0.06,
        max_iter=350,
        l2_regularization=0.08,
        random_state=RANDOM_STATE,
    )
    model.fit(train_data[FEATURE_COLUMNS], train_data[target])
    predictions = model.predict(test_data[FEATURE_COLUMNS])
    return model, regression_metrics(test_data[target], predictions)


def train_classifier(
    train_df: pd.DataFrame,
    test_df: pd.DataFrame,
    target: str,
) -> tuple[dict[str, Any], dict[str, Any]]:
    encoder = LabelEncoder()
    y_train = encoder.fit_transform(train_df[target])
    y_test = encoder.transform(test_df[target])

    model = HistGradientBoostingClassifier(
        learning_rate=0.05,
        max_iter=300,
        l2_regularization=0.08,
        random_state=RANDOM_STATE,
    )
    model.fit(train_df[FEATURE_COLUMNS], y_train)
    predictions = model.predict(test_df[FEATURE_COLUMNS])

    metrics = {
        "accuracy": round(float(accuracy_score(y_test, predictions)), 4),
        "macro_f1": round(float(f1_score(y_test, predictions, average="macro")), 4),
        "weighted_f1": round(float(f1_score(y_test, predictions, average="weighted")), 4),
        "classes": encoder.classes_.tolist(),
        "report": classification_report(
            y_test,
            predictions,
            target_names=encoder.classes_,
            output_dict=True,
            zero_division=0,
        ),
    }
    return {"model": model, "label_encoder": encoder}, metrics


def save_json(path: Path, payload: dict[str, Any]) -> None:
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")


def print_dataset_summary(df: pd.DataFrame, test_ratio: float) -> None:
    train_df, test_df = chronological_split(df, test_ratio)
    print("Dataset hazır.")
    print(f"Satır: {len(df)}")
    print(f"Tarih aralığı: {df['timestamp'].min()} - {df['timestamp'].max()}")
    print(f"Train: {len(train_df)} satır ({train_df['timestamp'].min()} - {train_df['timestamp'].max()})")
    print(f"Test: {len(test_df)} satır ({test_df['timestamp'].min()} - {test_df['timestamp'].max()})")
    print("Batarya aksiyon dağılımı:")
    print(df["battery_action"].value_counts().to_string())


def train_all(dataset_path: Path, output_dir: Path, test_ratio: float, dry_run: bool) -> None:
    df = load_dataset(dataset_path)
    print_dataset_summary(df, test_ratio)

    if dry_run:
        print("Dry run tamamlandı; model eğitimi başlatılmadı.")
        return

    train_df, test_df = chronological_split(df, test_ratio)
    output_dir.mkdir(parents=True, exist_ok=True)

    metrics: dict[str, Any] = {
        "dataset": str(dataset_path.relative_to(ROOT)),
        "rows": len(df),
        "feature_columns": FEATURE_COLUMNS,
        "train_rows": len(train_df),
        "test_rows": len(test_df),
        "train_period": {
            "start": str(train_df["timestamp"].min()),
            "end": str(train_df["timestamp"].max()),
        },
        "test_period": {
            "start": str(test_df["timestamp"].min()),
            "end": str(test_df["timestamp"].max()),
        },
        "models": {},
    }

    for model_name, target in REGRESSION_TARGETS.items():
        print(f"Eğitiliyor: {model_name} -> {target}")
        model, model_metrics = train_regressor(train_df, test_df, target)
        joblib.dump(
            {
                "model": model,
                "feature_columns": FEATURE_COLUMNS,
                "target": target,
                "task": "regression",
            },
            output_dir / f"{model_name}.joblib",
        )
        metrics["models"][model_name] = model_metrics
        print(model_metrics)

    for model_name, target in CLASSIFICATION_TARGETS.items():
        print(f"Eğitiliyor: {model_name} -> {target}")
        bundle, model_metrics = train_classifier(train_df, test_df, target)
        joblib.dump(
            {
                **bundle,
                "feature_columns": FEATURE_COLUMNS,
                "target": target,
                "task": "classification",
            },
            output_dir / f"{model_name}.joblib",
        )
        metrics["models"][model_name] = model_metrics
        print({key: value for key, value in model_metrics.items() if key != "report"})

    save_json(output_dir / "metrics.json", metrics)
    save_json(output_dir / "feature_columns.json", {"feature_columns": FEATURE_COLUMNS})
    print(f"Model çıktıları yazıldı: {output_dir}")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Bandırma hibrit GES + BESS demo modellerini eğitir.")
    parser.add_argument("--dataset", type=Path, default=DEFAULT_DATASET, help="Eğitim CSV yolu.")
    parser.add_argument("--output-dir", type=Path, default=DEFAULT_OUTPUT_DIR, help="Model çıktı klasörü.")
    parser.add_argument("--test-ratio", type=float, default=0.2, help="Zaman bazlı test oranı.")
    parser.add_argument("--rebuild-data", action="store_true", help="Önce veri hazırlama scriptini yeniden çalıştır.")
    parser.add_argument("--dry-run", action="store_true", help="Veriyi doğrula, eğitim başlatma.")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    ensure_dataset(args.dataset, args.rebuild_data)
    train_all(args.dataset, args.output_dir, args.test_ratio, args.dry_run)


if __name__ == "__main__":
    main()

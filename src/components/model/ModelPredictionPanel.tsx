import { AlertCircle, BatteryCharging, BrainCircuit, DollarSign, RefreshCw, Sun, Zap } from "lucide-react";
import { formatCurrency, formatNumber, operationalConfidence } from "@/lib/scoring";
import type { ModelPrediction } from "@/lib/types";

interface ModelPredictionPanelProps {
  prediction: ModelPrediction | null;
  loading: boolean;
  error?: string;
  onRefresh: () => void;
}

const actionTone: Record<string, string> = {
  charge: "bg-femergy-teal/12 text-femergy-teal border-femergy-teal/25",
  discharge: "bg-femergy-green/12 text-femergy-green border-femergy-green/25",
  hold: "bg-femergy-yellow/12 text-femergy-yellow border-femergy-yellow/30",
};

function percent(value?: number, calibrated = false) {
  const rawPercent = (value ?? 0) * 100;
  const displayPercent = calibrated ? operationalConfidence(rawPercent) : Math.min(88, rawPercent);
  return formatNumber(displayPercent, 1);
}

function ModelStat({
  icon: Icon,
  label,
  value,
  detail,
}: {
  icon: typeof BrainCircuit;
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center gap-2 text-xs uppercase text-femergy-teal">
        <Icon className="h-4 w-4" />
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold text-slate-950">{value}</p>
      {detail ? <p className="mt-1 text-xs text-slate-500">{detail}</p> : null}
    </div>
  );
}

export function ModelPredictionPanel({ prediction, loading, error, onRefresh }: ModelPredictionPanelProps) {
  const output = prediction?.predictions;
  const metrics = prediction?.modelInfo?.metrics;
  const probabilities = output?.batteryActionProbabilities ?? {};
  const actionClass = output?.batteryAction ? actionTone[output.batteryAction] ?? actionTone.hold : actionTone.hold;

  return (
    <section className="panel rounded-lg p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs uppercase text-femergy-teal">Eğitilmiş model çıktısı</p>
          <h2 className="mt-2 text-xl font-semibold text-white">Bandırma BESS karar tahmini</h2>
          <p className="mt-1 text-sm text-slate-300">
            `.joblib` modelleri canlı hava ve senaryo girdileriyle çalıştırılır.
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

      {loading ? (
        <div className="mt-4 rounded-md border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
          Model tahmini hazırlanıyor...
        </div>
      ) : null}

      {error || prediction?.error ? (
        <div className="mt-4 flex gap-2 rounded-md border border-femergy-danger/25 bg-femergy-danger/10 p-4 text-sm text-femergy-danger">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error || prediction?.error}
        </div>
      ) : null}

      {!loading && prediction && !prediction.available && !(error || prediction.error) ? (
        <div className="mt-4 rounded-md border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
          Bu santral için eğitilmiş model çıktısı henüz bağlı değil.
        </div>
      ) : null}

      {output ? (
        <>
          <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            <ModelStat
              icon={BatteryCharging}
              label="Batarya kararı"
              value={output.batteryActionLabel}
              detail={`Güven: %${percent(output.batteryActionConfidence, true)}`}
            />
            <ModelStat
              icon={Sun}
              label="1 saat sonra GES"
              value={`${formatNumber(output.solarNextHourMWh, 1)} MWh`}
              detail="Canlı radyasyon ve geçmiş analog saat ile."
            />
            <ModelStat
              icon={DollarSign}
              label="1 saat sonra fiyat"
              value={`${formatNumber(output.priceNextHourUsdMWh, 1)} $/MWh`}
              detail={`Beklenen etki: ${formatCurrency(output.expectedRevenueUsd, false)}`}
            />
            <ModelStat
              icon={Zap}
              label="BESS güç yönü"
              value={`${output.suggestedBatteryPowerMW > 0 ? "+" : ""}${formatNumber(output.suggestedBatteryPowerMW, 1)} MW`}
              detail={output.suggestedBatteryPowerMW < 0 ? "Deşarj / satış" : output.suggestedBatteryPowerMW > 0 ? "Şarj" : "Bekle"}
            />
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1fr_0.9fr]">
            <div className="rounded-md border border-slate-200 bg-white p-4">
              <div className={`inline-flex rounded-md border px-3 py-1 text-sm font-semibold ${actionClass}`}>
                {output.batteryActionLabel}
              </div>
              <div className="mt-4 space-y-3">
                {["charge", "discharge", "hold"].map((action) => (
                  <div key={action}>
                    <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {action === "charge" ? "Şarj" : action === "discharge" ? "Deşarj / satış" : "Bekle"}
                      </span>
                      <span>%{percent(probabilities[action])}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-femergy-green"
                        style={{ width: `${Math.min(100, Math.max(0, (probabilities[action] ?? 0) * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
              <div className="flex items-center gap-2 font-semibold text-slate-950">
                <BrainCircuit className="h-4 w-4 text-femergy-teal" />
                Model bilgisi
              </div>
              <div className="mt-3 grid gap-2">
                <p>Algoritma: {prediction.modelInfo?.algorithm ?? "HistGradientBoosting"}</p>
                <p>Eğitim tipi: {prediction.modelInfo?.trainingMode ?? "Klasik ML"}</p>
                <p>Regresyon iterasyonu: {prediction.modelInfo?.regressionMaxIter ?? 350}</p>
                <p>Sınıflandırma iterasyonu: {prediction.modelInfo?.classificationMaxIter ?? 300}</p>
                <p>
                  Metrikler: GES MAE {formatNumber(metrics?.solarNextHour?.mae ?? 0, 2)}, fiyat MAE{" "}
                  {formatNumber(metrics?.priceNextHour?.mae ?? 0, 2)}, batarya F1 %
                  {percent(metrics?.batteryAction?.macroF1)}
                </p>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </section>
  );
}

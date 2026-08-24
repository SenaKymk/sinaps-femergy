import { Loader2, Zap } from "lucide-react";
import { RecommendationCard } from "@/components/RecommendationCard";
import { XaiCard } from "@/components/XaiCard";
import type {
  ModelPrediction,
  Plant,
  PlantWeather,
  RecommendationOutput,
  RecommendationSource,
  SimulationResult,
  XaiOutput,
} from "@/lib/types";

interface AiRecommendationsScreenProps {
  selectedPlant: Plant;
  recommendation: RecommendationOutput;
  recommendationLoading: boolean;
  recommendationSource: RecommendationSource;
  result: SimulationResult;
  xai: XaiOutput;
  weather: PlantWeather | null;
  modelPrediction: ModelPrediction | null;
  onGenerateRecommendation: () => void;
}

export function AiRecommendationsScreen({
  selectedPlant,
  recommendation,
  recommendationLoading,
  recommendationSource,
  result,
  xai,
  weather,
  modelPrediction,
  onGenerateRecommendation,
}: AiRecommendationsScreenProps) {
  const hasModelPrediction = Boolean(modelPrediction?.available);

  return (
    <div className="space-y-6">
      <section className="panel rounded-lg p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs uppercase text-femergy-teal">Seçili varlık</p>
            <h2 className="mt-2 text-xl font-semibold text-white">{selectedPlant.name}</h2>
            <p className="mt-2 text-sm text-slate-300">
              {hasModelPrediction
                ? "Öneri, eğitilmiş Bandırma modeli ve canlı hava girdileriyle güncellenir."
                : weather
                  ? "Öneri, seçili santralin canlı hava tahmini ve senaryo sonuçlarıyla oluşturulur."
                  : "Öneri, hava verisi beklenirken senaryo sonuçlarıyla oluşturulur."}
            </p>
          </div>
          <button
            type="button"
            onClick={onGenerateRecommendation}
            disabled={recommendationLoading}
            className="inline-flex items-center justify-center gap-2 rounded-md bg-femergy-green px-5 py-3 font-semibold text-[#06110f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {recommendationLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
            AI Önerisi Üret
          </button>
        </div>
      </section>
      <RecommendationCard recommendation={recommendation} result={result} source={recommendationSource} />
      <XaiCard xai={xai} />
    </div>
  );
}

import { AlertTriangle, Bot, CheckCircle2, Target } from "lucide-react";
import type { RecommendationOutput, RecommendationSource, SimulationResult } from "@/lib/types";
import { formatNumber } from "@/lib/scoring";

interface RecommendationCardProps {
  recommendation: RecommendationOutput;
  result: SimulationResult;
  source?: RecommendationSource;
}

export function RecommendationCard({ recommendation, result, source = "mock" }: RecommendationCardProps) {
  return (
    <section className="panel rounded-lg p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
        <div>
          <p className="text-xs uppercase text-femergy-teal">AI öneri kartı</p>
          <h2 className="mt-2 text-2xl font-semibold text-white">Operasyon stratejisi</h2>
        </div>
        <span className="inline-flex items-center gap-2 rounded-md border border-femergy-green/25 bg-femergy-green/10 px-3 py-2 text-sm text-femergy-green">
          <Bot className="h-4 w-4" />
          {source === "openai" ? "OpenAI yanıtı" : "Sistem önerisi"}
        </span>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <div className="rounded-md border border-white/10 bg-white/5 p-4">
          <p className="text-xs uppercase text-slate-400">Model çıktı oranı</p>
          <p className="mt-2 text-2xl font-semibold text-femergy-teal">{recommendation.modelOutputRate}</p>
        </div>
        <div className="rounded-md border border-white/10 bg-white/5 p-4">
          <p className="text-xs uppercase text-slate-400">Femergy Score</p>
          <p className="mt-2 text-2xl font-semibold text-femergy-green">{formatNumber(result.femergyScore, 0)}</p>
        </div>
        <div className="rounded-md border border-white/10 bg-white/5 p-4">
          <p className="text-xs uppercase text-slate-400">En iyi senaryo</p>
          <p className="mt-2 text-lg font-semibold text-white">{recommendation.bestScenario}</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1fr_1fr]">
        <div className="rounded-md border border-femergy-green/20 bg-femergy-green/10 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-femergy-green">
            <Target className="h-4 w-4" />
            Önerilen aksiyonlar
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-6 text-slate-200">
            {recommendation.actions.map((action) => (
              <li key={action} className="flex gap-2">
                <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-femergy-green" />
                <span>{action}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-4">
          <div className="rounded-md border border-white/10 bg-white/5 p-4">
            <p className="text-xs uppercase text-slate-400">Gerekçe</p>
            <p className="mt-2 text-sm leading-6 text-slate-200">{recommendation.rationale}</p>
          </div>
          <div className="rounded-md border border-femergy-yellow/25 bg-femergy-yellow/10 p-4">
            <div className="flex items-center gap-2 text-xs uppercase text-femergy-yellow">
              <AlertTriangle className="h-4 w-4" />
              Risk notu
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-100">{recommendation.riskNote}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

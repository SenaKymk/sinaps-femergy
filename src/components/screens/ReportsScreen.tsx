import { FileText } from "lucide-react";
import { formatCurrency, formatNumber } from "@/lib/scoring";
import type { FinancialSummary, Plant, RecommendationOutput, ScenarioRow, SimulationResult } from "@/lib/types";

interface ReportsScreenProps {
  financial: FinancialSummary;
  recommendation: RecommendationOutput;
  result: SimulationResult;
  scenarioRows: ScenarioRow[];
  selectedPlant: Plant;
}

export function ReportsScreen({ financial, recommendation, result, scenarioRows, selectedPlant }: ReportsScreenProps) {
  const bestScenario = scenarioRows.reduce((top, row) => (row.femergyScore > top.femergyScore ? row : top), scenarioRows[0]);

  return (
    <div className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
      <section className="panel rounded-lg p-5">
        <p className="text-xs uppercase text-femergy-teal">Kısa rapor</p>
        <h2 className="mt-2 text-2xl font-semibold text-white">{selectedPlant.name}</h2>
        <div className="mt-5 space-y-4 text-sm leading-6 text-slate-300">
          <p>
            En iyi senaryo: <strong className="text-white">{bestScenario.name}</strong>
          </p>
          <p>
            Femergy Score: <strong className="text-femergy-green">{formatNumber(result.femergyScore, 0)}</strong>
          </p>
          <p>
            Beklenen gelir etkisi: <strong className="text-white">{formatCurrency(financial.annualRevenueUsd)} yıllık gelir potansiyeli</strong>
          </p>
          <p>Riskler: fiyat tahmini sapması, rüzgar tahmin sapması ve şebeke limiti kısıtı.</p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="mt-5 inline-flex items-center gap-2 rounded-md bg-femergy-green px-4 py-3 font-semibold text-[#06110f]"
        >
          <FileText className="h-4 w-4" />
          PDF indir
        </button>
      </section>

      <section className="panel rounded-lg p-5">
        <p className="text-xs uppercase text-femergy-teal">Önerilen 3 aksiyon</p>
        <div className="mt-4 space-y-3">
          {recommendation.actions.slice(0, 3).map((action, index) => (
            <div key={action} className="rounded-md border border-white/10 bg-white/5 p-4">
              <p className="text-xs text-femergy-teal">Aksiyon {index + 1}</p>
              <p className="mt-2 text-sm text-slate-200">{action}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

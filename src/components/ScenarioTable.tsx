import { Award } from "lucide-react";
import type { ScenarioRow } from "@/lib/types";
import { formatCurrency, formatNumber, formatOperationalPercent, formatScore } from "@/lib/scoring";

interface ScenarioTableProps {
  rows: ScenarioRow[];
}

export function ScenarioTable({ rows }: ScenarioTableProps) {
  const rankedRows = [...rows].sort((a, b) => b.netBenefitScore - a.netBenefitScore);
  const rankById = new Map(rankedRows.map((row, index) => [row.id, index + 1]));
  const best = rankedRows[0];

  return (
    <section className="panel overflow-hidden rounded-lg">
      <div className="flex flex-col gap-2 border-b border-white/10 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs uppercase text-femergy-teal">Senaryo karşılaştırması</p>
          <h2 className="mt-2 text-xl font-semibold text-white">En uygun senaryo otomatik seçilir</h2>
        </div>
        <span className="inline-flex items-center gap-2 rounded-md border border-femergy-yellow/25 bg-femergy-yellow/10 px-3 py-2 text-sm text-femergy-yellow">
          <Award className="h-4 w-4" />
          En uygun: {best.name}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1040px] border-collapse text-left text-sm">
          <thead className="bg-white/5 text-xs uppercase text-slate-400">
            <tr>
              <th className="px-5 py-3">Senaryo adı</th>
              <th className="px-5 py-3">Toplam üretim</th>
              <th className="px-5 py-3">Enerji kaybı</th>
              <th className="px-5 py-3">Tahmini gelir</th>
              <th className="px-5 py-3">Depolama verimi</th>
              <th className="px-5 py-3">Şebeke uyumu</th>
              <th className="px-5 py-3">Femergy Score</th>
              <th className="px-5 py-3">Tahmini yatırım maliyeti</th>
              <th className="px-5 py-3">Yıllık gelir potansiyeli</th>
              <th className="px-5 py-3">Geri dönüş süresi</th>
              <th className="px-5 py-3">Öncelik</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isBest = row.id === best.id;

              return (
                <tr
                  key={row.id}
                  className={`border-t border-white/10 ${
                    isBest ? "bg-femergy-green/10 text-white" : "text-slate-300 hover:bg-white/5"
                  }`}
                >
                  <td className="px-5 py-4 font-semibold">
                    <div className="flex items-center gap-2">
                      {row.name}
                      {isBest ? (
                        <span className="rounded-md bg-femergy-green/20 px-2 py-1 text-xs text-femergy-green">En uygun senaryo</span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-5 py-4">{formatNumber(row.totalProductionMWh, 1)} MWh</td>
                  <td className="px-5 py-4">{formatNumber(row.lostEnergyMWh, 1)} MWh</td>
                  <td className="px-5 py-4">{formatCurrency(row.revenueUsd, false)}</td>
                  <td className="px-5 py-4">%{formatOperationalPercent(row.batteryUtilization)}</td>
                  <td className="px-5 py-4">%{formatOperationalPercent(row.gridCompliance)}</td>
                  <td className="px-5 py-4 font-bold text-femergy-green">{formatScore(row.femergyScore)}</td>
                  <td className="px-5 py-4">{formatCurrency(row.investmentCostUsd)}</td>
                  <td className="px-5 py-4">{formatCurrency(row.annualRevenuePotentialUsd)}</td>
                  <td className="px-5 py-4">{row.paybackYears === 0 ? "-" : `${row.paybackYears} yıl`}</td>
                  <td className="px-5 py-4 font-semibold text-femergy-teal">{rankById.get(row.id)}. sıra</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

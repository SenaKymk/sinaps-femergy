import { BatteryCharging, CircleDollarSign, Download, Landmark, LineChart, PiggyBank, TrendingUp, Wind } from "lucide-react";
import { MetricCard } from "@/components/MetricCard";
import { ScenarioTable } from "@/components/ScenarioTable";
import { formatCurrency, formatNumber } from "@/lib/scoring";
import type { FinancialSummary, ScenarioControls, ScenarioRow, SimulationResult } from "@/lib/types";

interface ProfitScreenProps {
  controls: ScenarioControls;
  financial: FinancialSummary;
  result: SimulationResult;
  scenarioRows: ScenarioRow[];
  windTotal: number;
}

export function ProfitScreen({ controls, financial, result, scenarioRows, windTotal }: ProfitScreenProps) {
  return (
    <div className="space-y-6">
      <section className="panel rounded-lg p-5">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs uppercase text-femergy-teal">Tahmini Maliyet ve Geri Dönüş</p>
            <h2 className="mt-2 text-2xl font-semibold text-white">Finansal analiz</h2>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 rounded-md border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-white"
          >
            <Download className="h-4 w-4" />
            PDF hazırla
          </button>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Tahmini yatırım maliyeti"
            value={formatCurrency(financial.investmentCostUsd)}
            detail="Yatırım bütçesi."
            icon={Landmark}
            tone="teal"
          />
          <MetricCard
            title="Depolama maliyeti"
            value={formatCurrency(financial.batteryCostUsd)}
            detail={`${controls.batteryCapacityMWh} MWh kapasite varsayımı.`}
            icon={BatteryCharging}
            tone="pink"
          />
          <MetricCard
            title="GES/RES/HES kapasite artış maliyeti"
            value={formatCurrency(financial.capacityExpansionCostUsd)}
            detail={`GES artışı: %${controls.solarBoostPercent}`}
            icon={TrendingUp}
            tone="green"
          />
          <MetricCard
            title="Beklenen günlük gelir"
            value={formatCurrency(financial.dailyRevenueUsd, false)}
            detail={`Aylık: ${formatCurrency(financial.monthlyRevenueUsd)} | Yıllık: ${formatCurrency(financial.annualRevenueUsd)}`}
            icon={CircleDollarSign}
            tone="yellow"
          />
          <MetricCard
            title="Tahmini tasarruf"
            value={formatCurrency(financial.savingsUsd)}
            detail={`Enerji kaybı azalımı: %${formatNumber(result.energyLossReduction, 0)}`}
            icon={PiggyBank}
            tone="green"
          />
          <MetricCard
            title="Geri dönüş süresi"
            value={`${financial.paybackYears} yıl`}
            detail="Yatırım / yıllık gelir + tasarruf."
            icon={LineChart}
            tone="blue"
          />
          <MetricCard
            title="Net kazanç potansiyeli"
            value={formatCurrency(financial.netGainPotentialUsd)}
            detail="Yıllık gelir ve tasarruf etkisi."
            icon={CircleDollarSign}
            tone="teal"
          />
          <MetricCard
            title="Rüzgar gelir katkısı"
            value={`%${formatNumber((windTotal / Math.max(1, result.totalProductionMWh)) * 100, 0)}`}
            detail="Üretim karmasındaki RES payı."
            icon={Wind}
            tone="green"
          />
        </div>
      </section>
      <ScenarioTable rows={scenarioRows} />
    </div>
  );
}

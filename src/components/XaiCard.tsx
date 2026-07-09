import { AlertTriangle, BrainCircuit, CheckCircle2 } from "lucide-react";
import type { XaiOutput } from "@/lib/types";

interface XaiCardProps {
  xai: XaiOutput;
}

export function XaiCard({ xai }: XaiCardProps) {
  return (
    <section className="panel rounded-lg p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs uppercase text-femergy-teal">XAI Çıktısı</p>
          <h2 className="mt-2 text-xl font-semibold text-white">Bu karar neden önerildi?</h2>
        </div>
        <div className="grid h-11 w-11 place-items-center rounded-md border border-femergy-teal/25 bg-femergy-teal/10 text-femergy-teal">
          <BrainCircuit className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-5 rounded-md border border-femergy-green/20 bg-femergy-green/10 p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-femergy-green">
          <CheckCircle2 className="h-4 w-4" />
          Önerilen karar
        </div>
        <p className="mt-2 text-lg font-semibold text-white">{xai.decision}</p>
      </div>

      <div className="mt-5 space-y-4">
        <p className="text-sm font-medium text-slate-200">Kararı etkileyen en önemli faktörler ve ağırlıkları</p>
        {xai.factors.map((factor) => (
          <div key={factor.label}>
            <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
              <span className="text-slate-300">{factor.label}</span>
              <span className="font-semibold text-white">%{factor.weight} etki</span>
            </div>
            <div className="h-2.5 overflow-hidden rounded-full bg-white/10">
              <div
                className="h-full rounded-full bg-gradient-to-r from-femergy-green via-femergy-teal to-femergy-blue"
                style={{ width: `${factor.weight}%` }}
              />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <div className="rounded-md border border-white/10 bg-white/5 p-4">
          <p className="text-xs uppercase text-slate-400">Kısa açıklama</p>
          <p className="mt-2 text-sm leading-6 text-slate-200">{xai.explanation}</p>
        </div>
        <div className="rounded-md border border-femergy-yellow/25 bg-femergy-yellow/10 p-4">
          <div className="flex items-center gap-2 text-xs uppercase text-femergy-yellow">
            <AlertTriangle className="h-4 w-4" />
            Risk notu
          </div>
          <p className="mt-2 text-sm leading-6 text-slate-100">{xai.riskNote}</p>
        </div>
      </div>
    </section>
  );
}

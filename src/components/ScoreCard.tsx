"use client";

import { Info, X } from "lucide-react";
import { useState } from "react";
import { formatScore, scoreTone } from "@/lib/scoring";

interface ScoreCardProps {
  score: number;
  subtitle?: string;
}

export function ScoreCard({ score, subtitle }: ScoreCardProps) {
  const [open, setOpen] = useState(false);
  const circumference = 2 * Math.PI * 46;
  const strokeDashoffset = circumference - (score / 100) * circumference;

  return (
    <section className="panel rounded-lg p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase text-femergy-teal">Femergy Score</p>
          <h2 className="mt-2 text-xl font-semibold text-white">AI destekli işletme skoru</h2>
          {subtitle ? <p className="mt-2 text-sm leading-5 text-slate-300">{subtitle}</p> : null}
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="grid h-9 w-9 place-items-center rounded-md border border-white/10 bg-white/5 text-slate-200 hover:text-white"
          aria-label="Femergy Score hesaplama bilgisi"
          title="Femergy Score nasıl hesaplanıyor?"
        >
          <Info className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-6 flex items-center gap-5">
        <div className="relative h-32 w-32">
          <svg className="h-full w-full -rotate-90" viewBox="0 0 112 112">
            <circle cx="56" cy="56" r="46" fill="none" stroke="rgba(148,163,184,0.18)" strokeWidth="12" />
            <circle
              cx="56"
              cy="56"
              r="46"
              fill="none"
              stroke="url(#scoreGradient)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
            <defs>
              <linearGradient id="scoreGradient" x1="0" x2="1">
                <stop offset="0%" stopColor="#dc2626" />
                <stop offset="54%" stopColor="#d97706" />
                <stop offset="100%" stopColor="#148c5c" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 grid place-items-center">
            <span className={`text-3xl font-bold ${scoreTone(score)}`}>{formatScore(score)}</span>
          </div>
        </div>
        <div className="space-y-3 text-sm text-slate-300">
          <p>
            <span className="text-femergy-danger">0-50</span> kritik,{" "}
            <span className="text-femergy-yellow">50-75</span> izleme,{" "}
            <span className="text-femergy-green">75-100</span> güçlü işletme alanı.
          </p>
          <p>Skor gelir, enerji kaybı, rüzgar katkısı, şebeke uyumu ve yenilenebilir kullanım ile hesaplanır.</p>
        </div>
      </div>

      {open ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/65 p-4">
          <div className="w-full max-w-lg rounded-lg border border-femergy-teal/25 bg-white p-5 shadow-teal">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-lg font-semibold text-white">Femergy Score nasıl hesaplanıyor?</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-md border border-white/10 bg-white/5"
                aria-label="Kapat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-4 text-sm leading-6 text-slate-300">
              Skor formülü: 0.30 gelir skoru + 0.25 enerji kaybı azaltma skoru + 0.20 rüzgar katkısı + 0.15
              şebeke uyum skoru + 0.10 yenilenebilir kullanım skoru.
            </p>
          </div>
        </div>
      ) : null}
    </section>
  );
}

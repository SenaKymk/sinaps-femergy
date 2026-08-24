"use client";

import type { ForecastPoint } from "@/lib/types";

interface ForecastChartProps {
  data: ForecastPoint[];
  source?: "weather" | "demo";
}

export function ForecastChart({ data, source = "demo" }: ForecastChartProps) {
  const maxEnergy = Math.max(...data.map((point) => point.solar + point.wind + point.hydro), 1);
  const minPrice = Math.min(...data.map((point) => point.price));
  const maxPrice = Math.max(...data.map((point) => point.price));
  const points = data
    .map((point, index) => {
      const x = 36 + (index / Math.max(1, data.length - 1)) * 648;
      const priceRatio = (point.price - minPrice) / Math.max(1, maxPrice - minPrice);
      const y = 250 - priceRatio * 190;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <section className="panel rounded-lg p-5">
      <p className="text-xs uppercase text-femergy-teal">24 saatlik tahmin</p>
      <h2 className="mt-2 text-xl font-semibold text-white">Üretim ve fiyat görünümü</h2>
      <p className="mt-1 text-sm text-slate-300">
        {source === "weather"
          ? "Üretim barları canlı hava tahmininden hesaplanır; fiyat çizgisi demo fiyat senaryosudur."
          : "Bu görünüm demo üretim ve fiyat senaryosudur."}
      </p>

      <div className="mt-5 h-80 overflow-hidden rounded-lg border border-slate-200 bg-white p-3">
        <svg viewBox="0 0 720 280" className="h-full w-full">
          {[60, 110, 160, 210, 260].map((y) => (
            <line key={y} x1="32" x2="700" y1={y} y2={y} stroke="#e2e8f0" />
          ))}
          {data.map((point, index) => {
            const x = 36 + (index / Math.max(1, data.length - 1)) * 648;
            const barHeight = ((point.solar + point.wind + point.hydro) / maxEnergy) * 190;
            return (
              <g key={point.hour}>
                <rect x={x - 5} y={250 - barHeight} width="10" height={barHeight} rx="3" fill="#0f9488" opacity="0.75" />
                {index % 3 === 0 ? (
                  <text x={x} y="270" textAnchor="middle" fontSize="10" fill="#64748b">
                    {point.hour}
                  </text>
                ) : null}
              </g>
            );
          })}
          <polyline points={points} fill="none" stroke="#d97706" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-500">
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-femergy-teal" />Üretim</span>
        <span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-femergy-yellow" />Fiyat</span>
      </div>
    </section>
  );
}

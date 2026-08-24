import { NextResponse } from "next/server";
import { buildMockRecommendation } from "@/lib/mockEngine";
import type { RecommendationOutput, SimulationResult } from "@/lib/types";

function readResponseText(payload: unknown) {
  const data = payload as {
    output_text?: unknown;
    output?: Array<{ content?: Array<{ text?: unknown }> }>;
  };

  if (typeof data.output_text === "string") return data.output_text;
  const chunks = data.output
    ?.flatMap((item) => item.content ?? [])
    ?.map((content) => content.text)
    ?.filter((text): text is string => typeof text === "string");

  return Array.isArray(chunks) ? chunks.join("\n") : "";
}

function fallbackResult(): SimulationResult {
  return {
    totalProductionMWh: 1200,
    gridExportMWh: 1040,
    lostEnergyMWh: 36,
    revenueUsd: 76000,
    batteryUtilization: 78,
    gridCompliance: 88,
    renewableUse: 86,
    femergyScore: 82,
    energyLossReduction: 79
  };
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  const context = body.context ?? {};
  const result = (context.result ?? fallbackResult()) as SimulationResult;
  const contextualRecommendation = (context.contextualRecommendation ?? buildMockRecommendation(result)) as RecommendationOutput;

  if (!apiKey) {
    return NextResponse.json({
      source: "mock",
      recommendation: contextualRecommendation
    });
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? "gpt-5.5",
        input: [
          {
            role: "system",
            content:
              "Sen Femergy adlı hibrit yenilenebilir enerji karar destek prototipi için kısa, Türkçe operasyon önerisi üreten bir enerji analistisin. Verilen contextualRecommendation alanını temel al; sayısal sonucu, saat penceresini ve santral tipini değiştirme. Seçili santralde olmayan kaynaklardan bahsetme: RES için rüzgar, GES için güneş/radyasyon, HES için yağış/debi, hibrit BESS için batarya şarj-deşarj. Femergy Score, model güveni veya net fayda skoru uydurma. Yalnızca JSON döndür."
          },
          {
            role: "user",
            content: `Aşağıdaki bağlama göre JSON üret: {"modelOutputRate":"teknik panelde","bestScenario":"...","actions":["...","...","..."],"rationale":"...","riskNote":"..."}. Aksiyonlar seçili santral tipine göre saat penceresi içersin; santralde olmayan RES/GES/HES/batarya kaynağını önermesin. Bağlam: ${JSON.stringify(
              context
            )}`
          }
        ],
        max_output_tokens: 700
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error ${response.status}`);
    }

    const payload = await response.json();
    const text = readResponseText(payload);

    try {
      const parsed = JSON.parse(text);
      return NextResponse.json({ source: "openai", recommendation: parsed });
    } catch {
      return NextResponse.json({
        source: "openai",
        recommendation: {
          ...contextualRecommendation,
          rationale: text || contextualRecommendation.rationale
        }
      });
    }
  } catch {
    return NextResponse.json({
      source: "mock",
      recommendation: contextualRecommendation,
      note: "OpenAI isteği başarısız olduğu için yerel santral bazlı öneri kullanıldı."
    });
  }
}

"use client";

import { Bot, Loader2, MessageCircle, Send, X } from "lucide-react";
import { useState } from "react";
import type { ModelPrediction, Plant, PlantWeather, SimulationResult } from "@/lib/types";
import { formatCurrency, formatScore } from "@/lib/scoring";

const apiKeyStorageKey = "femergy_session_api_key";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

interface MiniChatbotProps {
  selectedPlant: Plant;
  result: SimulationResult;
  weather?: PlantWeather | null;
  modelPrediction?: ModelPrediction | null;
}

export function MiniChatbot({ selectedPlant, result, weather, modelPrediction }: MiniChatbotProps) {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content: "Merhaba, rüzgar üretimi, şebeke limiti veya gelir etkisi hakkında soru sorabilirsin."
    }
  ]);

  const sendMessage = async () => {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apiKey: sessionStorage.getItem(apiKeyStorageKey) ?? "",
          messages: nextMessages,
          context: {
            selectedPlant,
            femergyScore: result.femergyScore,
            revenue: result.revenueUsd,
            gridCompliance: result.gridCompliance,
            lostEnergy: result.lostEnergyMWh,
            liveWeather: weather,
            modelPrediction
          }
        })
      });
      const data = await response.json();
      setMessages([...nextMessages, { role: "assistant", content: data.answer ?? "Kısa bir yanıt üretilemedi." }]);
    } catch {
      setMessages([
        ...nextMessages,
        {
          role: "assistant",
          content: "Şu an bağlantı kurulamadı. Rüzgar tahmini ve şebeke limitini birlikte izleyerek karar alabilirsin."
        }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-40">
      {open ? (
        <section className="w-[min(380px,calc(100vw-2rem))] overflow-hidden rounded-lg border border-slate-200 bg-white/95 shadow-teal backdrop-blur-xl">
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="grid h-9 w-9 place-items-center rounded-md bg-femergy-green/15 text-femergy-green">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-white">Femergy Asistan</p>
                <p className="text-xs text-slate-300">
                  {selectedPlant.name} · Skor {formatScore(result.femergyScore)} · {formatCurrency(result.revenueUsd, false)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="grid h-8 w-8 place-items-center rounded-md border border-white/10 bg-white/5 text-slate-200"
              aria-label="Chatbot kapat"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="max-h-80 space-y-3 overflow-y-auto px-4 py-4">
            {messages.map((message, index) => (
              <div
                key={`${message.role}-${index}`}
                className={`rounded-lg px-3 py-2 text-sm leading-5 ${
                  message.role === "user"
                    ? "ml-8 bg-femergy-green text-[#102923]"
                    : "mr-8 border border-white/10 bg-white/10 text-slate-100"
                }`}
              >
                {message.content}
              </div>
            ))}
            {loading ? (
              <div className="mr-8 flex items-center gap-2 rounded-lg border border-white/10 bg-white/10 px-3 py-2 text-sm text-slate-200">
                <Loader2 className="h-4 w-4 animate-spin" />
                Yanıt hazırlanıyor
              </div>
            ) : null}
          </div>

          <div className="flex gap-2 border-t border-white/10 p-3">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void sendMessage();
                }
              }}
              placeholder="Örn. Rüzgar üretimi ne zaman daha değerli?"
              className="min-w-0 flex-1 rounded-md border border-white/10 bg-white/10 px-3 py-2 text-sm text-white outline-none placeholder:text-slate-400"
            />
            <button
              type="button"
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              className="grid h-10 w-10 place-items-center rounded-md bg-femergy-green text-[#102923] disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Mesaj gönder"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </section>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-12 items-center gap-2 rounded-lg border border-femergy-green/30 bg-femergy-green px-4 py-3 font-semibold text-[#102923] shadow-neon"
        >
          <MessageCircle className="h-5 w-5" />
          Asistan
        </button>
      )}
    </div>
  );
}

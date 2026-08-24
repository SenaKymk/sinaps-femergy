import { NextResponse } from "next/server";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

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

function fallbackAnswer(message: string) {
  const lower = message.toLocaleLowerCase("tr-TR");
  if (lower.includes("batarya") || lower.includes("bess") || lower.includes("depolama")) {
    return "Bandırma BESS senaryosunda gün ortası yüksek GES üretimi bataryada tutulup, akşam fiyat piki ve şebeke ihtiyacı oluştuğunda kontrollü deşarj önerilir.";
  }
  if (lower.includes("rüzgar") || lower.includes("res")) {
    return "Rüzgar tahmini güçlü ise batarya doluluk oranı ve şebeke limitiyle birlikte değerlendirilir; doğrudan satış veya depolama kararı fiyat penceresine göre verilir.";
  }
  if (lower.includes("gelir") || lower.includes("kazanç")) {
    return "Gelir etkisi için düşük fiyatlı saatlerde bataryayı doldurup, fiyatın yükseldiği saatlerde şebekeye kontrollü deşarj daha verimli olur.";
  }
  return "Bu ekranda Bandırma hibrit tesis, batarya şarj-deşarj, canlı hava, şebeke limiti ve fiyat etkisi hakkında kısa karar destek soruları sorabilirsin.";
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  const messages = Array.isArray(body.messages) ? (body.messages as ChatMessage[]) : [];
  const context = body.context ?? {};
  const lastUserMessage = [...messages].reverse().find((message) => message.role === "user")?.content ?? "";

  if (!apiKey) {
    return NextResponse.json({ source: "mock", answer: fallbackAnswer(lastUserMessage) });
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
              "Sen Femergy içinde çalışan kısa cevap veren bir enerji asistanısın. Türkçe konuş. Bataryalı hibrit santral, BESS şarj-deşarj, canlı hava koşulları, şebeke limiti, gelir etkisi ve seçili santral bağlamına göre pratik cevap ver. Gereksiz uzun açıklama yapma."
          },
          {
            role: "user",
            content: `Bağlam: ${JSON.stringify(context)}\nKonuşma: ${JSON.stringify(messages)}`
          }
        ],
        max_output_tokens: 500
      })
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error ${response.status}`);
    }

    const payload = await response.json();
    const answer = readResponseText(payload) || fallbackAnswer(lastUserMessage);
    return NextResponse.json({ source: "openai", answer });
  } catch {
    return NextResponse.json({ source: "mock", answer: fallbackAnswer(lastUserMessage) });
  }
}

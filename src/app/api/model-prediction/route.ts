import { spawn } from "node:child_process";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

type ModelPredictionResponse = {
  available: boolean;
  error?: string;
  [key: string]: unknown;
};

function runPrediction(payload: unknown): Promise<ModelPredictionResponse> {
  return new Promise((resolve) => {
    const pythonCommand = process.env.FEMERGY_PYTHON ?? (process.platform === "win32" ? "python" : "python3");
    const predictionScript = path.join(/*turbopackIgnore: true*/ process.cwd(), "scripts", "predict_bandirma_models.py");
    const child = spawn(pythonCommand, [predictionScript], {
      env: {
        ...process.env,
        PYTHONIOENCODING: "utf-8",
      },
      stdio: ["pipe", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let settled = false;

    const finish = (prediction: ModelPredictionResponse) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve(prediction);
    };

    const timer = setTimeout(() => {
      child.kill();
      finish({
        available: false,
        error: "Model tahmini zaman aşımına uğradı.",
      });
    }, 30_000);

    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString("utf8");
    });

    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString("utf8");
    });

    child.on("error", (error) => {
      finish({
        available: false,
        error: `Python çalıştırılamadı: ${error.message}`,
      });
    });

    child.on("close", (code) => {
      if (settled) return;
      if (code !== 0) {
        finish({
          available: false,
          error: stderr.trim() || `Model scripti ${code} koduyla kapandı.`,
        });
        return;
      }

      const outputLines = stdout.trim().split(/\r?\n/).filter(Boolean);
      const lastLine = outputLines[outputLines.length - 1];
      if (!lastLine) {
        finish({
          available: false,
          error: "Model scripti boş çıktı döndürdü.",
        });
        return;
      }

      try {
        finish(JSON.parse(lastLine) as ModelPredictionResponse);
      } catch {
        finish({
          available: false,
          error: "Model çıktısı JSON olarak okunamadı.",
        });
      }
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const prediction = await runPrediction(body);
  return NextResponse.json({ prediction });
}

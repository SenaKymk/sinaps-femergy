export const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

export function calculateFemergyScore(
  revenueScore: number,
  lossReductionScore: number,
  batteryEfficiencyScore: number,
  gridComplianceScore: number,
  renewableUseScore: number
) {
  return clamp(
    0.3 * revenueScore +
      0.25 * lossReductionScore +
      0.2 * batteryEfficiencyScore +
      0.15 * gridComplianceScore +
      0.1 * renewableUseScore
  );
}

export function formatCurrency(value: number, compact = true) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: compact ? "compact" : "standard",
    maximumFractionDigits: compact ? 1 : 0
  }).format(value);
}

export function formatNumber(value: number, fractionDigits = 0) {
  return new Intl.NumberFormat("tr-TR", {
    maximumFractionDigits: fractionDigits,
    minimumFractionDigits: fractionDigits
  }).format(value);
}

export function scoreTone(score: number) {
  if (score < 50) return "text-femergy-danger";
  if (score < 75) return "text-femergy-yellow";
  return "text-femergy-green";
}

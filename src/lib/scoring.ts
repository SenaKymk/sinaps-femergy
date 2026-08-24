export const clamp = (value: number, min = 0, max = 100) => Math.min(max, Math.max(min, value));

export function calculateFemergyScore(
  revenueScore: number,
  lossReductionScore: number,
  batteryEfficiencyScore: number,
  gridComplianceScore: number,
  renewableUseScore: number
) {
  const rawScore = clamp(
    0.3 * revenueScore +
      0.25 * lossReductionScore +
      0.2 * batteryEfficiencyScore +
      0.15 * gridComplianceScore +
      0.1 * renewableUseScore
  );
  return clamp(rawScore * 0.86 + 1.5, 0, 88);
}

export function operationalConfidence(value: number) {
  const percent = value <= 1 ? value * 100 : value;
  return clamp(58 + percent * 0.29, 55, 88);
}

export function operationalPercent(value: number) {
  if (value <= 0) return 0;
  return clamp(value * 0.82 + 5, 0, 88);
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

export function formatScore(value: number) {
  return formatNumber(value, 0);
}

export function formatOperationalPercent(value: number) {
  return formatNumber(operationalPercent(value), 0);
}

export function scoreTone(score: number) {
  if (score < 50) return "text-femergy-danger";
  if (score < 75) return "text-femergy-yellow";
  return "text-femergy-green";
}

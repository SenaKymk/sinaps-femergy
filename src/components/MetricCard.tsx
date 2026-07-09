import type { LucideIcon } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string;
  detail?: string;
  icon: LucideIcon;
  tone?: "green" | "teal" | "blue" | "yellow" | "pink";
}

const toneClasses = {
  green: "text-femergy-green bg-femergy-green/10 border-femergy-green/20",
  teal: "text-femergy-teal bg-femergy-teal/10 border-femergy-teal/20",
  blue: "text-femergy-blue bg-femergy-blue/10 border-femergy-blue/20",
  yellow: "text-femergy-yellow bg-femergy-yellow/10 border-femergy-yellow/20",
  pink: "text-femergy-pink bg-femergy-pink/10 border-femergy-pink/20"
};

export function MetricCard({ title, value, detail, icon: Icon, tone = "green" }: MetricCardProps) {
  return (
    <article className="metric-card rounded-lg p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase text-slate-400">{title}</p>
          <p className="mt-2 text-2xl font-semibold tracking-normal text-white">{value}</p>
        </div>
        <div className={`grid h-10 w-10 place-items-center rounded-md border ${toneClasses[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {detail ? <p className="mt-3 text-sm leading-5 text-slate-300">{detail}</p> : null}
    </article>
  );
}

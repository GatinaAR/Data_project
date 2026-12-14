import { ArrowDownRight, ArrowUpRight, LucideIcon } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string;
  delta: string;
  detail: string;
  icon: LucideIcon;
  tone?: "blue" | "green" | "violet" | "rose";
}

const tones = {
  blue: "text-pulse-primary bg-blue-50",
  green: "text-pulse-emerald bg-emerald-50",
  violet: "text-pulse-violet bg-violet-50",
  rose: "text-pulse-rose bg-rose-50",
} as const;

export function KpiCard({ label, value, delta, detail, icon: Icon, tone = "blue" }: KpiCardProps) {
  const isNegative = delta.startsWith("-");
  return (
    <article className="min-w-[178px] flex-1 rounded border border-pulse-outline bg-white p-3 shadow-surgical">
      <div className="flex items-start justify-between gap-2"><p className="font-mono text-[10px] font-semibold uppercase tracking-wide text-pulse-muted">{label}</p><span className={`rounded p-1 ${tones[tone]}`}><Icon aria-hidden="true" className="size-3.5" /></span></div>
      <p className="mt-2 font-sans text-2xl font-bold tabular-nums tracking-tight text-pulse-ink">{value}</p>
      <div className="mt-2 flex items-center justify-between gap-1"><span className={`inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold ${isNegative ? "text-pulse-rose" : "text-pulse-emerald"}`}>{isNegative ? <ArrowDownRight className="size-3" /> : <ArrowUpRight className="size-3" />}{delta}</span><span className="text-right font-mono text-[9px] text-pulse-muted">{detail}</span></div>
    </article>
  );
}

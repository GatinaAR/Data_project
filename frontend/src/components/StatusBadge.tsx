import type { NewsCategory } from "@/types/news";

interface StatusBadgeProps {
  children: React.ReactNode;
  tone?: "blue" | "green" | "amber" | "rose" | "violet" | "slate";
  className?: string;
}

const TONE_CLASSES = {
  blue: "border-blue-200 bg-blue-50 text-blue-700",
  green: "border-emerald-200 bg-emerald-50 text-emerald-700",
  amber: "border-amber-200 bg-amber-50 text-amber-700",
  rose: "border-rose-200 bg-rose-50 text-rose-700",
  violet: "border-violet-200 bg-violet-50 text-violet-700",
  slate: "border-slate-200 bg-slate-50 text-slate-600",
} as const;

export function categoryTone(category: NewsCategory): StatusBadgeProps["tone"] {
  if (["Экономика", "Политика"].includes(category)) return "blue";
  if (["Общество", "Здоровье"].includes(category)) return "green";
  if (["Спорт", "Происшествия"].includes(category)) return "amber";
  if (["Технологии", "Наука"].includes(category)) return "violet";
  if (category === "Культура") return "rose";
  return "slate";
}

export function StatusBadge({ children, tone = "slate", className = "" }: StatusBadgeProps) {
  return (
    <span className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide ${TONE_CLASSES[tone]} ${className}`}>
      {children}
    </span>
  );
}

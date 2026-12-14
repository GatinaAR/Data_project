import { StatusBadge } from "@/components/StatusBadge";
import type { NewsArticle } from "@/types/news";

interface LiveCategoryChartProps {
  counts: Partial<Record<NewsArticle["category"], number>>;
  total: number;
}

const colors = ["#2563eb", "#059669", "#d97706", "#0d9488", "#7c3aed", "#db2777"];

export function LiveCategoryChart({ counts, total }: LiveCategoryChartProps) {
  const categories = Object.entries(counts).filter(([, value]) => value).sort(([, left], [, right]) => (right ?? 0) - (left ?? 0)).slice(0, 6).map(([label, value], index) => ({ label, value: value ?? 0, color: colors[index] }));
  const denominator = total || 1;
  const gradient = categories.reduce<{ stops: string[]; offset: number }>((result, category) => {
    const start = (result.offset / denominator) * 100;
    const offset = result.offset + category.value;
    return { stops: [...result.stops, `${category.color} ${start}% ${(offset / denominator) * 100}%`], offset };
  }, { stops: [], offset: 0 }).stops.join(", ");

  return (
    <section className="rounded border border-pulse-outline bg-white p-4 shadow-surgical" aria-labelledby="category-heading">
      <div className="flex items-start justify-between"><div><h2 id="category-heading" className="font-display text-sm font-bold text-pulse-ink">Распределение категорий</h2><p className="mt-1 text-xs text-pulse-muted">Всего: {total.toLocaleString("ru-RU")}</p></div><StatusBadge tone="blue">{categories.length} сегментов</StatusBadge></div>
      {categories.length ? <div className="mt-4 flex items-center gap-5"><div className="size-32 shrink-0 rounded-full" style={{ background: `conic-gradient(${gradient})` }}><div className="m-3 flex size-20 items-center justify-center rounded-full bg-white text-center"><span className="font-mono text-[11px] font-semibold text-pulse-ink">{total.toLocaleString("ru-RU")}<br /><small className="font-sans font-normal text-pulse-muted">статей</small></span></div></div><div className="min-w-0 flex-1 space-y-2">{categories.map((category) => <div key={category.label} className="flex items-center justify-between gap-2 text-[10px]"><span className="flex min-w-0 items-center gap-1.5 truncate"><span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />{category.label}</span><span className="shrink-0 font-mono font-semibold text-pulse-ink">{Math.round((category.value / denominator) * 100)}%</span></div>)}</div></div> : <div className="mt-8 border border-dashed border-pulse-outline p-6 text-center text-xs text-pulse-muted">Нет данных по категориям</div>}
    </section>
  );
}

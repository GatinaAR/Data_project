import { StatusBadge } from "@/components/StatusBadge";

const categories = [
  { label: "Технологии и ИИ", value: 38, total: "47.4k", color: "#2563eb" },
  { label: "Рынки и экономика", value: 27, total: "33.7k", color: "#059669" },
  { label: "Геополитика", value: 16, total: "19.9k", color: "#d97706" },
  { label: "Энергетика и климат", value: 11, total: "13.7k", color: "#0d9488" },
  { label: "Другое", value: 8, total: "10.1k", color: "#7c3aed" },
];

export function CategoryChart() {
  const gradient = categories.reduce((value, item, index) => {
    const start = categories.slice(0, index).reduce((sum, current) => sum + current.value, 0);
    return `${value}${index ? ", " : ""}${item.color} ${start}% ${start + item.value}%`;
  }, "");
  return (
    <section className="rounded border border-pulse-outline bg-white p-4 shadow-surgical" aria-labelledby="category-heading">
      <div className="flex items-start justify-between"><div><h2 id="category-heading" className="font-display text-sm font-bold text-pulse-ink">Распределение категорий</h2><p className="mt-1 text-xs text-pulse-muted">Всего: 100%</p></div><StatusBadge tone="blue">5 сегментов</StatusBadge></div>
      <div className="mt-4 flex items-center gap-5"><div className="size-32 shrink-0 rounded-full" style={{ background: `conic-gradient(${gradient})` }}><div className="m-3 flex size-20 items-center justify-center rounded-full bg-white text-center"><span className="font-mono text-[11px] font-semibold text-pulse-ink">124.8k<br /><small className="font-sans font-normal text-pulse-muted">статей</small></span></div></div><div className="min-w-0 flex-1 space-y-2">{categories.map((category) => <div key={category.label} className="flex items-center justify-between gap-2 text-[10px]"><span className="flex min-w-0 items-center gap-1.5 truncate"><span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: category.color }} />{category.label}</span><span className="shrink-0 font-mono font-semibold text-pulse-ink">{category.value}%</span></div>)}</div></div>
    </section>
  );
}

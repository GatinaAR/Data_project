"use client";

import { useState } from "react";
import { ChevronDown, RotateCcw } from "lucide-react";
import { NEWS_CATEGORIES } from "@/types/news";
import type { PeriodKey } from "@/types/news";
import { StatusBadge, categoryTone } from "@/components/StatusBadge";

interface InteractiveFilterBarProps {
  sources: string[];
  sourceCounts: Record<string, number>;
  selectedSources: string[];
  selectedCategories: string[];
  selectedSubcategories: string[];
  subcategoriesByCategory: Record<string, string[]>;
  period: PeriodKey;
  onSourceToggle: (source: string) => void;
  onCategoryToggle: (category: string) => void;
  onSubcategoryToggle: (subcategory: string) => void;
  onPeriodChange: (period: PeriodKey) => void;
  onReset: () => void;
}

const periods: PeriodKey[] = ["1ч", "6ч", "24ч", "7д", "30д", "Все"];

export function InteractiveFilterBar({
  sources,
  sourceCounts,
  selectedSources,
  selectedCategories,
  selectedSubcategories,
  subcategoriesByCategory,
  period,
  onSourceToggle,
  onCategoryToggle,
  onSubcategoryToggle,
  onPeriodChange,
  onReset,
}: InteractiveFilterBarProps) {
  const [showMore, setShowMore] = useState(false);
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);
  const allSourcesSelected = selectedSources.length === 0;

  return (
    <aside className="hidden w-64 shrink-0 overflow-y-auto border-r border-pulse-outline bg-white xl:block">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-pulse-outline bg-white p-3">
        <div className="flex items-center gap-2"><h2 className="font-display text-[15px] font-bold text-pulse-ink">Фильтры</h2><span className="rounded bg-pulse-primary-fixed px-1.5 py-0.5 font-mono text-[9px] font-semibold text-pulse-primary">{selectedSources.length + selectedCategories.length + selectedSubcategories.length} активных</span></div>
        <button type="button" onClick={onReset} className="font-mono text-[10px] text-pulse-muted hover:text-pulse-primary">Сбросить</button>
      </div>
      <div className="space-y-5 p-3">
        <fieldset><legend className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-pulse-muted">Период</legend><div className="grid grid-cols-6 gap-1 rounded border border-pulse-outline bg-pulse-low p-1">{periods.map((item) => <button key={item} type="button" onClick={() => onPeriodChange(item)} className={`rounded py-1 font-mono text-[10px] ${period === item ? "bg-pulse-primary font-semibold text-white" : "text-pulse-muted hover:bg-white"}`}>{item}</button>)}</div></fieldset>
        <fieldset>
          <div className="mb-2 flex items-center justify-between"><legend className="font-mono text-[10px] font-bold uppercase tracking-wider text-pulse-muted">Источники</legend><button type="button" onClick={onReset} className="font-mono text-[9px] text-pulse-primary">Выбрать все</button></div>
          <div className="space-y-2">
            {(showMore ? sources : sources.slice(0, 5)).map((source) => { const checked = allSourcesSelected || selectedSources.includes(source); return <label key={source} className="flex cursor-pointer items-center justify-between text-xs text-pulse-ink"><span className="flex min-w-0 items-center gap-2"><input type="checkbox" checked={checked} onChange={() => onSourceToggle(source)} className="size-3.5 rounded border-pulse-outline text-pulse-primary focus:ring-pulse-primary" /><span className="truncate">{source}</span></span><span className="font-mono text-[10px] text-pulse-muted">{sourceCounts[source] ?? 0}</span></label>; })}
            {sources.length > 5 && <button type="button" onClick={() => setShowMore((value) => !value)} className="flex items-center gap-1 font-mono text-[10px] text-pulse-primary">{showMore ? "Скрыть" : "Показать ещё"}<ChevronDown className={`size-3 transition ${showMore ? "rotate-180" : ""}`} /></button>}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-pulse-muted">Категории</legend>
          <div className="space-y-2">
            {NEWS_CATEGORIES.map((category) => {
              const subcategories = subcategoriesByCategory[category] ?? [];
              const expanded = expandedCategory === category;
              return (
                <div key={category}>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" checked={selectedCategories.includes(category)} onChange={() => onCategoryToggle(category)} className="size-3.5 rounded border-pulse-outline text-pulse-primary focus:ring-pulse-primary" />
                    <button type="button" onClick={() => setExpandedCategory(expanded ? null : category)} className="flex min-w-0 flex-1 items-center justify-between gap-1 text-left">
                      <StatusBadge tone={categoryTone(category)}>{category}</StatusBadge>
                      {subcategories.length > 0 && <ChevronDown className={`size-3 shrink-0 text-pulse-muted transition ${expanded ? "rotate-180" : ""}`} />}
                    </button>
                  </div>
                  {expanded && subcategories.length > 0 && (
                    <div className="ml-5 mt-1 space-y-1 border-l border-pulse-outline pl-3">
                      {subcategories.map((subcategory) => (
                        <label key={subcategory} className="flex cursor-pointer items-center gap-2 text-xs text-pulse-muted">
                          <input type="checkbox" checked={selectedSubcategories.includes(subcategory)} onChange={() => onSubcategoryToggle(subcategory)} className="size-3.5 rounded border-pulse-outline text-pulse-primary focus:ring-pulse-primary" />
                          <span className="truncate">{subcategory}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </fieldset>
      </div>
      <div className="border-t border-pulse-outline bg-pulse-low p-3"><button type="button" onClick={onReset} className="flex items-center gap-1.5 font-mono text-[10px] text-pulse-muted hover:text-pulse-primary"><RotateCcw className="size-3" /> Сбросить все условия</button></div>
    </aside>
  );
}

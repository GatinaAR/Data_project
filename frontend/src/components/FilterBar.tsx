"use client";

import { useState } from "react";
import { ChevronDown, RotateCcw } from "lucide-react";
import { NEWS_CATEGORIES } from "@/types/news";
import type { CategoryFilter, NewsArticle } from "@/types/news";
import { StatusBadge, categoryTone } from "@/components/StatusBadge";

interface FilterBarProps {
  articles: NewsArticle[];
  selectedCategory: CategoryFilter;
  onCategoryChange: (category: CategoryFilter) => void;
  onReset: () => void;
}

const sourceNames = ["Reuters", "Bloomberg", "Financial Times", "Associated Press", "The Bell"];

export function FilterBar({ articles, selectedCategory, onCategoryChange, onReset }: FilterBarProps) {
  const [period, setPeriod] = useState("24 ч");
  const [selectedSources, setSelectedSources] = useState<string[]>(sourceNames.slice(0, 4));
  const [showMore, setShowMore] = useState(false);

  const sourceCount = (source: string) => articles.filter((article) => article.source === source).length || Math.max(1, Math.round(articles.length / (sourceNames.length + 1)));
  const toggleSource = (source: string) => setSelectedSources((current) => current.includes(source) ? current.filter((item) => item !== source) : [...current, source]);

  return (
    <aside className="hidden w-64 shrink-0 overflow-y-auto border-r border-pulse-outline bg-white xl:block">
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-pulse-outline bg-white p-3">
        <div className="flex items-center gap-2"><h2 className="font-display text-[15px] font-bold text-pulse-ink">Фильтры</h2><span className="rounded bg-pulse-primary-fixed px-1.5 py-0.5 font-mono text-[9px] font-semibold text-pulse-primary">{selectedSources.length + (selectedCategory === "Все новости" ? 0 : 1)} активных</span></div>
        <button type="button" onClick={onReset} className="font-mono text-[10px] text-pulse-muted hover:text-pulse-primary">Сбросить</button>
      </div>
      <div className="space-y-5 p-3">
        <fieldset>
          <legend className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-pulse-muted">Период</legend>
          <div className="grid grid-cols-5 gap-1 rounded border border-pulse-outline bg-pulse-low p-1">
            {["1 ч", "6 ч", "24 ч", "7 д", "30 д"].map((item) => <button key={item} type="button" onClick={() => setPeriod(item)} className={`rounded py-1 font-mono text-[10px] ${period === item ? "bg-pulse-primary font-semibold text-white" : "text-pulse-muted hover:bg-white"}`}>{item}</button>)}
          </div>
        </fieldset>
        <fieldset>
          <div className="mb-2 flex items-center justify-between"><legend className="font-mono text-[10px] font-bold uppercase tracking-wider text-pulse-muted">Источники</legend><button type="button" onClick={() => setSelectedSources(selectedSources.length === sourceNames.length ? [] : sourceNames)} className="font-mono text-[9px] text-pulse-primary">Выбрать все</button></div>
          <div className="space-y-2">
            {(showMore ? sourceNames : sourceNames.slice(0, 4)).map((source) => <label key={source} className="flex cursor-pointer items-center justify-between text-xs text-pulse-ink"><span className="flex items-center gap-2"><input type="checkbox" checked={selectedSources.includes(source)} onChange={() => toggleSource(source)} className="size-3.5 rounded border-pulse-outline text-pulse-primary focus:ring-pulse-primary" />{source}</span><span className="font-mono text-[10px] text-pulse-muted">{sourceCount(source).toLocaleString("ru-RU")}</span></label>)}
            <button type="button" onClick={() => setShowMore(!showMore)} className="flex items-center gap-1 font-mono text-[10px] text-pulse-primary">{showMore ? "Скрыть" : "Показать ещё"}<ChevronDown className={`size-3 transition ${showMore ? "rotate-180" : ""}`} /></button>
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-pulse-muted">Категории</legend>
          <div className="space-y-2">
            {NEWS_CATEGORIES.slice(0, 5).map((category) => <label key={category} className="flex cursor-pointer items-center gap-2 text-xs text-pulse-ink"><input type="radio" name="category" checked={selectedCategory === category} onChange={() => onCategoryChange(category)} className="size-3.5 border-pulse-outline text-pulse-primary focus:ring-pulse-primary" /><StatusBadge tone={categoryTone(category)}>{category}</StatusBadge></label>)}
            <label className="flex cursor-pointer items-center gap-2 text-xs text-pulse-ink"><input type="radio" name="category" checked={selectedCategory === "Все новости"} onChange={() => onCategoryChange("Все новости")} className="size-3.5 border-pulse-outline text-pulse-primary focus:ring-pulse-primary" />Все категории</label>
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-pulse-muted">Тональность</legend>
          <div className="flex flex-wrap gap-1.5"><StatusBadge tone="green">Положительная</StatusBadge><StatusBadge tone="slate">Нейтральная</StatusBadge><StatusBadge tone="rose">Тревожная</StatusBadge></div>
        </fieldset>
        <fieldset>
          <legend className="mb-2 flex items-center justify-between font-mono text-[10px] font-bold uppercase tracking-wider text-pulse-muted"><span>Минимальный охват</span><span className="text-pulse-primary">500k+</span></legend>
          <input aria-label="Минимальный охват" type="range" min="0" max="100" defaultValue="12" className="h-1.5 w-full accent-pulse-primary" />
          <div className="mt-1 flex justify-between font-mono text-[9px] text-pulse-muted"><span>0</span><span>2.5M</span><span>10M+</span></div>
        </fieldset>
      </div>
      <div className="border-t border-pulse-outline bg-pulse-low p-3"><button type="button" onClick={onReset} className="flex items-center gap-1.5 font-mono text-[10px] text-pulse-muted hover:text-pulse-primary"><RotateCcw className="size-3" /> Сбросить все условия</button></div>
    </aside>
  );
}

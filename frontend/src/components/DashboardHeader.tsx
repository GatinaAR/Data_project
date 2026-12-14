"use client";

import { Download, Search } from "lucide-react";
import type { PeriodKey } from "@/types/news";

interface DashboardHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  selectedPeriod: PeriodKey;
  onPeriodChange: (period: PeriodKey) => void;
  selectedDate: string;
  onDateChange: (date: string) => void;
  live: boolean;
  onLiveChange: (value: boolean) => void;
  onExport: () => void;
}

const periods: PeriodKey[] = ["1ч", "6ч", "24ч", "7д", "30д", "Все"];

export function DashboardHeader({
  searchQuery,
  onSearchChange,
  selectedPeriod,
  onPeriodChange,
  live,
  onLiveChange,
  onExport,
}: DashboardHeaderProps) {
  return (
    <header className="sticky top-0 z-40 flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-pulse-outline bg-white px-4 py-2 shadow-sm lg:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <a href="#main" className="flex shrink-0 items-center gap-2" aria-label="Media Pulse — к началу">
          <span className="flex size-7 items-center justify-center rounded bg-pulse-primary text-white" aria-hidden="true">
            <span className="font-mono text-sm">◉</span>
          </span>
          <span className="font-display text-[15px] font-bold leading-4 tracking-tight text-pulse-ink">Media<br />Pulse</span>
        </a>
        <span className="hidden items-center gap-1.5 rounded border border-emerald-200 bg-emerald-50 px-2 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide text-pulse-emerald lg:flex">
          <span className="size-1.5 animate-pulse rounded-full bg-pulse-emerald" />
          Живой мониторинг
        </span>
        <label className="relative hidden min-w-0 md:block md:w-64 xl:w-80">
          <span className="sr-only">Поиск новостей, сущностей и тикеров</span>
          <Search aria-hidden="true" className="absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-pulse-muted" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Поиск новостей, сущностей..."
            className="h-8 w-full rounded border border-pulse-outline bg-pulse-low pl-8 pr-9 text-xs outline-none transition focus:border-pulse-primary focus:ring-1 focus:ring-pulse-primary"
          />
          <kbd className="absolute right-2 top-1/2 -translate-y-1/2 rounded border border-pulse-outline bg-pulse-high px-1 font-mono text-[9px] text-pulse-muted">⌘K</kbd>
        </label>
      </div>

      <div className="hidden min-w-[500px] items-center justify-center rounded border border-pulse-outline bg-pulse-low p-0.5 xl:flex" aria-label="Период">
        {periods.map((period) => (
          <button
            key={period}
            type="button"
            onClick={() => onPeriodChange(period)}
            className={`rounded px-3 py-1 font-mono text-[10px] transition ${selectedPeriod === period ? "bg-white font-semibold text-pulse-primary shadow-sm" : "text-pulse-muted hover:text-pulse-ink"}`}
          >
            {period}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onLiveChange(!live)}
          aria-pressed={live}
          className={`hidden items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-[10px] font-semibold transition sm:flex ${live ? "border-blue-200 bg-blue-50 text-pulse-primary" : "border-pulse-outline bg-white text-pulse-muted"}`}
        >
          <span className={`size-1.5 rounded-full ${live ? "animate-pulse bg-pulse-primary" : "bg-slate-400"}`} />
          Поток {live ? "вкл." : "выкл."}
        </button>
        <button type="button" onClick={onExport} className="inline-flex h-8 items-center gap-1.5 rounded bg-pulse-primary px-2.5 font-mono text-[10px] font-semibold text-white transition hover:bg-blue-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pulse-primary">
          <Download aria-hidden="true" className="size-3.5" />
          <span className="hidden sm:inline">Экспорт</span>
        </button>
      </div>

      <label className="relative order-3 block w-full md:hidden">
        <span className="sr-only">Поиск новостей</span>
        <Search aria-hidden="true" className="absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-pulse-muted" />
        <input type="search" value={searchQuery} onChange={(event) => onSearchChange(event.target.value)} placeholder="Поиск новостей..." className="h-9 w-full rounded border border-pulse-outline bg-pulse-low pl-9 text-xs outline-none focus:border-pulse-primary" />
      </label>
    </header>
  );
}

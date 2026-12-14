"use client";

import { Activity, BarChart3, Bookmark, CheckCircle2, CircleHelp, Plus } from "lucide-react";

export type NavigationTab = "feed" | "analytics" | "saved";

interface NavigationRailProps {
  onNewMonitor: () => void;
  activeTab: NavigationTab;
  onTabChange: (tab: NavigationTab) => void;
  savedCount: number;
}

const items = [
  { key: "feed" as const, label: "Лента реального времени", icon: Activity },
  { key: "analytics" as const, label: "Аналитика", icon: BarChart3 },
  { key: "saved" as const, label: "Сохраненные", icon: Bookmark },
];

export function NavigationRail({ onNewMonitor, activeTab, onTabChange, savedCount }: NavigationRailProps) {
  return (
    <aside className="hidden w-60 shrink-0 flex-col justify-between border-r border-pulse-outline bg-white p-3 lg:flex">
      <div className="space-y-5">
        <div className="border-b border-pulse-outline px-2 pb-3">
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-pulse-muted">
            <span>Станция</span><span className="rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-pulse-emerald">онлайн</span>
          </div>
          <p className="mt-1 font-display text-[15px] font-bold text-pulse-ink">Media Pulse Terminal</p>
          <p className="font-mono text-[10px] text-pulse-muted">v2.4 · Intelligence</p>
        </div>
        <nav aria-label="Основная навигация" className="space-y-1">
          {items.map(({ key, label, icon: Icon }) => (
            <button key={key} type="button" onClick={() => onTabChange(key)} aria-current={activeTab === key ? "page" : undefined} className={`flex w-full items-center gap-2 rounded-r-lg border-l-2 px-3 py-2 text-left text-xs font-semibold transition ${activeTab === key ? "border-pulse-primary bg-pulse-high text-pulse-primary" : "border-transparent text-pulse-muted hover:bg-pulse-low hover:text-pulse-ink"}`}>
              <Icon aria-hidden="true" className="size-4" />
              <span className="min-w-0 flex-1 truncate">{label}</span>
              {key === "saved" && savedCount > 0 && <span className="rounded bg-pulse-primary px-1.5 py-0.5 font-mono text-[9px] text-white">{savedCount}</span>}
            </button>
          ))}
        </nav>
        <button type="button" onClick={onNewMonitor} className="flex w-full items-center justify-center gap-1.5 rounded border border-pulse-primary bg-pulse-low px-3 py-2 font-mono text-[10px] font-semibold text-pulse-primary transition hover:bg-pulse-primary hover:text-white">
          <Plus className="size-3.5" /> Новый монитор
        </button>
      </div>
      <div className="space-y-1 border-t border-pulse-outline pt-3 text-[10px] text-pulse-muted">
        <button type="button" className="flex w-full items-center gap-2 rounded px-3 py-1.5 text-left hover:bg-pulse-low"><CircleHelp className="size-3.5" /> Документация</button>
        <div className="flex items-center gap-2 px-3 py-1.5"><CheckCircle2 className="size-3.5 text-pulse-emerald" /> Состояние: 100%</div>
      </div>
    </aside>
  );
}

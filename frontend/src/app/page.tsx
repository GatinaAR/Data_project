"use client";

import { useEffect, useMemo, useState } from "react";
import { BarChart3, FileText, Newspaper, Radio } from "lucide-react";
import { ActivityChart } from "@/components/ActivityChart";
import { ArticleFeed } from "@/components/ArticleFeed";
import { LiveCategoryChart } from "@/components/LiveCategoryChart";
import { DashboardHeader } from "@/components/DashboardHeader";
import { FilterBar } from "@/components/FilterBar";
import { InsightsPanel } from "@/components/InsightsPanel";
import { KpiCard } from "@/components/KpiCard";
import { NavigationRail } from "@/components/NavigationRail";
import { DashboardClient } from "@/components/DashboardClient";
import { supabaseClient } from "@/lib/supabaseClient";
import { NEWS_CATEGORIES } from "@/types/news";
import type { CategoryFilter, NewsArticle, PeriodKey } from "@/types/news";

interface SupabaseArticle {
  id: number | string;
  title: string | null;
  source: string | null;
  published_date?: string | null;
  category: string | null;
  created_at?: string | null;
  summary?: string | null;
  link: string | null;
}

interface ArticleStatsRow {
  category: string | null;
  source: string | null;
  published_date: string | null;
}

interface DashboardStats {
  total: number;
  sources: number;
  categories: number;
  categoryCounts: Partial<Record<NewsArticle["category"], number>>;
  activity: { day: string; count: number }[];
}

function toCategory(value: string | null): NewsArticle["category"] {
  return NEWS_CATEGORIES.includes(value as NewsArticle["category"]) ? value as NewsArticle["category"] : "Другое";
}

function mapArticle(item: SupabaseArticle): NewsArticle {
  return { id: String(item.id), title: item.title?.trim() || "Публикация без заголовка", source: item.source?.trim() || "Неизвестный источник", publishedAt: item.published_date ?? item.created_at ?? null, category: toCategory(item.category), summary: "", url: item.link || "" };
}

function createDashboardStats(rows: ArticleStatsRow[], total: number): DashboardStats {
  const categoryCounts: DashboardStats["categoryCounts"] = {};
  const sources = new Set<string>();
  const activity = new Map<string, number>();
  rows.forEach((row) => {
    if (row.source) sources.add(row.source);
    const category = toCategory(row.category);
    categoryCounts[category] = (categoryCounts[category] ?? 0) + 1;
    const day = new Date(row.published_date ?? "").toLocaleDateString("ru-RU", { weekday: "short" });
    activity.set(day, (activity.get(day) ?? 0) + 1);
  });
  return { total, sources: sources.size, categories: Object.keys(categoryCounts).length, categoryCounts, activity: Array.from(activity, ([day, count]) => ({ day, count })) };
}

export function LegacyHome() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>("Все новости");
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodKey>("24ч");
  const [live, setLive] = useState(true);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [stats, setStats] = useState<DashboardStats>({ total: 0, sources: 0, categories: 0, categoryCounts: {}, activity: [] });
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    async function fetchNews() {
      if (!supabaseClient) {
        if (isMounted) { setErrorMessage("Supabase не настроен. Проверьте переменные окружения."); setLoading(false); }
        return;
      }
      try {
        const [articlesResult, countResult, statsResult] = await Promise.all([
          supabaseClient.from("articles").select("*").order("published_date", { ascending: false }).limit(10),
          supabaseClient.from("articles").select("id", { count: "exact", head: true }),
          supabaseClient.from("articles").select("category, source, published_date"),
        ]);
        if (articlesResult.error) throw articlesResult.error;
        if (countResult.error) throw countResult.error;
        if (statsResult.error) throw statsResult.error;
        if (!isMounted) return;
        setNews(((articlesResult.data as SupabaseArticle[] | null) ?? []).map(mapArticle));
        setStats(createDashboardStats((statsResult.data as ArticleStatsRow[] | null) ?? [], countResult.count ?? 0));
      } catch (error) {
        if (!isMounted) return;
        setErrorMessage(error instanceof Error ? error.message : "Не удалось загрузить данные из Supabase.");
      } finally { if (isMounted) setLoading(false); }
    }
    void fetchNews();
    return () => { isMounted = false; };
  }, []);

  const filteredNews = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase("ru-RU");
    return news.filter((article) => {
      const matchesCategory = selectedCategory === "Все новости" || article.category === selectedCategory;
      const searchable = `${article.title} ${article.source} ${article.summary}`.toLocaleLowerCase("ru-RU");
      return matchesCategory && searchable.includes(query);
    });
  }, [news, searchQuery, selectedCategory]);

  const resetFilters = () => { setSearchQuery(""); setSelectedCategory("Все новости"); setSelectedPeriod("24ч"); };

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-pulse-canvas font-mono text-xs text-pulse-muted"><span className="mr-2 size-2 animate-pulse rounded-full bg-pulse-primary" />Подключение к Media Pulse...</div>;

  return (
    <div className="flex h-screen min-h-[680px] flex-col overflow-hidden bg-pulse-canvas text-pulse-ink">
      <DashboardHeader searchQuery={searchQuery} onSearchChange={setSearchQuery} selectedPeriod={selectedPeriod} onPeriodChange={setSelectedPeriod} selectedDate="" onDateChange={() => undefined} live={live} onLiveChange={setLive} onExport={() => window.alert(`Подготовка отчёта: ${filteredNews.length} публикаций`)} />
      <div className="flex min-h-0 flex-1">
        <NavigationRail activeTab="feed" onTabChange={() => undefined} savedCount={0} onNewMonitor={() => window.alert("Создание пользовательского монитора доступно в следующей версии.")} />
        <FilterBar articles={news} selectedCategory={selectedCategory} onCategoryChange={setSelectedCategory} onReset={resetFilters} />
        <main id="main" className="min-w-0 flex-1 overflow-y-auto bg-pulse-canvas p-4 sm:p-5 lg:p-6">
          <div className="mx-auto max-w-[1200px]">
            {errorMessage && <div role="alert" className="mb-4 rounded border border-rose-200 bg-rose-50 px-3 py-2 font-mono text-[10px] text-rose-800">{errorMessage}</div>}
            <section className="flex flex-wrap items-end justify-between gap-4"><div><div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-pulse-emerald"><span className="size-1.5 rounded-full bg-pulse-emerald" />Поток реального времени · обновлено только что</div><h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-pulse-ink sm:text-3xl">Интеллектуальная лента</h1><p className="mt-1 text-xs text-pulse-muted">Сводка новостей и сигналов за {selectedPeriod.toLocaleLowerCase()}.</p></div><div className="flex items-center gap-2 rounded border border-pulse-outline bg-white px-2 py-1.5 font-mono text-[10px] text-pulse-muted"><Radio className="size-3.5 text-pulse-emerald" />{live ? "Поток подключён" : "Поток приостановлен"}</div></section>
            <section aria-label="Ключевые показатели" className="mt-5 flex gap-3 overflow-x-auto pb-1"><KpiCard label="Всего публикаций" value={stats.total.toLocaleString("ru-RU")} delta="—" detail="в Supabase" icon={Newspaper} tone="blue" /><KpiCard label="Активные источники" value={stats.sources.toLocaleString("ru-RU")} delta="—" detail="по базе" icon={Radio} tone="green" /><KpiCard label="Категории" value={stats.categories.toLocaleString("ru-RU")} delta="—" detail="в данных" icon={BarChart3} tone="violet" /><KpiCard label="Индекс тональности" value="—" delta="—" detail="нет в схеме" icon={FileText} tone="green" /></section>
            <section className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,1fr)]"><ActivityChart values={stats.activity.map((item) => item.count)} labels={stats.activity.map((item) => item.day)} /><LiveCategoryChart counts={stats.categoryCounts} total={stats.total} /></section>
            <section className="mt-5"><ArticleFeed articles={filteredNews} /></section>
          </div>
        </main>
        <InsightsPanel />
      </div>
    </div>
  );
}

export default DashboardClient;

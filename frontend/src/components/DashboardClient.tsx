"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BarChart3, Newspaper, Radio } from "lucide-react";
import { AnalyticsView } from "@/components/AnalyticsView";
import { FilteredArticleFeed } from "@/components/FilteredArticleFeed";
import { LiveCategoryChart } from "@/components/LiveCategoryChart";
import { DashboardHeader } from "@/components/DashboardHeader";
import { InteractiveFilterBar } from "@/components/InteractiveFilterBar";
import { KpiCard } from "@/components/KpiCard";
import { NavigationRail } from "@/components/NavigationRail";
import type { NavigationTab } from "@/components/NavigationRail";
import { supabaseClient } from "@/lib/supabaseClient";
import { NEWS_CATEGORIES } from "@/types/news";
import type { NewsArticle, PeriodKey } from "@/types/news";

const PAGE_SIZE = 20;
const PERIOD_HOURS: Record<Exclude<PeriodKey, "Все">, number> = { "1ч": 1, "6ч": 6, "24ч": 24, "7д": 168, "30д": 720 };

interface SupabaseArticle { id: number | string; title: string | null; source: string | null; published_date?: string | null; category: string | null; subcategory?: string | null; created_at?: string | null; summary?: string | null; link?: string | null; url?: string | null; }
type Sentiment = "Positive" | "Neutral" | "Negative";
interface StatsRow { category: string | null; source: string | null; title: string | null; published_date: string | null; sentiment?: Sentiment | null; subcategory?: string | null; }
interface ActivityPoint { label: string; count: number; }
interface TrendingEntity { label: string; percentage: number; }
interface DashboardStats { total: number; sources: number; categories: number; sourceCounts: Record<string, number>; categoryCounts: Partial<Record<NewsArticle["category"], number>>; activity: ActivityPoint[]; trending: TrendingEntity[]; sentimentCounts: Record<Sentiment, number>; }

function toCategory(value: string | null): NewsArticle["category"] {
  return NEWS_CATEGORIES.includes(value as NewsArticle["category"]) ? value as NewsArticle["category"] : "Другое";
}

function mapArticle(item: SupabaseArticle): NewsArticle {
  return { id: String(item.id), title: item.title?.trim() || "Публикация без заголовка", source: item.source?.trim() || "Неизвестный источник", publishedAt: item.published_date ?? item.created_at ?? null, category: toCategory(item.category), subcategory: item.subcategory?.trim() || null, summary: item.summary?.trim() || "", url: item.url || item.link || "" };
}

function getStartDate(period: PeriodKey) {
  return period === "Все" ? undefined : new Date(Date.now() - PERIOD_HOURS[period] * 60 * 60 * 1000).toISOString();
}

function getFilterRange(period: PeriodKey, selectedDate: string) {
  if (!selectedDate) return { startDate: getStartDate(period), endDate: undefined };
  const start = new Date(`${selectedDate}T00:00:00`);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { startDate: start.toISOString(), endDate: end.toISOString() };
}

const TREND_STOPWORDS = new Set(["когда", "который", "которая", "также", "после", "этого", "этот", "новости", "сообщил", "стало", "будет", "более", "через", "между", "россии", "россия"]);

function makeStats(rows: StatsRow[], total: number, period: PeriodKey, startDate?: string): DashboardStats {
  const sourceCounts: Record<string, number> = {};
  const categoryCounts: DashboardStats["categoryCounts"] = {};
  const sentimentCounts: Record<Sentiment, number> = { Positive: 0, Neutral: 0, Negative: 0 };
  const activity = new Map<string, number>();
  const words = new Map<string, number>();
  const start = startDate ? Date.parse(startDate) : Number.NEGATIVE_INFINITY;
  rows.forEach((row) => {
    if (row.source) sourceCounts[row.source] = (sourceCounts[row.source] ?? 0) + 1;
    const category = toCategory(row.category);
    categoryCounts[category] = (categoryCounts[category] ?? 0) + 1;
    if (row.sentiment) sentimentCounts[row.sentiment] += 1;
    for (const word of (row.title ?? "").toLocaleLowerCase("ru-RU").match(/[а-яёa-z]{4,}/gi) ?? []) {
      if (!TREND_STOPWORDS.has(word)) words.set(word, (words.get(word) ?? 0) + 1);
    }
    const date = new Date(row.published_date ?? "");
    if (date.getTime() >= start) {
      const label = period !== "Все" && PERIOD_HOURS[period] <= 24 ? `${String(date.getHours()).padStart(2, "0")}:00` : date.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" });
      activity.set(label, (activity.get(label) ?? 0) + 1);
    }
  });
  const trending = Array.from(words.entries()).sort(([, left], [, right]) => right - left).slice(0, 5).map(([label, count]) => ({ label: `#${label}`, percentage: total ? Math.max(1, Math.round((count / total) * 100)) : 0 }));
  return { total, sources: Object.keys(sourceCounts).length, categories: Object.keys(categoryCounts).length, sourceCounts, categoryCounts, activity: Array.from(activity, ([label, count]) => ({ label, count })).slice(-24), trending, sentimentCounts };
}

async function fetchAllStatsRows(selectedSources: string[], selectedCategories: string[], selectedSubcategories: string[], searchQuery: string, startDate?: string, endDate?: string): Promise<StatsRow[]> {
  if (!supabaseClient) return [];
  const rows: StatsRow[] = [];
  for (let offset = 0; ; offset += 1000) {
    let statsQuery = supabaseClient.from("articles").select("category, source, title, published_date, sentiment, subcategory");
    if (selectedSources.length) statsQuery = statsQuery.in("source", selectedSources);
    if (selectedCategories.length) statsQuery = statsQuery.in("category", selectedCategories);
    if (selectedSubcategories.length) statsQuery = statsQuery.in("subcategory", selectedSubcategories);
    if (searchQuery.trim()) statsQuery = statsQuery.ilike("title", `%${searchQuery.trim()}%`);
    if (startDate) statsQuery = statsQuery.gte("published_date", startDate);
    if (endDate) statsQuery = statsQuery.lt("published_date", endDate);
    let result: { error: { code: string; message: string } | null; data: StatsRow[] | null } = await statsQuery.range(offset, offset + 999);
    if (result.error?.code === "42703" || result.error?.message.toLowerCase().includes("sentiment")) {
      // Keep the dashboard usable until the sentiment migration is applied.
      let fallbackQuery = supabaseClient.from("articles").select("category, source, title, published_date, subcategory");
      if (selectedSources.length) fallbackQuery = fallbackQuery.in("source", selectedSources);
      if (selectedCategories.length) fallbackQuery = fallbackQuery.in("category", selectedCategories);
      if (selectedSubcategories.length) fallbackQuery = fallbackQuery.in("subcategory", selectedSubcategories);
      if (searchQuery.trim()) fallbackQuery = fallbackQuery.ilike("title", `%${searchQuery.trim()}%`);
      if (startDate) fallbackQuery = fallbackQuery.gte("published_date", startDate);
      if (endDate) fallbackQuery = fallbackQuery.lt("published_date", endDate);
      result = await fallbackQuery.range(offset, offset + 999);
    }
    if (result.error) throw result.error;
    const batch = (result.data as StatsRow[] | null) ?? [];
    rows.push(...batch);
    if (batch.length < 1000) return rows;
  }
}

async function fetchAllSubcategories(): Promise<Record<string, string[]>> {
  if (!supabaseClient) return {};
  const grouped = new Map<string, Set<string>>();
  for (let offset = 0; ; offset += 1000) {
    const result = await supabaseClient
      .from("articles")
      .select("category, subcategory")
      .not("subcategory", "is", null)
      .range(offset, offset + 999);
    if (result.error) throw result.error;
    const rows = (result.data as Array<{ category: string | null; subcategory: string | null }> | null) ?? [];
    for (const row of rows) {
      const subcategory = (row.subcategory ?? "").trim();
      if (!subcategory) continue;
      const category = toCategory(row.category);
      const set = grouped.get(category) ?? new Set<string>();
      set.add(subcategory);
      grouped.set(category, set);
    }
    if (rows.length < 1000) break;
  }
  const resultMap: Record<string, string[]> = {};
  for (const [category, set] of grouped.entries()) resultMap[category] = Array.from(set).sort();
  return resultMap;
}

export function DashboardClient() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSources, setSelectedSources] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [selectedSubcategories, setSelectedSubcategories] = useState<string[]>([]);
  const [period, setPeriod] = useState<PeriodKey>("Все");
  const [selectedDate, setSelectedDate] = useState("");
  const [live, setLive] = useState(true);
  const [activeTab, setActiveTab] = useState<NavigationTab>("feed");
  const [savedArticles, setSavedArticles] = useState<NewsArticle[]>([]);
  const [page, setPage] = useState(0);
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [filteredCount, setFilteredCount] = useState(0);
  const [stats, setStats] = useState<DashboardStats>({ total: 0, sources: 0, categories: 0, sourceCounts: {}, categoryCounts: {}, activity: [], trending: [], sentimentCounts: { Positive: 0, Neutral: 0, Negative: 0 } });
  const [allSubcategoriesByCategory, setAllSubcategoriesByCategory] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const requestId = useRef(0);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem("media-pulse-saved-articles");
        if (stored) setSavedArticles(JSON.parse(stored) as NewsArticle[]);
      } catch {
        setSavedArticles([]);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    // Полный список категорий → подкатегорий загружается ОДИН раз без фильтров,
    // чтобы чекбоксы в сайдбаре не «исчезали» при выборе галочек.
    let active = true;
    void fetchAllSubcategories()
      .then((map) => { if (active) setAllSubcategoriesByCategory(map); })
      .catch(() => { /* список подкатегорий останется пустым, лента продолжит работать */ });
    return () => { active = false; };
  }, []);

  const toggleSaved = (article: NewsArticle) => {
    setSavedArticles((current) => {
      const exists = current.some((item) => item.id === article.id);
      const next = exists ? current.filter((item) => item.id !== article.id) : [article, ...current];
      window.localStorage.setItem("media-pulse-saved-articles", JSON.stringify(next));
      return next;
    });
  };

  const loadPage = useCallback(async (pageIndex: number, append: boolean) => {
    if (!supabaseClient) { setErrorMessage("Supabase не настроен. Проверьте переменные окружения."); setLoading(false); return; }
    const currentRequestId = ++requestId.current;
    const { startDate, endDate } = getFilterRange(period, selectedDate);
    if (append) setLoadingMore(true); else setLoading(true);
    try {
      let articlesQuery = supabaseClient.from("articles").select("*", { count: "exact" }).order("published_date", { ascending: false });
      if (selectedSources.length) articlesQuery = articlesQuery.in("source", selectedSources);
      if (selectedCategories.length) articlesQuery = articlesQuery.in("category", selectedCategories);
      if (selectedSubcategories.length) articlesQuery = articlesQuery.in("subcategory", selectedSubcategories);
      if (searchQuery.trim()) articlesQuery = articlesQuery.ilike("title", `%${searchQuery.trim()}%`);
      if (startDate) articlesQuery = articlesQuery.gte("published_date", startDate);
      if (endDate) articlesQuery = articlesQuery.lt("published_date", endDate);
      const [articlesResult, statsResult] = await Promise.all([
        articlesQuery.range(pageIndex * PAGE_SIZE, (pageIndex + 1) * PAGE_SIZE - 1),
        fetchAllStatsRows(selectedSources, selectedCategories, selectedSubcategories, searchQuery, startDate, endDate),
      ]);
      if (articlesResult.error) throw articlesResult.error;
      if (currentRequestId !== requestId.current) return;
      const incoming = ((articlesResult.data as SupabaseArticle[] | null) ?? []).map(mapArticle);
      setNews((current) => append ? [...current, ...incoming] : incoming);
      setFilteredCount(articlesResult.count ?? 0);
      setStats(makeStats(statsResult, articlesResult.count ?? 0, period, startDate));
      setErrorMessage(null);
    } catch (error) {
      if (currentRequestId === requestId.current) setErrorMessage(error instanceof Error ? error.message : "Не удалось загрузить новости из Supabase.");
    } finally {
      if (currentRequestId === requestId.current) { setLoading(false); setLoadingMore(false); }
    }
  }, [period, selectedDate, searchQuery, selectedCategories, selectedSubcategories, selectedSources]);

  useEffect(() => {
    const initialLoad = window.setTimeout(() => void loadPage(0, false), 0);
    if (!live) return () => window.clearTimeout(initialLoad);
    const timer = window.setInterval(() => void loadPage(0, false), 20000);
    return () => { window.clearTimeout(initialLoad); window.clearInterval(timer); };
  }, [loadPage, live]);

  const sourceOptions = useMemo(() => Object.keys(stats.sourceCounts).sort(), [stats.sourceCounts]);
  const hasMore = news.length < filteredCount;

  const toggleSource = (source: string) => { setPage(0); setSelectedSources((current) => {
    const all = sourceOptions;
    if (!current.length) return all.filter((item) => item !== source);
    const next = current.includes(source) ? current.filter((item) => item !== source) : [...current, source];
    return next.length === all.length ? [] : next;
  }); };
  const toggleCategory = (category: string) => {
    setPage(0);
    const isRemoving = selectedCategories.includes(category);
    if (isRemoving) {
      // Сняли категорию — сбрасываем все выбранные подкатегории,
      // чтобы не оставался «осиротевший» фильтр по подкатегории.
      setSelectedSubcategories([]);
    }
    setSelectedCategories((current) => isRemoving ? current.filter((item) => item !== category) : [...current, category]);
  };
  const handleSubcategoryChange = (subcategory: string) => {
    setPage(0);
    setSelectedSubcategories((current) => current.includes(subcategory) ? current.filter((item) => item !== subcategory) : [...current, subcategory]);
  };
  const resetFilters = () => { setPage(0); setSearchQuery(""); setSelectedSources([]); setSelectedCategories([]); setSelectedSubcategories([]); setSelectedDate(""); setPeriod("Все"); };
  const loadMore = async () => { const nextPage = page + 1; await loadPage(nextPage, true); setPage(nextPage); };

  const exportCsv = async () => {
    if (!supabaseClient) return;
    const exportArticles: NewsArticle[] = [];
    for (let offset = 0; ; offset += 1000) {
      let exportQuery = supabaseClient.from("articles").select("*").order("published_date", { ascending: false });
      if (selectedSources.length) exportQuery = exportQuery.in("source", selectedSources);
      if (selectedCategories.length) exportQuery = exportQuery.in("category", selectedCategories);
      if (selectedSubcategories.length) exportQuery = exportQuery.in("subcategory", selectedSubcategories);
      if (searchQuery.trim()) exportQuery = exportQuery.ilike("title", `%${searchQuery.trim()}%`);
      const { startDate, endDate } = getFilterRange(period, selectedDate);
      if (startDate) exportQuery = exportQuery.gte("published_date", startDate);
      if (endDate) exportQuery = exportQuery.lt("published_date", endDate);
      const result = await exportQuery.range(offset, offset + 999);
      if (result.error) { setErrorMessage(result.error.message); return; }
      const batch = ((result.data as SupabaseArticle[] | null) ?? []).map(mapArticle);
      exportArticles.push(...batch);
      if (batch.length < 1000) break;
    }
    const escape = (value: string) => `"${value.replaceAll('"', '""')}"`;
    const csv = ["id,title,source,category,published_at,url", ...exportArticles.map((article) => [article.id, article.title, article.source, article.category, article.publishedAt ?? "", article.url].map(escape).join(","))].join("\n");
    const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
    const link = document.createElement("a"); link.href = URL.createObjectURL(blob); link.download = `media-pulse-${new Date().toISOString().slice(0, 10)}.csv`; link.click(); URL.revokeObjectURL(link.href);
  };

  if (loading && !news.length) return <div className="flex min-h-screen items-center justify-center bg-pulse-canvas font-mono text-xs text-pulse-muted"><span className="mr-2 size-2 animate-pulse rounded-full bg-pulse-primary" />Загрузка новостей из Supabase...</div>;

  return <div className="flex h-screen min-h-[680px] flex-col overflow-hidden bg-pulse-canvas text-pulse-ink">
    <DashboardHeader searchQuery={searchQuery} onSearchChange={(value) => { setPage(0); setSearchQuery(value); }} selectedPeriod={period} onPeriodChange={(value) => { setPage(0); setSelectedDate(""); setPeriod(value); }} selectedDate={selectedDate} onDateChange={(value) => { setPage(0); setSelectedDate(value); }} live={live} onLiveChange={setLive} onExport={exportCsv} />
    <div className="flex min-h-0 flex-1"><NavigationRail activeTab={activeTab} onTabChange={setActiveTab} savedCount={savedArticles.length} onNewMonitor={() => {}} />{activeTab === "feed" && <InteractiveFilterBar sources={sourceOptions} sourceCounts={stats.sourceCounts} selectedSources={selectedSources} selectedCategories={selectedCategories} selectedSubcategories={selectedSubcategories} subcategoriesByCategory={allSubcategoriesByCategory} period={period} onSourceToggle={toggleSource} onCategoryToggle={toggleCategory} onSubcategoryToggle={handleSubcategoryChange} onPeriodChange={(value) => { setPage(0); setSelectedDate(""); setPeriod(value); }} onReset={resetFilters} />}
      <main id="main" className="min-w-0 flex-1 overflow-y-auto bg-pulse-canvas p-4 sm:p-5 lg:p-6"><div className="mx-auto max-w-[1200px]">
        {errorMessage && <div role="alert" className="mb-4 rounded border border-rose-200 bg-rose-50 px-3 py-2 font-mono text-[10px] text-rose-800">{errorMessage}</div>}
        {activeTab === "feed" && <><section className="flex flex-wrap items-end justify-between gap-4"><div><div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-pulse-emerald"><span className="size-1.5 rounded-full bg-pulse-emerald" />Поток данных {live ? "обновляется каждые 20 секунд" : "приостановлен"}</div><h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-pulse-ink sm:text-3xl">Интеллектуальная лента</h1><p className="mt-1 text-xs text-pulse-muted">{selectedDate ? `Новости за ${selectedDate}.` : `Новости за выбранный период: ${period === "Все" ? "все новости" : period}.`}</p></div><div className="flex items-center gap-2 rounded border border-pulse-outline bg-white px-2 py-1.5 font-mono text-[10px] text-pulse-muted"><Radio className="size-3.5 text-pulse-emerald" />{live ? "Поток подключён" : "Поток приостановлен"}</div></section>
        <section aria-label="Ключевые показатели" className="mt-5 grid gap-3 sm:grid-cols-3"><KpiCard label="Всего публикаций" value={stats.total.toLocaleString("ru-RU")} delta="—" detail="в Supabase" icon={Newspaper} tone="blue" /><KpiCard label="Активные источники" value={stats.sources.toLocaleString("ru-RU")} delta="—" detail="уникальные source" icon={Radio} tone="green" /><KpiCard label="Категории" value={stats.categories.toLocaleString("ru-RU")} delta="—" detail="уникальные category" icon={BarChart3} tone="violet" /></section>
        <section className="mt-4"><LiveCategoryChart counts={stats.categoryCounts} total={stats.total} /></section>
        <section className="mt-5"><FilteredArticleFeed articles={news} totalCount={filteredCount} loading={loading} emptyMessage={filteredCount ? "По вашему запросу ничего не найдено" : "Пока нет новостей. Запустите парсер, чтобы загрузить публикации."} savedIds={savedArticles.map((item) => item.id)} onToggleSaved={toggleSaved} /><div className="mt-4 flex justify-center">{hasMore && <button type="button" onClick={loadMore} disabled={loadingMore} className="rounded border border-pulse-outline bg-white px-4 py-2 font-mono text-[10px] text-pulse-primary hover:bg-pulse-low disabled:opacity-50">{loadingMore ? "Загрузка..." : "Показать ещё"}</button>}</div></section></>}
        {activeTab === "analytics" && <AnalyticsView activity={stats.activity} />}
        {activeTab === "saved" && <div className="space-y-5"><div><p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-pulse-primary">Личная подборка</p><h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-pulse-ink">Сохраненные новости</h1><p className="mt-1 text-sm text-pulse-muted">Новости хранятся в этом браузере и доступны без повторной загрузки.</p></div><FilteredArticleFeed articles={savedArticles} totalCount={savedArticles.length} loading={false} heading="Мои сохраненные" emptyMessage="Вы еще не сохранили ни одной новости" savedIds={savedArticles.map((item) => item.id)} onToggleSaved={toggleSaved} /></div>}
      </div></main>
    </div>
  </div>;
}

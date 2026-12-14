"use client";

import { useEffect, useState } from "react";
import { ActivityChart } from "@/components/ActivityChart";
import { StatusBadge } from "@/components/StatusBadge";
import { supabaseClient } from "@/lib/supabaseClient";

type Sentiment = "Positive" | "Neutral" | "Negative";

interface ActivityPoint {
  label: string;
  count: number;
}

interface AnalyticsViewProps {
  activity: ActivityPoint[];
}

interface SourceCount {
  source: string;
  count: number;
}

const SENTIMENT_ROWS: Array<{ label: string; key: Sentiment; color: string }> = [
  { label: "Положительная", key: "Positive", color: "bg-emerald-500" },
  { label: "Нейтральная", key: "Neutral", color: "bg-slate-400" },
  { label: "Отрицательная", key: "Negative", color: "bg-rose-500" },
];

const SOURCE_COLORS = ["#2563eb", "#059669", "#d97706", "#0d9488", "#7c3aed"];

const EMPTY_SENTIMENT: Record<Sentiment, number> = { Positive: 0, Neutral: 0, Negative: 0 };

async function fetchSentimentCounts(): Promise<Record<Sentiment, number>> {
  if (!supabaseClient) return EMPTY_SENTIMENT;
  const [positive, neutral, negative] = await Promise.all([
    supabaseClient.from("articles").select("id", { count: "exact", head: true }).eq("sentiment", "Positive"),
    supabaseClient.from("articles").select("id", { count: "exact", head: true }).eq("sentiment", "Neutral"),
    supabaseClient.from("articles").select("id", { count: "exact", head: true }).eq("sentiment", "Negative"),
  ]);
  if (positive.error) throw positive.error;
  if (neutral.error) throw neutral.error;
  if (negative.error) throw negative.error;
  return { Positive: positive.count ?? 0, Neutral: neutral.count ?? 0, Negative: negative.count ?? 0 };
}

async function fetchTopSources(): Promise<SourceCount[]> {
  if (!supabaseClient) return [];
  const counts = new Map<string, number>();
  for (let offset = 0; ; offset += 1000) {
    const result = await supabaseClient.from("articles").select("source").range(offset, offset + 999);
    if (result.error) throw result.error;
    const rows = (result.data as Array<{ source: string | null }> | null) ?? [];
    for (const row of rows) {
      const source = (row.source ?? "").trim() || "Неизвестный источник";
      counts.set(source, (counts.get(source) ?? 0) + 1);
    }
    if (rows.length < 1000) break;
  }
  return Array.from(counts.entries())
    .sort(([, left], [, right]) => right - left)
    .slice(0, 5)
    .map(([source, count]) => ({ source, count }));
}

export function AnalyticsView({ activity }: AnalyticsViewProps) {
  const [sentimentCounts, setSentimentCounts] = useState<Record<Sentiment, number>>(EMPTY_SENTIMENT);
  const [topSources, setTopSources] = useState<SourceCount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [sentiment, sources] = await Promise.all([fetchSentimentCounts(), fetchTopSources()]);
        if (!active) return;
        setSentimentCounts(sentiment);
        setTopSources(sources);
      } catch {
        if (active) setSentimentCounts(EMPTY_SENTIMENT);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, []);

  const sentimentTotal = sentimentCounts.Positive + sentimentCounts.Neutral + sentimentCounts.Negative;
  const maxSourceCount = Math.max(...topSources.map((item) => item.count), 1);

  return (
    <div className="space-y-5">
      <div>
        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-pulse-primary">Аналитический центр</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-pulse-ink">Аналитика публикаций</h1>
        <p className="mt-1 text-sm text-pulse-muted">Динамика, источники и тональность новостей в базе.</p>
      </div>
      <section className="grid gap-5 xl:grid-cols-2">
        <ActivityChart values={activity.map((item) => item.count)} labels={activity.map((item) => item.label)} />
        <section className="rounded border border-pulse-outline bg-white p-4 shadow-surgical" aria-labelledby="sources-heading">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="sources-heading" className="font-display text-sm font-bold text-pulse-ink">Топ-5 источников</h2>
              <p className="mt-1 text-xs text-pulse-muted">Источники с наибольшим числом публикаций</p>
            </div>
            <StatusBadge tone="blue">{topSources.length} источников</StatusBadge>
          </div>
          {topSources.length ? (
            <div className="mt-5 space-y-4">
              {topSources.map((item, index) => (
                <div key={item.source}>
                  <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                    <span className="min-w-0 truncate text-pulse-ink">{item.source}</span>
                    <span className="shrink-0 font-semibold text-pulse-muted">{item.count.toLocaleString("ru-RU")}</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-slate-100">
                    <div className="h-full rounded-full" style={{ width: `${Math.max(4, (item.count / maxSourceCount) * 100)}%`, backgroundColor: SOURCE_COLORS[index % SOURCE_COLORS.length] }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-8 border border-dashed border-pulse-outline p-6 text-center text-xs text-pulse-muted">
              {loading ? "Загрузка источников..." : "Нет данных по источникам"}
            </div>
          )}
        </section>
      </section>
      <section className="rounded border border-pulse-outline bg-white p-5 shadow-surgical">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-pulse-ink">Индекс тональности</h2>
            <p className="mt-1 text-xs text-pulse-muted">Распределение размеченных публикаций по всей базе.</p>
          </div>
          <span className="rounded bg-pulse-high px-2 py-1 font-mono text-[10px] text-pulse-primary">{sentimentTotal.toLocaleString("ru-RU")} размечено</span>
        </div>
        {loading ? (
          <div className="mt-5 rounded border border-dashed border-pulse-outline bg-pulse-low p-5 text-center text-sm text-pulse-muted">Загрузка тональности...</div>
        ) : sentimentTotal ? (
          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {SENTIMENT_ROWS.map(({ label, key, color }) => {
              const percentage = Math.round((sentimentCounts[key] / sentimentTotal) * 100);
              return (
                <div key={key} className="rounded border border-pulse-outline bg-pulse-low p-3">
                  <div className="flex justify-between font-mono text-xs"><span>{label}</span><strong>{percentage}%</strong></div>
                  <div className="mt-3 h-2 rounded-full bg-slate-200"><div className={`h-full rounded-full ${color}`} style={{ width: `${percentage}%` }} /></div>
                  <p className="mt-2 font-mono text-[10px] text-pulse-muted">{sentimentCounts[key].toLocaleString("ru-RU")} публикаций</p>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-5 rounded border border-dashed border-pulse-outline bg-pulse-low p-5 text-center text-sm text-pulse-muted">Данные тональности собираются. Запустите sentiment_analysis.py.</p>
        )}
      </section>
    </div>
  );
}


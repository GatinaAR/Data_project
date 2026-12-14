import { RefreshCw, ShieldCheck, TrendingUp } from "lucide-react";
import { ActivityChart } from "@/components/ActivityChart";
import { StatusBadge } from "@/components/StatusBadge";

interface ActivityPoint { label: string; count: number; }
interface TrendingEntity { label: string; percentage: number; }
type Sentiment = "Positive" | "Neutral" | "Negative";

interface DynamicInsightsPanelProps {
  activity: ActivityPoint[];
  trending: TrendingEntity[];
  sentimentCounts: Record<Sentiment, number>;
  sentimentTotal: number;
  onSync: () => void;
  syncing: boolean;
}

export function DynamicInsightsPanel({ activity, trending, sentimentCounts, sentimentTotal, onSync, syncing }: DynamicInsightsPanelProps) {
  const values = activity.map((item) => item.count);
  const labels = activity.map((item) => item.label);
  const sentimentRows: Array<[string, Sentiment, string]> = [["Положительная", "Positive", "bg-emerald-500"], ["Нейтральная", "Neutral", "bg-slate-400"], ["Отрицательная", "Negative", "bg-rose-500"]];

  return (
    <aside className="hidden w-72 shrink-0 space-y-3 overflow-y-auto border-l border-pulse-outline bg-white p-3 2xl:block" aria-label="Аналитические выводы">
      <div className="flex items-center justify-between gap-2"><h2 className="font-display text-sm font-bold text-pulse-ink">Аналитические выводы</h2><button type="button" onClick={onSync} disabled={syncing} className="inline-flex items-center gap-1 rounded border border-pulse-outline px-2 py-1 font-mono text-[9px] text-pulse-primary disabled:opacity-50"><RefreshCw className={`size-3 ${syncing ? "animate-spin" : ""}`} />Синхронно</button></div>
      <div className="rounded border border-pulse-outline bg-pulse-low p-2"><ActivityChart values={values} labels={labels} /></div>
      <div className="rounded border border-pulse-outline bg-pulse-low p-3"><div className="flex items-center justify-between"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-pulse-muted">Тональность</span><StatusBadge tone={sentimentTotal ? "green" : "blue"}>{sentimentTotal ? "реальные данные" : "Данные собираются"}</StatusBadge></div>{sentimentTotal ? <div className="mt-3 space-y-2">{sentimentRows.map(([label, key, color]) => { const percentage = Math.round((sentimentCounts[key] / sentimentTotal) * 100); return <div key={key}><div className="mb-1 flex justify-between font-mono text-[10px]"><span>{label}</span><strong>{percentage}%</strong></div><div className="h-1.5 rounded-full bg-slate-200"><div className={`h-full rounded-full ${color}`} style={{ width: `${percentage}%` }} /></div></div>; })}</div> : <p className="mt-3 text-xs leading-5 text-pulse-muted">В таблице articles пока нет размеченных записей sentiment.</p>}</div>
      <div className="rounded border border-pulse-outline bg-pulse-low p-3"><div className="mb-2 flex items-center justify-between"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-pulse-muted">Трендовые сущности</span><TrendingUp className="size-3.5 text-pulse-primary" /></div>{trending.length ? <div className="space-y-1.5">{trending.map((entity) => <div key={entity.label} className="flex items-center justify-between rounded border border-pulse-outline bg-white px-1.5 py-1.5 font-mono text-[10px]"><span className="font-semibold text-pulse-primary">{entity.label}</span><span className="text-pulse-emerald">{entity.percentage}%</span></div>)}</div> : <p className="text-xs text-pulse-muted">Недостаточно заголовков для анализа.</p>}</div>
      <div className="flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 p-3 font-mono text-[10px] text-pulse-emerald"><ShieldCheck className="size-3.5" /> Канал данных подключён</div>
    </aside>
  );
}

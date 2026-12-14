import { Bookmark, ExternalLink, MessageSquareQuote } from "lucide-react";
import type { NewsArticle } from "@/types/news";
import { StatusBadge, categoryTone } from "@/components/StatusBadge";

interface ArticleFeedProps {
  articles: NewsArticle[];
  loading?: boolean;
  emptyMessage?: string;
}

function formatTime(value: string | null) {
  if (!value) return "время не указано";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "время не указано" : new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(date);
}

export function ArticleFeed({ articles, loading = false, emptyMessage = "Пока нет новостей" }: ArticleFeedProps) {
  return (
    <section className="min-w-0" aria-labelledby="feed-heading">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><div className="flex items-center gap-2"><h2 id="feed-heading" className="font-display text-base font-bold text-pulse-ink">Все публикации</h2><span className="rounded bg-pulse-high px-1.5 py-0.5 font-mono text-[9px] font-semibold text-pulse-primary">{articles.length.toLocaleString("ru-RU")}</span></div><div className="flex items-center gap-2"><span className="size-1.5 rounded-full bg-pulse-emerald" /><span className="font-mono text-[10px] text-pulse-muted">Обновлено 12 с назад</span><select aria-label="Сортировка публикаций" className="rounded border border-pulse-outline bg-white px-2 py-1 font-mono text-[10px] text-pulse-ink"><option>Сначала новые</option><option>По охвату</option></select></div></div>
      <div className="mb-3 flex flex-wrap gap-1.5 border-b border-pulse-outline pb-3"><button type="button" className="rounded bg-pulse-primary px-2 py-1 font-mono text-[10px] font-semibold text-white">Все публикации</button><button type="button" className="rounded border border-pulse-outline bg-white px-2 py-1 font-mono text-[10px] text-pulse-muted">Срочные <span className="text-pulse-rose">14</span></button><button type="button" className="rounded border border-pulse-outline bg-white px-2 py-1 font-mono text-[10px] text-pulse-muted">Рыночный эффект <span className="text-pulse-primary">86</span></button></div>
      {loading ? <div className="space-y-3" aria-label="Загрузка новостей">{[1, 2, 3].map((item) => <div key={item} className="h-32 animate-pulse rounded border border-pulse-outline bg-white" />)}</div> : articles.length ? <div className="space-y-3">{articles.map((article, index) => <article key={article.id} className={`group rounded border bg-white p-3 shadow-surgical transition hover:border-pulse-primary ${index === 0 ? "border-l-[3px] border-l-pulse-primary" : "border-pulse-outline"}`}><div className="flex flex-wrap items-center gap-x-2 gap-y-1"><StatusBadge tone={index === 0 ? "rose" : categoryTone(article.category)}>{index === 0 ? "Срочно" : article.category}</StatusBadge><span className="font-semibold text-pulse-ink">{article.source}</span><span className="font-mono text-[10px] text-pulse-muted">· {formatTime(article.publishedAt)} назад</span></div><a href={article.url || undefined} target="_blank" rel="noopener noreferrer" className="mt-2 block font-display text-[15px] font-bold leading-5 text-pulse-ink group-hover:text-pulse-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pulse-primary">{article.title}</a>{article.summary && <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-pulse-muted">{article.summary}</p>}<div className="mt-3 flex flex-wrap items-center gap-3 border-t border-pulse-low pt-2 font-mono text-[10px] text-pulse-muted"><span className="inline-flex items-center gap-1"><MessageSquareQuote className="size-3" /> Реальная публикация</span><span className="ml-auto flex items-center gap-2"><button type="button" aria-label="Сохранить публикацию" className="rounded p-1 hover:bg-pulse-low"><Bookmark className="size-3.5" /></button>{article.url && <a href={article.url} target="_blank" rel="noopener noreferrer" aria-label="Открыть первоисточник" className="rounded p-1 hover:bg-pulse-low"><ExternalLink className="size-3.5" /></a>}</span></div></article>)}</div> : <div className="border border-dashed border-pulse-outline bg-white p-10 text-center"><p className="font-display text-sm font-bold text-pulse-ink">{emptyMessage}</p><p className="mt-1 text-xs text-pulse-muted">Измените фильтры или запустите парсер, чтобы загрузить публикации.</p></div>}
    </section>
  );
}

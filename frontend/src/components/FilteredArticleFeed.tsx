import { Bookmark, BookmarkCheck, ExternalLink } from "lucide-react";
import type { NewsArticle } from "@/types/news";
import { StatusBadge, categoryTone } from "@/components/StatusBadge";

interface FilteredArticleFeedProps {
  articles: NewsArticle[];
  totalCount: number;
  loading: boolean;
  emptyMessage: string;
  heading?: string;
  savedIds?: string[];
  onToggleSaved?: (article: NewsArticle) => void;
}

export function FilteredArticleFeed({ articles, totalCount, loading, emptyMessage, heading = "Все публикации", savedIds = [], onToggleSaved }: FilteredArticleFeedProps) {
  return <section className="min-w-0" aria-labelledby="feed-heading">
    <div className="mb-3 flex flex-wrap items-center gap-2"><h2 id="feed-heading" className="font-display text-base font-bold text-pulse-ink">{heading}</h2><span className="rounded bg-pulse-high px-1.5 py-0.5 font-mono text-[9px] font-semibold text-pulse-primary">{totalCount.toLocaleString("ru-RU")}</span><span className="font-mono text-[10px] text-pulse-muted">Показано {Math.min(articles.length, totalCount).toLocaleString("ru-RU")} из {totalCount.toLocaleString("ru-RU")}</span></div>
    {loading ? <div className="space-y-3" aria-label="Загрузка новостей">{[1, 2, 3].map((item) => <div key={item} className="h-32 animate-pulse rounded border border-pulse-outline bg-white" />)}</div> : articles.length ? <div className="space-y-3">{articles.map((article, index) => { const saved = savedIds.includes(article.id); return <article key={article.id} className="group rounded border border-pulse-outline bg-white p-3 shadow-surgical transition hover:border-pulse-primary"><div className="flex flex-wrap items-center gap-2"><StatusBadge tone={index === 0 ? "rose" : categoryTone(article.category)}>{article.category}</StatusBadge>{article.subcategory && <StatusBadge tone="slate">{article.subcategory}</StatusBadge>}<span className="font-semibold text-pulse-ink">{article.source}</span><time className="font-mono text-[10px] text-pulse-muted" dateTime={article.publishedAt ?? undefined}>{article.publishedAt ? new Intl.DateTimeFormat("ru-RU", { dateStyle: "short", timeStyle: "short" }).format(new Date(article.publishedAt)) : "Дата не указана"}</time>{onToggleSaved && <button type="button" onClick={() => onToggleSaved(article)} aria-label={saved ? "Удалить из сохраненных" : "Сохранить новость"} aria-pressed={saved} className={`ml-auto inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10px] transition ${saved ? "border-pulse-primary bg-pulse-high text-pulse-primary" : "border-pulse-outline text-pulse-muted hover:border-pulse-primary hover:text-pulse-primary"}`}>{saved ? <BookmarkCheck className="size-3.5" /> : <Bookmark className="size-3.5" />}{saved ? "Сохранено" : "Сохранить"}</button>}</div><a href={article.url || undefined} target="_blank" rel="noopener noreferrer" className="mt-2 block font-display text-[15px] font-bold leading-5 text-pulse-ink group-hover:text-pulse-primary">{article.title}</a>{article.summary && <p className="mt-1.5 line-clamp-2 text-xs leading-5 text-pulse-muted">{article.summary}</p>}{article.url && <a href={article.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1 font-mono text-[10px] text-pulse-primary">Открыть источник <ExternalLink className="size-3" /></a>}</article>; })}</div> : <div className="border border-dashed border-pulse-outline bg-white p-10 text-center"><p className="font-display text-sm font-bold text-pulse-ink">{emptyMessage}</p><p className="mt-1 text-xs text-pulse-muted">Измените фильтры или запустите парсер.</p></div>}
  </section>;
}

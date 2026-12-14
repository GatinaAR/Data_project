export const NEWS_CATEGORIES = [
  "Политика",
  "Экономика",
  "Спорт",
  "Происшествия",
  "Общество",
  "Технологии",
  "Культура",
  "Наука",
  "Здоровье",
  "Другое",
] as const;

export type NewsCategory = (typeof NEWS_CATEGORIES)[number];
export type CategoryFilter = "Все новости" | NewsCategory;
export type PeriodKey = "Все" | "1ч" | "6ч" | "24ч" | "7д" | "30д";

export interface NewsArticle {
  id: string;
  title: string;
  source: string;
  publishedAt: string | null;
  category: NewsCategory;
  subcategory?: string | null;
  summary: string;
  url: string;
}

export type CategoryCounts = Record<CategoryFilter, number>;

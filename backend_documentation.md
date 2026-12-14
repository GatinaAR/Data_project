# Backend-документация «Медиа-Пульс»

**Статус:** техническая документация MVP  
**Пайплайн:** RSS → нормализация → SQLite (прототип) / Supabase (целевая БД) → категоризация с помощью ИИ → Next.js  
**Основной миграционный скрипт:** `migrate_to_supabase.py`  
**Целевая аудитория:** аналитики, журналисты, исследователи, медиа-менеджеры

## 1. Архитектура БД

SQLite используется как локальное хранилище прототипа. Скрипт `migrate_to_supabase.py` читает таблицу `articles`, преобразует записи в публичную схему Supabase и отправляет их через REST-интерфейс PostgREST пакетами по 100 строк. В целевой архитектуре Supabase выполняет роль управляемой PostgreSQL-базы, сервиса авторизации и точки доступа для серверной части Next.js.

Логическая модель состоит из источников, публикаций, категорий, результатов категоризации, пользователей, режимов мониторинга и журналов сбора. В текущем миграционном коде подтверждена фактическая передача полей `source`, `title`, `link`, `published_date`, `category` в таблицу `articles`. Остальные сущности относятся к целевой схеме MVP и требуют отдельной SQL-миграции перед использованием.

### 1.1. Поток данных

1. Планировщик или ручной запуск получает элементы из RSS-источников.
2. Нормализатор приводит заголовок, ссылку, дату и категорию к единому виду.
3. SQLite сохраняет прототипные записи в таблице `articles`.
4. `migrate_to_supabase.py` читает SQLite постранично, получает существующие ссылки и отправляет только новые записи пакетами.
5. Supabase предоставляет PostgreSQL-хранилище и REST-доступ.
6. Фоновая задача категоризации обрабатывает записи со статусом ожидания.
7. Next.js запрашивает ленту, фильтры и агрегаты через серверные маршруты или Supabase-клиент с публичным ключом.

### 1.2. ER-диаграмма

```mermaid
erDiagram
    PROFILES ||--o{ MONITORS : "создаёт"
    SOURCES ||--o{ ARTICLES : "поставляет"
    SOURCES ||--o{ INGESTION_RUNS : "имеет запуски"
    ARTICLES ||--o{ CLASSIFICATIONS : "получает"
    CATEGORIES ||--o{ CLASSIFICATIONS : "описывает"
    MONITORS }o--o{ SOURCES : "выбирает"
    MONITORS }o--o{ CATEGORIES : "фильтрует"

    PROFILES {
        uuid id PK
        text display_name
        text role
        timestamptz created_at
    }
    SOURCES {
        uuid id PK
        text name
        text feed_url UK
        boolean is_active
        timestamptz last_success_at
    }
    ARTICLES {
        bigint id PK
        uuid source_id FK
        text source
        text title
        text link UK
        timestamptz published_date
        text category
        timestamptz created_at
    }
    CATEGORIES {
        uuid id PK
        text name UK
        text description
        boolean is_active
    }
    CLASSIFICATIONS {
        bigint id PK
        bigint article_id FK
        uuid category_id FK
        numeric confidence
        text status
        text model_version
    }
    MONITORS {
        uuid id PK
        uuid owner_id FK
        text name
        date period_from
        date period_to
    }
    INGESTION_RUNS {
        bigint id PK
        uuid source_id FK
        text status
        integer fetched_count
        integer inserted_count
        timestamptz started_at
    }
```

`SOURCES`–`ARTICLES` имеет кардинальность один-ко-многим: один источник поставляет много публикаций. `ARTICLES`–`CLASSIFICATIONS` также один-ко-многим, потому что повторная категоризация сохраняется отдельной версией. `MONITORS`–`SOURCES` и `MONITORS`–`CATEGORIES` являются связями многие-ко-многим через промежуточные таблицы. В прототипе SQLite используется упрощённая связь через текстовое поле `source`; перед промышленной эксплуатацией требуется миграция к `source_id`.

## 2. Схема таблиц

### 2.1. Таблица `sources`

**Назначение:** реестр RSS-источников и состояние их синхронизации.

| Поле | Тип PostgreSQL | Ограничения | Описание |
|---|---|---|---|
| `id` | `uuid` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Идентификатор источника |
| `name` | `text` | `NOT NULL`, длина 1–200 | Отображаемое название |
| `feed_url` | `text` | `NOT NULL`, `UNIQUE` | Адрес RSS-ленты |
| `is_active` | `boolean` | `NOT NULL`, `DEFAULT true` | Участвует ли источник в сборе |
| `last_success_at` | `timestamptz` | nullable | Время последнего успешного сбора |
| `last_error` | `text` | nullable | Безопасное описание последней ошибки |
| `created_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Время добавления |

**Индексы:** уникальный индекс `sources_feed_url_key`; частичный индекс по `is_active` для планировщика.  
**Внешние ключи:** отсутствуют.

### 2.2. Таблица `articles`

**Назначение:** нормализованные публикации из SQLite и Supabase.

| Поле | Тип PostgreSQL | Ограничения | Описание |
|---|---|---|---|
| `id` | `bigint` | `PRIMARY KEY`, identity | Идентификатор публикации |
| `source_id` | `uuid` | `REFERENCES sources(id)`, nullable на этапе обратной совместимости | Связь с реестром источников |
| `source` | `text` | `NOT NULL` | Название источника, фактически используется миграцией |
| `title` | `text` | `NOT NULL` | Заголовок публикации |
| `link` | `text` | `NOT NULL`, `UNIQUE` | Уникальная ссылка на первоисточник |
| `published_date` | `timestamptz` | nullable | Дата публикации в UTC |
| `category` | `text` | nullable | Категория в совместимом формате прототипа |
| `status` | `text` | `DEFAULT 'pending'`, проверка значений | Статус обработки |
| `created_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Время загрузки в БД |

**Индексы:** уникальный индекс по `link`; составной индекс `(published_date DESC, id DESC)` для ленты; индексы по `source_id` и `category`; полнотекстовый индекс добавляется после выбора поискового механизма.  
**Внешние ключи:** `source_id → sources.id` с `ON DELETE SET NULL`.

### 2.3. Таблица `categories`

**Назначение:** справочник допустимых категорий.

| Поле | Тип PostgreSQL | Ограничения | Описание |
|---|---|---|---|
| `id` | `uuid` | `PRIMARY KEY`, `DEFAULT gen_random_uuid()` | Идентификатор категории |
| `name` | `text` | `NOT NULL`, `UNIQUE` | Код и название категории |
| `description` | `text` | `NOT NULL` | Пояснение для модели и интерфейса |
| `is_active` | `boolean` | `NOT NULL`, `DEFAULT true` | Доступна ли категория для новых записей |
| `created_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Время создания |

**Индексы:** уникальный индекс по `name`; индекс по `is_active`.  
**Внешние ключи:** отсутствуют.

### 2.4. Таблица `classifications`

**Назначение:** история ответов модели ИИ и ручных исправлений.

| Поле | Тип PostgreSQL | Ограничения | Описание |
|---|---|---|---|
| `id` | `bigint` | `PRIMARY KEY`, identity | Версия результата |
| `article_id` | `bigint` | `NOT NULL`, `REFERENCES articles(id)` | Публикация |
| `category_id` | `uuid` | `REFERENCES categories(id)` | Предложенная категория |
| `confidence` | `numeric(5,4)` | `CHECK (confidence BETWEEN 0 AND 1)` | Уверенность модели |
| `status` | `text` | `CHECK` для `pending/success/failed/manual_review` | Состояние обработки |
| `model_version` | `text` | nullable | Версия модели или промпта |
| `error_code` | `text` | nullable | Нормализованный код ошибки |
| `created_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Время результата |

**Индексы:** `(article_id, created_at DESC)`; частичный индекс по `status` для очереди повторной обработки.  
**Внешние ключи:** `article_id → articles.id` с `ON DELETE CASCADE`; `category_id → categories.id` с `ON DELETE SET NULL`.

### 2.5. Таблица `profiles`

**Назначение:** прикладной профиль пользователя, связанный с Supabase Auth.

| Поле | Тип PostgreSQL | Ограничения | Описание |
|---|---|---|---|
| `id` | `uuid` | `PRIMARY KEY`, `REFERENCES auth.users(id)` | Идентификатор пользователя |
| `display_name` | `text` | длина 1–120 | Отображаемое имя |
| `role` | `text` | `CHECK` для `analyst/journalist/researcher/manager/admin` | Роль в приложении |
| `created_at` | `timestamptz` | `NOT NULL`, `DEFAULT now()` | Время создания профиля |

**Индексы:** первичный ключ и индекс по `role`.  
**Внешние ключи:** `id → auth.users.id` с `ON DELETE CASCADE`.

### 2.6. Таблицы `monitors` и связующие таблицы

`monitors` хранит сохранённый режим мониторинга пользователя: `id uuid PRIMARY KEY`, `owner_id uuid NOT NULL`, `name text NOT NULL`, `period_from date`, `period_to date`, `created_at timestamptz`. Внешний ключ `owner_id → profiles.id` использует `ON DELETE CASCADE`; индекс строится по `(owner_id, created_at DESC)`.

`monitor_sources` содержит `monitor_id uuid`, `source_id uuid` и составной первичный ключ `(monitor_id, source_id)`. `monitor_categories` содержит `monitor_id uuid`, `category_id uuid` и составной первичный ключ `(monitor_id, category_id)`. Обе таблицы имеют внешние ключи с каскадным удалением.

### 2.7. Журнал `ingestion_runs`

`ingestion_runs` хранит `id bigint`, `source_id uuid`, `status text`, `fetched_count integer`, `inserted_count integer`, `skipped_count integer`, `error_code text`, `started_at timestamptz`, `finished_at timestamptz`. `source_id` ссылается на `sources.id`; индекс `(source_id, started_at DESC)` ускоряет экран состояния источника.

## 3. Миграция в Supabase

### 3.1. Подготовка

1. Создать резервную копию SQLite-файла и проверить его размер:

```powershell
Copy-Item .\news.db .\backups\news-$(Get-Date -Format yyyyMMdd-HHmmss).db
sqlite3 .\news.db ".schema articles"
sqlite3 .\news.db "SELECT COUNT(*) FROM articles;"
```

2. Проверить структуру и дубликаты до переноса:

```sql
SELECT COUNT(*) AS total_articles FROM articles;
SELECT COUNT(DISTINCT link) AS unique_links FROM articles WHERE link IS NOT NULL;
SELECT link, COUNT(*) AS duplicates
FROM articles
WHERE link IS NOT NULL
GROUP BY link
HAVING COUNT(*) > 1;
```

3. Скопировать `.env.example` в локальный `.env` и заполнить адрес проекта и секретный ключ. Файл `.env` не добавляется в Git.

### 3.2. Настройка проекта Supabase

В панели Supabase создать проект, открыть SQL Editor и выполнить SQL-заготовку целевой таблицы `articles`. В репозитории готовая SQL-миграция схемы не найдена, поэтому перед запуском переноса требуется подтвердить имена колонок и ограничения:

```sql
create table if not exists public.articles (
  id bigint generated by default as identity primary key,
  source text not null,
  title text not null,
  link text not null unique,
  published_date timestamptz,
  category text,
  created_at timestamptz not null default now()
);

create index if not exists articles_published_date_idx
  on public.articles (published_date desc, id desc);

create index if not exists articles_category_idx
  on public.articles (category);
```

Для целевого многопользовательского режима после первичной проверки добавляются `profiles`, `sources`, `categories`, `classifications`, `monitors` и RLS-политики из раздела безопасности. Простая таблица выше соответствует полям, которые отправляет текущий скрипт миграции.

### 3.3. Запуск `migrate_to_supabase.py`

Из корня проекта:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python .\migrate_to_supabase.py
```

Необходимые переменные:

```dotenv
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
```

Скрипт нормализует адрес проекта до `.../rest/v1`, загружает существующие ссылки страницами по 1000 записей, читает SQLite и отправляет новые статьи пакетами по 100 записей. Таймаут сетевого запроса задан как `(10, 60)` секунд. Ожидаемый итоговый вывод содержит общее число локальных записей, число перенесённых и пропущенных.

Ключевой фрагмент текущей реализации:

```python
rest_url = get_supabase_rest_url(supabase_url)
total, inserted, skipped = migrate_articles(
    SQLITE_PATH,
    rest_url,
    service_key,
)
print(
    f"Перенос завершён. Всего локальных записей: {total}; "
    f"новых перенесено: {inserted}; пропущено: {skipped}."
)
```

### 3.4. Проверка после миграции

Сравнить количества и контрольные ссылки:

```sql
SELECT COUNT(*) AS supabase_total FROM public.articles;
SELECT COUNT(DISTINCT link) AS supabase_unique_links FROM public.articles;
SELECT MIN(published_date), MAX(published_date) FROM public.articles;
SELECT category, COUNT(*)
FROM public.articles
GROUP BY category
ORDER BY COUNT(*) DESC;
```

Проверить REST-запросом:

```powershell
$headers = @{
  apikey = $env:SUPABASE_SERVICE_KEY
  Authorization = "Bearer $env:SUPABASE_SERVICE_KEY"
}
Invoke-RestMethod `
  -Uri "$env:SUPABASE_URL/rest/v1/articles?select=id,link,title&limit=5" `
  -Headers $headers
```

Критерий успешной миграции: все записи с корректной ссылкой перенесены или обоснованно пропущены как дубликаты; число уникальных ссылок в Supabase совпадает с контрольным числом SQLite; обязательные поля не содержат неожиданных `NULL`.

### 3.5. Откат

Миграция идемпотентна по полю `link`: повторный запуск не создаёт дубликаты. Для удаления только данных тестового переноса использовать отдельную транзакцию и заранее зафиксированный диапазон `created_at`:

```sql
begin;
delete from public.articles
where created_at >= timestamp with time zone '2026-11-16 00:00:00+00';
-- Проверить количество удаляемых строк:
-- select count(*) from public.articles where ...;
commit;
```

Перед удалением в продуктивном проекте сделать резервную копию. Откат структуры выполняется обратной миграцией, а не удалением таблицы вручную. SQLite остаётся исходной копией до завершения проверки.

## 4. API

Защищённые маршруты используют сессию Supabase Auth. Списки поддерживают `page`, `limit`, `from`, `to`, `source_id`, `category`, `query` и `sort`. Максимальный `limit` равен 100.

| Метод | Путь | Назначение | Параметры | Тело запроса | Ответ | Коды ошибок |
|---|---|---|---|---|---|---|
| GET | `/api/articles` | Лента публикаций | `page`, `limit`, фильтры | Нет | `items`, `total`, `page` | 401, 422, 500 |
| GET | `/api/articles/{id}` | Одна публикация | `id` в пути | Нет | Объект публикации | 401, 404, 500 |
| POST | `/api/articles/{id}/reclassify` | Повторить категоризацию | `id` | `{ "reason": "manual" }` | Идентификатор задания | 401, 403, 404, 429 |
| GET | `/api/sources` | Список источников | `active`, `page` | Нет | Массив источников | 401, 500 |
| POST | `/api/sources` | Добавить источник | Нет | `{ "name", "feed_url" }` | Созданный источник | 401, 409, 422 |
| PATCH | `/api/sources/{id}` | Изменить источник | `id` | Изменяемые поля | Обновлённый источник | 401, 403, 404, 422 |
| DELETE | `/api/sources/{id}` | Отключить источник | `id` | Нет | 204 без тела | 401, 403, 404 |
| POST | `/api/ingestion/run` | Запустить сбор | `source_id` | `{ "source_ids": [] }` | `run_id`, `status` | 401, 422, 429, 500 |
| GET | `/api/ingestion/runs` | История сборов | `source_id`, `from`, `to` | Нет | Массив запусков | 401, 422, 500 |
| GET | `/api/categories` | Справочник категорий | `active` | Нет | Массив категорий | 401, 500 |
| GET | `/api/analytics/summary` | KPI дашборда | Период и фильтры | Нет | Количество публикаций и источников | 401, 422, 500 |
| GET | `/api/analytics/activity` | Динамика публикаций | `from`, `to`, `interval` | Нет | Ряд `{ timestamp, count }` | 401, 422, 500 |
| GET | `/api/analytics/categories` | Распределение категорий | Период и фильтры | Нет | Категория, количество, доля | 401, 422, 500 |
| GET | `/api/monitors` | Режимы пользователя | Нет | Нет | Массив режимов | 401, 500 |
| POST | `/api/monitors` | Создать режим | Нет | Название, источники, категории, период | Созданный режим | 401, 422 |
| PATCH | `/api/monitors/{id}` | Изменить режим | `id` | Изменяемые поля | Обновлённый режим | 401, 403, 404, 422 |
| DELETE | `/api/monitors/{id}` | Удалить режим | `id` | Нет | 204 без тела | 401, 403, 404 |
| POST | `/api/exports` | Создать экспорт | Формат и фильтры | `{ "format": "csv", "filters": {} }` | `export_id`, `status` | 401, 422, 429, 500 |
| GET | `/api/exports/{id}` | Скачать результат | `id` | Нет | Файл или статус готовности | 401, 403, 404, 410 |

Пример фильтрации через PostgREST:

```http
GET /rest/v1/articles?select=id,title,source,published_date,category&category=eq.Technology&order=published_date.desc&limit=50
apikey: <anon-or-service-key>
Authorization: Bearer <access-token>
```

Сервисный ключ используется только на сервере и в миграционном скрипте. Клиент Next.js использует `NEXT_PUBLIC_SUPABASE_URL` и `NEXT_PUBLIC_SUPABASE_ANON_KEY`; эти значения не заменяют серверную проверку прав.

## 5. Безопасность

### 5.1. Аутентификация и роли

Supabase Auth идентифицирует пользователя через сессию. Таблица `profiles` хранит прикладную роль: `analyst`, `journalist`, `researcher`, `manager`, `admin`. Пользователь видит собственные режимы мониторинга. Чтение общей ленты разрешается авторизованным ролям, а изменение источников и запуск фоновых задач разрешается пользователю с ролью `admin` или серверному процессу.

### 5.2. RLS-политики

RLS включается на каждой таблице, которая доступна через публичный клиент:

```sql
alter table public.articles enable row level security;
alter table public.monitors enable row level security;

create policy "authenticated users read articles"
on public.articles for select
to authenticated
using (true);

create policy "owners manage monitors"
on public.monitors for all
to authenticated
using (owner_id = auth.uid())
with check (owner_id = auth.uid());
```

Политика с `using (true)` для публикаций применяется только при принятой модели общей внутренней ленты. Если публикации разделяются по рабочим областям, вместо неё используется проверка владельца или участника рабочей области. `SUPABASE_SERVICE_KEY` не передаётся в браузер и обходит RLS только в доверенном серверном процессе миграции.

### 5.3. Защита данных

- секреты хранятся в переменных окружения и не попадают в Git;
- адреса, ключи и токены удаляются из сообщений об ошибках;
- входные адреса RSS проверяются по схеме и ограничиваются HTTPS;
- размер страницы API ограничивается 100 записями;
- экспорт проверяет права пользователя перед созданием одноразовой ссылки;
- операции миграции записываются в журнал без содержимого ключей.

## 6. Производительность

Для ленты используется индекс по `published_date DESC`, а для фильтров — индексы по `category`, `source_id` и составные индексы по наиболее частым условиям. Запросы используют серверную пагинацию и `limit <= 100`; загрузка всей таблицы в браузер запрещена. Поиск по заголовку и описанию переводится на PostgreSQL full-text search после подтверждения набора языков.

Миграция использует `BATCH_SIZE = 100` и получает существующие ссылки страницами по 1000 записей. Это уменьшает количество REST-запросов, но требует контроля памяти: текущая версия сначала читает все строки SQLite в список. Для базы более 1 000 000 записей следующий этап — чтение курсором или порциями.

Пример запроса с ограничением и сортировкой:

```sql
select id, title, source, published_date, category
from public.articles
where published_date >= $1
  and published_date < $2
  and ($3 is null or category = $3)
order by published_date desc nulls last, id desc
limit least($4, 100)
offset $5;
```

Целевые показатели MVP: p95 ответа списка публикаций до 1 секунды на 100 000 записей, p95 дашборда до 2 секунд, не более 30 запросов в секунду в течение 10 минут и не более 1% ответов 5xx.

## 7. Развёртывание

### 7.1. Окружения

| Окружение | База | Назначение | Источники секретов |
|---|---|---|---|
| Локальное | SQLite | Разработка мигратора и интерфейса | `.env`, не коммитится |
| Тестовое | отдельный проект Supabase | Интеграционные тесты и приёмка | секреты CI или менеджер секретов |
| Продуктивное | отдельный проект Supabase | Рабочая база | секреты хостинга и CI |

### 7.2. Переменные окружения

```dotenv
# Мигратор и серверная часть
SUPABASE_URL=https://project.supabase.co
SUPABASE_SERVICE_KEY=server-only-service-role-key

# Клиент Next.js
NEXT_PUBLIC_SUPABASE_URL=https://project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=public-anon-key
```

`SUPABASE_SERVICE_KEY` не начинается с `NEXT_PUBLIC_` и никогда не передаётся в клиентский пакет. Для каждого окружения используется отдельный проект и отдельная база.

### 7.3. Чек-лист развёртывания

- [ ] Создан проект Supabase нужного окружения.
- [ ] Выполнены SQL-миграции и включены RLS.
- [ ] Проверены уникальные индексы и внешние ключи.
- [ ] Переменные окружения добавлены в секретное хранилище.
- [ ] Выполнена резервная копия `news.db`.
- [ ] Запущен мигратор в тестовом окружении.
- [ ] Сверены количества и контрольные ссылки SQLite и Supabase.
- [ ] Проверены запросы ленты, аналитики, авторизации и экспорта.
- [ ] Сервисный ключ отсутствует в клиентском бандле и логах.
- [ ] Зафиксирован план отката и контакт ответственного.

## 8. Тестирование

### 8.1. Проверка миграции

До миграции фиксируются `COUNT(*)`, число уникальных ссылок, диапазон дат и распределение категорий в SQLite. После миграции те же запросы выполняются в Supabase. Отдельно проверяются: пустая база, некорректная ссылка, повторный запуск, сетевой таймаут, ответ 401/403, ответ 429 и частичный отказ одного пакета.

Пример проверки идемпотентности:

```powershell
python .\migrate_to_supabase.py
python .\migrate_to_supabase.py
# Во втором запуске все ранее перенесённые ссылки должны попасть в skipped.
```

### 8.2. Проверка API

- контрактные тесты проверяют метод, путь, обязательные поля и коды 2xx/4xx;
- интеграционные тесты создают тестовый источник, публикацию и режим мониторинга;
- негативные тесты проверяют 401, 403, 404, 409, 422 и 429;
- тесты фильтров сравнивают результат API с прямым SQL-запросом;
- тесты экспорта проверяют CSV, JSON, Unicode, пустую выборку и лимит 10 000 записей;
- нагрузочный тест выполняет 30 запросов в секунду десять минут и фиксирует p95/ошибки;
- ручная проверка выполняется в интерфейсе Next.js на списке из 50 публикаций.

### 8.3. Минимальный Python-тест преобразования

```python
def test_to_supabase_article_skips_empty_link():
    row = {
        "source": "Example",
        "title": "Test article",
        "link": "",
        "published_date": None,
        "category": "Technology",
    }

    assert to_supabase_article(row) is None
```

В фактическом проекте `sqlite3.Row` передаётся из базы; тестовый объект должен имитировать доступ по ключу или использовать фабрику строки. Если тестовая инфраструктура ещё не добавлена, этот блок является заготовкой.

## 9. Известные ограничения и TODO

- Текущий мигратор переносит только `articles`; перенос справочников источников, пользователей, режимов и истории категоризации требуется реализовать отдельно.
- В таблице прототипа используется текстовое поле `source`; переход на нормализованный `source_id` требует обратной совместимости и заполнения справочника.
- Существующая реализация загружает строки SQLite в память целиком; для больших баз требуется потоковое чтение.
- Дедупликация выполняется по ссылкам; публикации без корректной ссылки пропускаются.
- Схема категории в текущем скрипте представлена текстом, а не внешним ключом на `categories`.
- SQL-миграции Supabase и автоматические RLS-тесты отсутствуют в репозитории и должны быть добавлены до продуктивного запуска.
- Полнотекстовый поиск, очередь фоновых заданий и мониторинг расходов провайдера ИИ требуют отдельной реализации.
- Ротация ключей, резервное копирование и восстановление должны быть проверены на тестовом проекте Supabase.
- OpenAPI-описание маршрутов необходимо зафиксировать до подключения внешних потребителей API.

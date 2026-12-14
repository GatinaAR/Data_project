import logging
import os
import sqlite3
import time
from datetime import datetime
from pathlib import Path

import requests
from dotenv import load_dotenv


PROJECT_DIR = Path(__file__).resolve().parent
SQLITE_PATH = PROJECT_DIR / "news.db"
BATCH_SIZE = 250
MAX_RETRIES = 5
REQUEST_TIMEOUT = (10, 60)

logger = logging.getLogger("news_migration")


def get_supabase_rest_url(supabase_url: str) -> str:
    """Normalize a project URL or a REST URL to the PostgREST base URL."""
    normalized_url = supabase_url.rstrip("/")
    if normalized_url.endswith("/rest/v1"):
        return normalized_url
    return f"{normalized_url}/rest/v1"


def fetch_existing_links(
    session: requests.Session,
    rest_url: str,
    headers: dict[str, str],
) -> set[str]:
    """Fetch existing article links page by page to skip duplicates."""
    existing_links: set[str] = set()
    offset = 0

    while True:
        response = session.get(
            f"{rest_url}/articles",
            params={
                "select": "link",
                "order": "link.asc",
                "limit": EXISTING_LINKS_PAGE_SIZE,
                "offset": offset,
            },
            headers=headers,
            timeout=REQUEST_TIMEOUT,
        )
        response.raise_for_status()
        rows = response.json()
        if not isinstance(rows, list):
            raise ValueError("Supabase returned an unexpected response for article links")

        for row in rows:
            link = row.get("link")
            if isinstance(link, str) and link:
                existing_links.add(link)

        if len(rows) < EXISTING_LINKS_PAGE_SIZE:
            break
        offset += EXISTING_LINKS_PAGE_SIZE

    return existing_links


def to_supabase_article(row: sqlite3.Row) -> dict[str, str | None] | None:
    """Map one SQLite row to the public Supabase articles schema."""
    link = row["link"]
    if not isinstance(link, str) or not link.strip():
        return None

    published_date = row["published_date"]
    if isinstance(published_date, datetime):
        published_date = published_date.isoformat()
    elif published_date is not None:
        published_date = str(published_date)

    return {
        "source": str(row["source"] or ""),
        "title": str(row["title"] or ""),
        "link": link.strip(),
        "published_date": published_date,
        "category": row["category"],
    }


def migrate_articles(
    sqlite_path: Path,
    rest_url: str,
    service_key: str,
) -> tuple[int, int, int]:
    """Migrate SQLite articles to Supabase in batches; return totals."""
    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }

    connection = sqlite3.connect(sqlite_path)
    connection.row_factory = sqlite3.Row
    try:
        rows = connection.execute(
            """
            SELECT id, source, title, link, published_date, category
            FROM articles
            ORDER BY id
            """
        ).fetchall()
    finally:
        connection.close()

    total = len(rows)
    inserted = 0
    skipped = 0
    if total == 0:
        print("Локальная таблица articles пуста.")
        return total, inserted, skipped

    with requests.Session() as session:
        existing_links = fetch_existing_links(session, rest_url, headers)

        for offset in range(0, total, BATCH_SIZE):
            source_batch = rows[offset : offset + BATCH_SIZE]
            payload = []
            skipped_in_batch = 0

            for row in source_batch:
                article = to_supabase_article(row)
                if article is None:
                    logger.warning("Пропущена запись без корректной ссылки (SQLite id=%s)", row["id"])
                    skipped_in_batch += 1
                    continue
                if article["link"] in existing_links:
                    skipped_in_batch += 1
                    continue
                payload.append(article)

            if payload:
                response = session.post(
                    f"{rest_url}/articles",
                    params={"on_conflict": "link"},
                    headers={
                        **headers,
                        "Prefer": "resolution=merge-duplicates,return=minimal",
                    },
                    json=payload,
                    timeout=REQUEST_TIMEOUT,
                )
                response.raise_for_status()
                inserted += len(payload)
                existing_links.update(article["link"] for article in payload)

            skipped += skipped_in_batch
            processed = min(offset + len(source_batch), total)
            print(
                f"Обработано {processed} из {total}: "
                f"перенесено новых {inserted}, пропущено {skipped}"
            )

    return total, inserted, skipped


def post_batch(session: requests.Session, url: str, headers: dict[str, str], payload: list[dict]) -> None:
    """Upsert one batch, retrying rate limits and transient server errors."""
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            response = session.post(
                url,
                params={"on_conflict": "link"},
                headers={**headers, "Prefer": "resolution=merge-duplicates,return=minimal"},
                json=payload,
                timeout=REQUEST_TIMEOUT,
            )
            if response.status_code in {429, 500, 502, 503, 504} and attempt < MAX_RETRIES:
                delay = min(5 * (2 ** (attempt - 1)), 60)
                logger.warning("Supabase HTTP %s; retry %s/%s in %ss", response.status_code, attempt, MAX_RETRIES, delay)
                time.sleep(delay)
                continue
            response.raise_for_status()
            return
        except requests.RequestException:
            if attempt >= MAX_RETRIES:
                raise
            delay = min(5 * (2 ** (attempt - 1)), 60)
            logger.warning("Supabase request failed; retry %s/%s in %ss", attempt, MAX_RETRIES, delay)
            time.sleep(delay)


def read_unique_articles(sqlite_path: Path) -> tuple[int, list[dict[str, str | None]], int, int]:
    """Read all rows and collapse invalid/duplicate links before upsert."""
    connection = sqlite3.connect(sqlite_path)
    connection.row_factory = sqlite3.Row
    try:
        rows = connection.execute(
            "SELECT id, source, title, link, published_date, category FROM articles ORDER BY id"
        ).fetchall()
    finally:
        connection.close()

    unique_by_link: dict[str, dict[str, str | None]] = {}
    invalid = 0
    duplicates = 0
    for row in rows:
        article = to_supabase_article(row)
        if article is None:
            invalid += 1
            continue
        link = article["link"]
        if link in unique_by_link:
            duplicates += 1
        unique_by_link[link] = article
    return len(rows), list(unique_by_link.values()), invalid, duplicates


def migrate_articles(
    sqlite_path: Path,
    rest_url: str,
    service_key: str,
) -> tuple[int, int, int, int]:
    """Upsert every valid unique SQLite article in batches; return totals."""
    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    total, articles, invalid, duplicates = read_unique_articles(sqlite_path)
    with requests.Session() as session:
        for offset in range(0, len(articles), BATCH_SIZE):
            batch = articles[offset : offset + BATCH_SIZE]
            post_batch(session, f"{rest_url}/articles", headers, batch)
            processed = min(offset + len(batch), len(articles))
            print(f"Upserted {processed}/{len(articles)} valid unique articles")
    return total, len(articles), invalid, duplicates


def main() -> int:
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
    )
    load_dotenv(dotenv_path=PROJECT_DIR / ".env")

    supabase_url = os.getenv("SUPABASE_URL", "").strip()
    service_key = os.getenv("SUPABASE_SERVICE_KEY", "").strip()
    if not supabase_url or not service_key:
        logger.error("Задайте SUPABASE_URL и SUPABASE_SERVICE_KEY в локальном .env")
        return 1
    if not SQLITE_PATH.is_file():
        logger.error("Локальная база не найдена: %s", SQLITE_PATH)
        return 1

    rest_url = get_supabase_rest_url(supabase_url)
    try:
        total, upserted, invalid, duplicates = migrate_articles(SQLITE_PATH, rest_url, service_key)
    except (requests.RequestException, sqlite3.Error, ValueError) as error:
        logger.error("Перенос не завершён: %s", error)
        return 1

    print(
        f"Перенос завершён. Всего локальных записей: {total}; "
        f"upserted: {upserted}; invalid links: {invalid}; duplicate local links: {duplicates}."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

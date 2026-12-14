import argparse
import logging
import os
import re
import sys
from pathlib import Path

import requests
from dotenv import load_dotenv


PROJECT_DIR = Path(__file__).resolve().parent
BATCH_SIZE = 1000
PATCH_CHUNK_SIZE = 100
logger = logging.getLogger("sentiment_analysis")

NEGATIVE_WORDS = {
    "трагедия", "трагедии", "авария", "аварии", "катастрофа", "катастрофы",
    "падение", "падения", "снижение", "снижения", "штраф", "штрафы",
    "война", "войны", "конфликт", "конфликты", "угроза", "угрозы",
    "кризис", "кризисы", "смерть", "смерти", "убийство", "убийства",
    "плохой", "плохая", "плохое", "плохие", "погиб", "погибли",
    "погибший", "пострадал", "пострадали", "обрушение", "взрыв",
    "санкции", "санкций", "дефицит", "банкротство", "протест", "протесты",
    "арест", "аресты", "пожар", "пожары", "инфляция", "убыток", "убытки",
    "запрет", "запреты", "ограничение", "ограничения",
}
POSITIVE_WORDS = {
    "успех", "успехи", "рост", "роста", "рекорд", "рекорды", "победа",
    "победы", "развитие", "развития", "инвестиции", "инвестиций", "помощь",
    "улучшение", "улучшения", "открытие", "открытия", "достижение",
    "достижения", "хороший", "хорошая", "хорошее", "хорошие", "прибыль",
    "создали", "запустили", "поддержка", "прирост", "выручка", "стартап",
    "награда", "награды", "премия", "премии", "субсидия", "субсидии",
    "восстановление", "строительство", "запуск", "соглашение", "соглашения",
    "сотрудничество",
}


def configure_logging() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
        handlers=[logging.FileHandler(PROJECT_DIR / "sentiment_analysis.log", encoding="utf-8"), logging.StreamHandler()],
        force=True,
    )


def rest_url(value: str) -> str:
    value = value.rstrip("/")
    return value if value.endswith("/rest/v1") else f"{value}/rest/v1"


def classify_sentiment(title: str) -> str:
    """Classify a headline using local Russian keyword matching."""
    words = re.findall(r"[a-zа-яё-]+", (title or "").casefold())
    positive_score = sum(word in POSITIVE_WORDS for word in words)
    negative_score = sum(word in NEGATIVE_WORDS for word in words)
    if positive_score > negative_score:
        return "Positive"
    if negative_score > positive_score:
        return "Negative"
    return "Neutral"


def fetch_pending(session: requests.Session, url: str, headers: dict[str, str], batch_size: int) -> list[dict]:
    common_params = {"select": "id,title,sentiment", "order": "id.asc", "limit": batch_size}
    pending: list[dict] = []
    for filter_value in ("is.null", "eq."):
        response = session.get(
            url + "/articles",
            params={**common_params, "sentiment": filter_value, "limit": batch_size - len(pending)},
            headers=headers,
            timeout=30,
        )
        if response.status_code in {400, 404} and "sentiment" in response.text.lower():
            raise RuntimeError(
                "Supabase does not expose articles.sentiment. "
                "Run NOTIFY pgrst, 'reload schema' in Supabase SQL Editor and verify public.articles."
            )
        response.raise_for_status()
        pending.extend(response.json())
        if len(pending) >= batch_size:
            break
    return pending[:batch_size]


def update_sentiment_batch(session: requests.Session, url: str, headers: dict[str, str], rows: list[dict]) -> int:
    grouped: dict[str, list[str]] = {"Positive": [], "Neutral": [], "Negative": []}
    for row in rows:
        grouped[classify_sentiment(str(row.get("title") or ""))].append(str(row["id"]))

    updated = 0
    for sentiment, ids in grouped.items():
        for start in range(0, len(ids), PATCH_CHUNK_SIZE):
            chunk = ids[start : start + PATCH_CHUNK_SIZE]
            response = session.patch(
                url + "/articles",
                params={"id": f"in.({','.join(chunk)})"},
                headers={**headers, "Content-Type": "application/json", "Prefer": "return=minimal"},
                json={"sentiment": sentiment},
                timeout=60,
            )
            response.raise_for_status()
            updated += len(chunk)
    return updated


def verify_sentiment_column(session: requests.Session, url: str, headers: dict[str, str]) -> None:
    """Probe PostgREST's schema cache before requesting pending rows."""
    response = session.get(
        url + "/articles",
        params={"select": "sentiment", "limit": 1},
        headers=headers,
        timeout=30,
    )
    if response.status_code in {400, 404} and "sentiment" in response.text.lower():
        raise RuntimeError(
            "Supabase does not expose articles.sentiment to PostgREST. "
            "Run NOTIFY pgrst, 'reload schema' in Supabase SQL Editor and verify the column is in public.articles."
        )
    response.raise_for_status()
    logger.info("Supabase schema check passed: articles.sentiment is visible")


def main() -> int:
    parser = argparse.ArgumentParser(description="Classify Supabase article sentiment with local keyword dictionaries.")
    parser.add_argument("--batch-size", type=int, default=BATCH_SIZE, help="Number of articles per batch, max 1000")
    args = parser.parse_args()
    if not 1 <= args.batch_size <= 1000:
        parser.error("--batch-size must be between 1 and 1000")

    configure_logging()
    load_dotenv(PROJECT_DIR / ".env")
    supabase_key = os.getenv("SUPABASE_SERVICE_KEY", "").strip()
    supabase_url = os.getenv("SUPABASE_URL", "").strip()
    if not supabase_key or not supabase_url:
        logger.error("SUPABASE_URL and SUPABASE_SERVICE_KEY are required")
        return 1

    url = rest_url(supabase_url)
    headers = {"apikey": supabase_key, "Authorization": f"Bearer {supabase_key}"}
    processed = 0
    updated = 0
    with requests.Session() as session:
        try:
            verify_sentiment_column(session, url, headers)
            while True:
                rows = fetch_pending(session, url, headers, args.batch_size)
                if not rows:
                    break
                batch_updated = update_sentiment_batch(session, url, headers, rows)
                processed += len(rows)
                updated += batch_updated
                logger.info("Обработано %s новостей, обновлено %s", processed, updated)
                if len(rows) < args.batch_size:
                    break
        except (requests.RequestException, RuntimeError, KeyError) as error:
            logger.error("Ошибка обработки тональности: %s", error)
            return 1

    logger.info("Готово. Обработано %s новостей, обновлено %s", processed, updated)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

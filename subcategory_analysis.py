import argparse
import logging
import os
import re
import sys
import time
from pathlib import Path

import requests
from dotenv import load_dotenv


PROJECT_DIR = Path(__file__).resolve().parent
BATCH_SIZE = 50
BATCH_PAUSE_SECONDS = 2.0
REQUEST_TIMEOUT = 60
MAX_RETRIES = 3

DEEPSEEK_URL = "https://api.deepseek.com/v1/chat/completions"
DEEPSEEK_MODEL = "deepseek-chat"

SUBCATEGORY_SQL = "ALTER TABLE public.articles ADD COLUMN IF NOT EXISTS subcategory TEXT;"

logger = logging.getLogger("subcategory_analysis")


class DeepSeekError(RuntimeError):
    """Фатальная ошибка DeepSeek API (нет средств, неверный ключ и т.п.)."""


def configure_logging() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    if hasattr(sys.stderr, "reconfigure"):
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    logging.basicConfig(
        level=logging.INFO,
        format="%(asctime)s %(levelname)s %(message)s",
        handlers=[
            logging.FileHandler(PROJECT_DIR / "subcategory_analysis.log", encoding="utf-8"),
            logging.StreamHandler(),
        ],
        force=True,
    )


def rest_url(value: str) -> str:
    value = value.rstrip("/")
    return value if value.endswith("/rest/v1") else f"{value}/rest/v1"


def probe_subcategory_column(session: requests.Session, url: str, headers: dict[str, str]) -> bool:
    """Возвращает True, если колонка subcategory уже доступна в PostgREST."""
    response = session.get(
        url + "/articles",
        params={"select": "subcategory", "limit": 1},
        headers=headers,
        timeout=30,
    )
    if response.status_code in {400, 404} and "subcategory" in response.text.lower():
        return False
    response.raise_for_status()
    return True


def fetch_pending(session: requests.Session, url: str, headers: dict[str, str], limit: int) -> list[dict]:
    """Новости с заполненной category и пустой subcategory."""
    response = session.get(
        url + "/articles",
        params={
            "select": "id,title,category",
            "category": "not.is.null",
            "subcategory": "is.null",
            "order": "id.asc",
            "limit": limit,
        },
        headers=headers,
        timeout=60,
    )
    response.raise_for_status()
    return response.json()


def clean_word(text: str) -> str:
    """Оставляет первое слово ответа модели, убирая пунктуацию и кавычки."""
    word = re.sub(r"[^a-zA-Zа-яА-ЯёЁ0-9\- ]", " ", text).strip().split()
    return word[0].capitalize() if word else ""


def classify_subcategory(session: requests.Session, api_key: str, title: str, category: str) -> str:
    prompt = (
        'Ты — аналитик новостей. Определи подкатегорию для заголовка: '
        f'"{title}". Основная категория: "{category}". '
        'Ты классифицируешь новость СТРОГО в рамках указанной основной категории. '
        'Если новость про военные действия, но основная категория "Спорт", выбери подкатегорию "Армейский спорт" или "Другое". '
        'Не используй общие слова (Армия, Политика, Война), если они не относятся к сути категории. '
        'Если сомневаешься — пиши "Другое". '
        'Ответь строго одним словом (например: Футбол, Хоккей, Выборы, Санкции, ИИ, Стартапы). '
        'Не пиши ничего лишнего'
    )
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            response = session.post(
                DEEPSEEK_URL,
                headers={"Authorization": f"Bearer {api_key}", "Content-Type": "application/json"},
                json={
                    "model": DEEPSEEK_MODEL,
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0,
                    "max_tokens": 30,
                },
                timeout=REQUEST_TIMEOUT,
            )
        except requests.RequestException as error:
            if attempt >= MAX_RETRIES:
                raise DeepSeekError(f"Сеть недоступна после {MAX_RETRIES} попыток: {error}") from error
            time.sleep(min(2 * attempt, 10))
            continue

        if response.status_code == 402:
            raise DeepSeekError("DeepSeek вернул 402: недостаточно средств. Пополните баланс аккаунта DeepSeek.")
        if response.status_code == 401:
            raise DeepSeekError("DeepSeek вернул 401: неверный DEEPSEEK_API_KEY.")
        if response.status_code in {429, 500, 502, 503, 504} and attempt < MAX_RETRIES:
            time.sleep(min(2 * attempt, 10))
            continue
        response.raise_for_status()

        try:
            content = response.json()["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError, ValueError) as error:
            raise DeepSeekError(f"Неожиданный формат ответа DeepSeek: {error}") from error
        return clean_word(content or "")

    raise DeepSeekError("Не удалось получить ответ от DeepSeek.")


def update_subcategory(session: requests.Session, url: str, headers: dict[str, str], row_id: str, subcategory: str) -> None:
    response = session.patch(
        url + "/articles",
        params={"id": f"eq.{row_id}"},
        headers={**headers, "Content-Type": "application/json", "Prefer": "return=minimal"},
        json={"subcategory": subcategory},
        timeout=60,
    )
    response.raise_for_status()


def main() -> int:
    parser = argparse.ArgumentParser(description="Классификация подкатегорий новостей через DeepSeek API.")
    parser.add_argument("--limit", type=int, default=0, help="Максимум новостей для обработки (0 — все подряд).")
    args = parser.parse_args()

    configure_logging()
    load_dotenv(PROJECT_DIR / ".env")

    supabase_url = os.getenv("SUPABASE_URL", "").strip()
    service_key = os.getenv("SUPABASE_SERVICE_KEY", "").strip()
    deepseek_key = os.getenv("DEEPSEEK_API_KEY", "").strip()
    if not supabase_url or not service_key:
        logger.error("Задайте SUPABASE_URL и SUPABASE_SERVICE_KEY в .env")
        return 1
    if not deepseek_key:
        logger.error("Задайте DEEPSEEK_API_KEY в .env")
        return 1

    url = rest_url(supabase_url)
    supabase_headers = {"apikey": service_key, "Authorization": f"Bearer {service_key}"}

    processed = 0
    updated = 0
    with requests.Session() as session:
        if not probe_subcategory_column(session, url, supabase_headers):
            logger.warning("В таблице articles нет колонки subcategory.")
            print("\nВыполните эту команду в SQL Editor панели Supabase:\n")
            print(f"    {SUBCATEGORY_SQL}\n")
            print("После этого запустите скрипт снова.\n")
            return 2

        try:
            while True:
                fetch_limit = BATCH_SIZE if not args.limit else min(BATCH_SIZE, args.limit - processed)
                if fetch_limit <= 0:
                    break
                rows = fetch_pending(session, url, supabase_headers, fetch_limit)
                if not rows:
                    break

                for row in rows:
                    title = str(row.get("title") or "").strip()
                    category = str(row.get("category") or "").strip()
                    subcategory = classify_subcategory(session, deepseek_key, title, category)
                    if not subcategory:
                        logger.warning("Пустой ответ DeepSeek для id=%s, пропускаю", row["id"])
                        continue
                    update_subcategory(session, url, supabase_headers, str(row["id"]), subcategory)
                    updated += 1

                processed += len(rows)
                logger.info("Обработано %s записей, обновлено %s", processed, updated)

                if args.limit and processed >= args.limit:
                    break
                if len(rows) < fetch_limit:
                    break
                time.sleep(BATCH_PAUSE_SECONDS)
        except DeepSeekError as error:
            logger.error("Ошибка DeepSeek: %s", error)
            return 3
        except requests.RequestException as error:
            logger.error("Ошибка сети/Supabase: %s", error)
            return 1

    logger.info("Готово. Обработано %s записей, обновлено %s", processed, updated)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

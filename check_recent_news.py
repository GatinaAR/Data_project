import sqlite3
from datetime import datetime, timedelta, timezone
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "news.db"

conn = sqlite3.connect(DB_PATH)
rows = conn.execute("SELECT published_date FROM articles").fetchall()
conn.close()

now = datetime.now(timezone.utc)
count_6h = 0
count_24h = 0
total = 0
unparsed = 0

for (published_date,) in rows:
    total += 1
    if not published_date:
        unparsed += 1
        continue
    try:
        dt = datetime.fromisoformat(str(published_date).replace("Z", "+00:00"))
    except ValueError:
        unparsed += 1
        continue
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    else:
        dt = dt.astimezone(timezone.utc)
    if now - dt <= timedelta(hours=6):
        count_6h += 1
    if now - dt <= timedelta(hours=24):
        count_24h += 1

print(f"Всего записей в articles: {total}")
print(f"Новостей за последние 6 часов: {count_6h}")
print(f"Новостей за последние 24 часа: {count_24h}")
if unparsed:
    print(f"Записей без корректной даты: {unparsed}")

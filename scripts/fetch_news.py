#!/usr/bin/env python3
"""RSS செய்தி ஓடைகளைப் படித்து data/news.json கோப்பை உருவாக்குகிறது."""
import html
import json
import re
import sys
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.request import Request, urlopen

ROOT = Path(__file__).resolve().parent.parent
FEEDS_FILE = ROOT / "feeds.json"
OUT_FILE = ROOT / "data" / "news.json"

MAX_PER_FEED = 30
MAX_TOTAL = 1500
MAX_AGE_DAYS = 3
SUMMARY_LEN = 220
USER_AGENT = "Mozilla/5.0 (compatible; AllInOneInformation/1.0)"
NOW = datetime.now(timezone.utc)


def clean(text):
    text = html.unescape(text or "")
    text = re.sub(r"<[^>]+>", " ", text)
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def local(el):
    return el.tag.rsplit("}", 1)[-1]


def child_text(el, *names):
    for c in el:
        if local(c) in names and (c.text or "").strip():
            return c.text.strip()
    return ""


def child_link(el):
    for c in el:
        if local(c) == "link":
            if c.get("href"):
                return c.get("href").strip()
            if (c.text or "").strip():
                return c.text.strip()
    return ""


def parse_date(value):
    if not value:
        return None
    try:
        d = parsedate_to_datetime(value)
    except (TypeError, ValueError):
        try:
            d = datetime.fromisoformat(value.replace("Z", "+00:00"))
        except ValueError:
            return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=timezone.utc)
    return d.astimezone(timezone.utc)


def fetch_feed(feed):
    try:
        req = Request(feed["url"], headers={"User-Agent": USER_AGENT})
        with urlopen(req, timeout=25) as resp:
            root = ET.fromstring(resp.read())
    except Exception as exc:  # ஒரு ஓடை தோல்வியடைந்தாலும் மற்றவை தொடரும்
        print(f"WARN  {feed['name']}: {exc}", file=sys.stderr)
        return []

    items = []
    for el in root.iter():
        if local(el) not in ("item", "entry"):
            continue
        title = clean(child_text(el, "title"))
        link = child_link(el)
        if not title or not link:
            continue
        summary = clean(child_text(el, "description", "summary", "content"))
        if summary.startswith(title):
            summary = summary[len(title):].strip(" -–:")
        date = parse_date(child_text(el, "pubDate", "published", "updated", "date")) or NOW
        items.append({
            "title": title,
            "link": link,
            "summary": summary[:SUMMARY_LEN].rstrip() + ("…" if len(summary) > SUMMARY_LEN else ""),
            "published": date.isoformat(),
            "source": feed["name"],
            "category": feed["category"],
        })
        if len(items) >= MAX_PER_FEED:
            break
    print(f"OK    {feed['name']}: {len(items)}")
    return items


def main():
    feeds = json.loads(FEEDS_FILE.read_text(encoding="utf-8"))
    with ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(fetch_feed, feeds))

    cutoff = NOW - timedelta(days=MAX_AGE_DAYS)
    seen, items = set(), []
    for batch in results:
        for it in batch:
            if it["link"] in seen or datetime.fromisoformat(it["published"]) < cutoff:
                continue
            seen.add(it["link"])
            items.append(it)

    if not items:
        print("எந்தச் செய்தியும் கிடைக்கவில்லை; கோப்பு மாற்றப்படவில்லை.", file=sys.stderr)
        sys.exit(1)

    items.sort(key=lambda i: i["published"], reverse=True)
    items = items[:MAX_TOTAL]
    OUT_FILE.parent.mkdir(exist_ok=True)
    OUT_FILE.write_text(
        json.dumps({"generated": NOW.isoformat(), "items": items}, ensure_ascii=False, indent=1),
        encoding="utf-8",
    )
    print(f"மொத்தம் {len(items)} செய்திகள் சேமிக்கப்பட்டன.")


if __name__ == "__main__":
    main()

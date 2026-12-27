"""Match independent 24-hour event windows against archived completion posts."""
import json
import re
from datetime import datetime, timedelta, timezone
from zoneinfo import ZoneInfo
from localization import NEWS, STATUS_HISTORY

UTC = timezone.utc
DAY = timedelta(days=1)
HISTORY = "https://status.openai.com/history"
STATUS = STATUS_HISTORY


def parse_time(value):
    # Python 3.10 fromisoformat does not accept variable fractional precision.
    return datetime.strptime(value, "%Y-%m-%dT%H:%M:%S" + (".%f" if "." in value else "") + "%z")


def incidents(html):
    # The Atom feed gives the last update, often the recovery time.
    text = html.replace(r'\"', '"')
    pattern = (r'"id":"([A-Z0-9]+)","name":"([^"]+)","published_at":"[^"]+",'
               r'.{0,250}?"status_summaries":(\[.*?\]),"type":"incident"')
    records = re.findall(pattern, text)
    if not records or len(records) != text.count('"type":"incident"'):
        raise ValueError("Cấu trúc lịch sử sự cố đã thay đổi")
    events = {}
    for key, title, raw in records:
        periods = [p for p in json.loads(raw) if p["worst_component_status"] in
                   ("degraded_performance", "partial_outage", "full_outage", "major_outage")]
        if periods:
            start = min(parse_time(p["start_at"]) for p in periods)
            events[key] = (start, title, "https://status.openai.com/incidents/" + key)
    return list(events.values())


def releases(posts):
    found = {}
    for post in sorted(posts, key=lambda p: p.date):
        if post.source != NEWS or not post.url.startswith("https://"):
            continue
        title = re.sub("[‐‑–—]", "-", post.text.splitlines()[0].strip())
        if re.match(r"^Introducing GPT-\d+(?:\.\d+)*\b", title, re.I):
            found.setdefault(post.url, (post.date, title, post.url))
        elif re.match(r"^GPT-\d+(?:\.\d+)* [\w-]+: (?:A new|The next) generation", title, re.I):
            found.setdefault(title.split(":")[0], (post.date, title, post.url))
    return list(found.values())


def holidays(start, now):
    zone = ZoneInfo("America/Los_Angeles")
    for year in range(start.year - 1, now.year + 1):
        for name, month, day, weekday in [
            ("Tết Dương lịch", 1, 1, None), ("Quốc khánh Hoa Kỳ", 7, 4, None),
            ("Lễ Lao động Hoa Kỳ", 9, 1, 0), ("Halloween", 10, 31, None),
            ("Lễ Tạ ơn Hoa Kỳ", 11, 22, 3), ("Giáng sinh", 12, 25, None)
        ]:
            t = datetime(year, month, day, tzinfo=zone)
            if weekday is not None:
                t += timedelta(days=(weekday-t.weekday()) % 7)
            yield t.astimezone(UTC), name, None


def summarize(events, start, now, finishes):
    if events is None or start is None:
        return None
    items = []
    for t, name, url in sorted(events, key=lambda e: e[0], reverse=True):
        if not start <= t <= now:
            continue
        end = t + DAY
        hit = next((row for stamp, row in finishes if t < stamp <= min(now, end)), None)
        items.append(dict(time=t.isoformat(), name=name, url=url, pending=end > now,
                          reset=hit["time"] if hit else None, link=hit["url"] if hit else None))
    closed = [item for item in items if not item["pending"]]
    return dict(total=len(closed), hits=sum(bool(i["reset"]) for i in closed), items=items)


def analyze_events(rows, now, outages, launches):
    archive = [(datetime.fromisoformat(r["time"]), r) for r in rows if r["archive"]]
    start = min((t for t, _ in archive), default=None)
    finishes = sorted(((t, r) for t, r in archive if r["done"]), key=lambda it: it[0])
    groups = {"outages": outages, "holidays": holidays(start, now) if start else None,
              "releases": launches}
    return dict(start=start.isoformat() if start else None,
                **{k: summarize(v, start, now, finishes) for k, v in groups.items()})

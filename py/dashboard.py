"""Build a public snapshot from the same feed responses used for alerts."""
import json
import os
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

from events import analyze_events
from localization import VIETNAM

DAY = timedelta(days=1)
QUOTE_TRANSLATIONS = json.loads(Path(__file__).with_name('quotes_vi.json').read_text('utf-8'))


def archive_plan(body):
    if "Banked reset:" in body:
        return False
    return "Announced:" in body or bool(re.search(
        r"second reset landing|tomorrow, we reset again", body, re.I))


def record(post, match):
    if not post.url.startswith("https://"):
        return
    archive = post.source.startswith("Retro AI Tracker")
    result = match(post)
    if archive:
        body = post.text.split("\n", 1)[-1].strip()
        excerpt = body.split("“", 1)[-1].split("”", 1)[0]
        done = "Completed:" in body
        plan = archive_plan(body)
        if "Banked reset:" in body:
            return
    elif result:
        excerpt = result[1]
        done = result[0] == "done"
        plan = result[0] == "plan"
    else:
        return
    quote = " ".join(excerpt.split())
    row = dict(url=post.url, source=post.source, time=post.date.isoformat(),
               quote=" ".join(quote.split()[:24]), plan=plan, done=done, archive=archive)
    if row["quote"] in QUOTE_TRANSLATIONS:
        row["quoteVi"] = QUOTE_TRANSLATIONS[row["quote"]]
    if plan:
        # Extract the deadline before shortening the original excerpt for display.
        from briefing import deadline
        timing = deadline(quote, post.date)
        if timing:
            row["deadline"] = timing[0].isoformat()
            row["deadlineRelation"] = timing[1]
    return row


def analyze(rows, now):
    dates = [(r, datetime.fromisoformat(r["time"]))
             for r in rows if r["archive"]]
    finishes = sorted(t for r, t in dates if r["done"])
    plans = {t for r, t in dates if r["plan"] and t <= now - DAY}
    hits = sum(any(t < end <= t + DAY for end in finishes) for t in plans)
    # Exclude the first (possibly incomplete) day and today.
    zone = VIETNAM
    today = now.astimezone(zone).date()
    start = max(today - 60 * DAY, min((t.astimezone(zone).date() + DAY for _, t in dates), default=today))
    days = {t.astimezone(zone).date() for t in finishes}
    return dict(hits=hits, plans=len(plans), days=(today-start).days,
                activeDays=sum(start <= d < today for d in days))


def collect_rows(posts, match):
    unique = {}
    for post in posts:
        row = record(post, match)
        if row and (row["archive"] or row["url"] not in unique):
            unique[row["url"]] = row
    return sorted(unique.values(), key=lambda r: r["time"], reverse=True)


def build(posts, now, failures, feeds, match, outages, launches):
    rows = collect_rows(posts, match)
    sources = {name: name not in failures for name in feeds}
    data = dict(updated=now.isoformat(), rows=rows, sources=sources, stats=analyze(rows, now))
    from briefing import THRESHOLD, forecast, active_plan, percentage
    data["activePlan"] = active_plan(rows, now)
    data["probability"] = percentage(data["stats"], data["activePlan"])
    data["forecastTitle"], data["forecastBasis"], _, _, _ = forecast(rows, now)
    data["timezone"] = "Asia/Ho_Chi_Minh"
    # Only publish the trigger and a numeric run ID. Never expose mail settings or state.
    trigger = os.getenv("GITHUB_EVENT_NAME")
    run_id = os.getenv("GITHUB_RUN_ID", "")
    if trigger in {"push", "schedule", "workflow_dispatch"} and run_id.isdecimal():
        data["workflow"] = {"trigger": trigger, "id": run_id}
        if os.getenv("MODE") == "publish":
            data["workflow"]["publishOnly"] = True
    if not data["activePlan"] and data["probability"] is not None and data["probability"] >= THRESHOLD:
        data["rateRound"] = next((r["time"] for r in rows if r["done"]), "initial")
    data["events"] = analyze_events(rows, now, outages, launches)
    (Path(__file__).resolve().parents[1] / "site/data.js").write_text("window.snapshot=" + json.dumps(data, ensure_ascii=False) + ";\n", "utf8")

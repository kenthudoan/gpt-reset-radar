"""Render an evidence-based briefing for both plain text and HTML readers."""
import os
import re
from datetime import datetime, timedelta, timezone
from html import escape
from zoneinfo import ZoneInfo

from dashboard import analyze, collect_rows

from localization import VIETNAM
from mail_i18n import MESSAGES, dashboard_link, mail_language, source_name, timestamp

SITE = os.getenv("RADAR_SITE_URL") or "https://kenthudoan.github.io/gpt-reset-radar/"


def deadline(quote, posted):
    """Only convert unambiguous relative dates with an explicit timezone."""
    pattern = (r"\b(today|tomorrow)\s+(by|before|at)\s+"
               r"(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*(am|pm)\s*(pst|pdt|pt|utc)\b")
    other = (r"\b(by|before|at)\s+(1[0-2]|0?[1-9])(?::([0-5]\d))?\s*"
             r"(am|pm)\s*(pst|pdt|pt|utc)\s+(today|tomorrow)\b")
    # Some posts put the relative date and the time in consecutive sentences.
    text = re.sub(r"\b(tomorrow|today)\b[^.!?]{0,100}\.\s+lands\s+(?=by |before |at )",
                  r"\1 ", quote.lower())
    if found := re.search(pattern, text):
        when, relation, hours, minutes, period, tz = found.groups()
    elif found := re.search(other, text):
        relation, hours, minutes, period, tz, when = found.groups()
    else:
        return None
    zone = {"pt": ZoneInfo("America/Los_Angeles"), "utc": timezone.utc,
            "pst": timezone(timedelta(hours=-8)), "pdt": timezone(timedelta(hours=-7))}[tz]
    local = posted.astimezone(zone) + timedelta(days=int(when == "tomorrow"))
    hour = int(hours) % 12 + (12 if period == "pm" else 0)
    target = local.replace(hour=hour, minute=int(minutes or 0), second=0, microsecond=0)
    return target.astimezone(VIETNAM), relation


def row_deadline(row):
    if row.get("deadline"):
        return datetime.fromisoformat(row["deadline"]), row["deadlineRelation"]
    return deadline(row["quote"], datetime.fromisoformat(row["time"]))


THRESHOLD = 70


def active_plan(rows, now):
    latest = next((r for r in rows if r["plan"] or r["done"]), None)
    if not latest or not latest["plan"]:
        return False
    posted = datetime.fromisoformat(latest["time"])
    timing = row_deadline(latest)
    return timedelta(0) <= now-posted < timedelta(days=1) and (not timing or timing[0] > now)


def percentage(stats, active):
    a, b, minimum = ((stats["hits"], stats["plans"], 5) if active else
                     (stats["activeDays"], stats["days"], 14))
    return (200*a+b)//(2*b) if b >= minimum else None


def forecast(rows, now, lang="vi"):
    msg = MESSAGES[lang]
    latest = next((r for r in rows if r["plan"] or r["done"]), None)
    title = msg["no_time"]
    basis = msg["no_plan"]
    active = active_plan(rows, now)
    if latest:
        timing = row_deadline(latest) if latest["plan"] else None
        if timing and timing[0] <= now:
            basis = msg["past"]
        elif active:
            second = "second reset" in latest["quote"].lower()
            if timing:
                phase = msg["second" if second else "next"]
                title = f"{phase} {msg[timing[1]]} {timestamp(timing[0], lang, deadline=True)}"
            else:
                title = msg["announced"]
            by = source_name(latest["source"].split("dẫn lại ")[-1], lang)
            basis = msg["second_basis" if second and latest["done"] else "plan_basis"].format(source=by)
        elif latest["done"] and not latest["plan"]:
            basis = msg["completed"]
    stats = analyze(rows, now)
    hits, total = ((stats["hits"], stats["plans"]) if active else
                   (stats["activeDays"], stats["days"]))
    label = msg["plan_label" if active else "daily_label"]
    if total:
        note = msg["plan_note" if active else "daily_note"].format(hits=hits, total=total)
    else:
        note = msg["no_plans" if active else "no_days"]
    value = percentage(stats, active)
    rate = f"{value}%" if value is not None else msg["insufficient"]
    return title, basis, label, rate, note


def compose(history, alerts, now, match, *, probability_only=False):
    lang = mail_language()
    msg = MESSAGES[lang]
    rows = collect_rows(history, match)
    title, basis, label, rate, note = forecast(rows, now, lang)
    subject = f"[Reset Radar] {title} ({msg['zone']}) · {label} {rate}"
    stamp = timestamp(now, lang)
    caveat = msg["caveat"]
    if probability_only:
        title = msg["threshold"].format(rate=rate)
        subject = f"[Reset Radar] {title}"
        basis = msg["threshold_basis"].format(threshold=THRESHOLD)
        caveat = msg["threshold_caveat"]
    plain = [f"{title} ({msg['zone']})", basis, label + " " + rate, note, caveat, msg["sources"]]
    blocks = []
    for post in alerts:
        row = next((r for r in rows if r["url"] == post.url), None)
        if not row:
            continue
        source = timestamp(post.date, lang) + " · " + source_name(row["source"], lang)
        plain.append(source)
        translated = ""
        if lang == "vi" and row.get("quoteVi"):
            plain.append("Diễn giải tiếng Việt: " + row["quoteVi"])
            translated = f'<p style="color:#191d34">{escape(row["quoteVi"])}</p>'
        plain.extend([msg["original"] + ": " + row["quote"], post.url])
        blocks.append(f"""<div style="border-top:1px solid #e4e6ef;padding:16px 0">
        <div style="color:#555e77;font-size:13px">{escape(source)}</div>
        {translated}<p style="margin:6px 0;color:#555e77">{msg['original']}: <span lang="en">{escape(row['quote'])}</span></p>
        <a href="{escape(post.url)}" style="color:#5638ca">{msg['read']}</a></div>""")
    if probability_only:
        plain.append(msg["evidence"])
        blocks.append(f'<p style="color:#555e77">{msg["evidence"]}</p>')
    url = dashboard_link(SITE, lang)
    plain.append(url)
    html = f"""<!doctype html><html lang="{lang}"><head><meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{escape(subject)}</title></head>
    <body style="margin:0;background:#f6f7fc">
    <table role="presentation" width="100%" bgcolor="#f6f7fc" cellpadding="0" cellspacing="0">
    <tr><td align="center" style="padding:24px 12px">
    <div style="max-width:600px;text-align:left;font:15px/1.6 'Segoe UI',Arial,sans-serif;color:#191d34;overflow-wrap:anywhere">
    <div style="color:#5638ca;font-size:22px;font-weight:bold">◎ Reset Radar</div>
    <div style="color:#555e77;font-size:13px;margin:2px 0 16px">{msg['heading']} · {stamp} (UTC+7)</div>
    <div style="background:#5338c9;border-radius:18px;padding:20px;color:#fff">
    <div style="color:#efecff;font-size:13px">{msg['status']} · {msg['zone']}</div>
    <h1 style="font-size:22px;line-height:1.4;margin:8px 0">{escape(title)}</h1>
    <div>{escape(basis)}</div>
    <div style="border-top:1px solid #907fe0;margin-top:18px;padding-top:16px">{label}</div>
    <b style="display:block;font-size:36px;line-height:1.4;margin:4px 0">{rate}</b>
    <div style="font-size:14px">{note}</div></div>
    <div style="background:#fff;border:1px solid #e4e6ef;border-radius:18px;padding:18px 20px 4px;margin:16px 0">
    <h2 style="font-size:18px;margin:0 0 12px">{msg['sources']}</h2>{''.join(blocks)}</div>
    <a href="{escape(url)}" style="display:inline-block;background:#6042d6;color:#fff;padding:12px 18px;border-radius:10px;text-decoration:none;font-weight:bold">{msg['visit']}</a>
    <p style="color:#555e77;font-size:13px;margin:16px 0">{caveat}</p>
    </div></td></tr></table></body></html>"""
    return subject, "\n\n".join(plain), html

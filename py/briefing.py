"""Render an evidence-based briefing for both plain text and HTML readers."""
import re
from datetime import datetime, timedelta, timezone
from html import escape
from zoneinfo import ZoneInfo

from dashboard import analyze, collect_rows
from localization import VIETNAM, ZONE_LABEL, source_author

SITE = "https://kenthudoan.github.io/gpt-reset-radar/"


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
    return target.astimezone(VIETNAM), "trước " if relation != "at" else "lúc "


THRESHOLD = 70


def active_plan(rows, now):
    latest = next((r for r in rows if r["plan"] or r["done"]), None)
    if not latest or not latest["plan"]:
        return False
    posted = datetime.fromisoformat(latest["time"])
    timing = deadline(latest["quote"], posted)
    return timedelta(0) <= now-posted < timedelta(days=1) and (not timing or timing[0] > now)


def percentage(stats, active):
    a, b, minimum = ((stats["hits"], stats["plans"], 5) if active else
                     (stats["activeDays"], stats["days"], 14))
    return (200*a+b)//(2*b) if b >= minimum else None


def forecast(rows, now):
    latest = next((r for r in rows if r["plan"] or r["done"]), None)
    title = "Chưa có thời điểm đặt lại hạn mức tiếp theo"
    basis = "Chưa tìm thấy thông báo trước còn hiệu lực."
    active = active_plan(rows, now)
    if latest:
        posted = datetime.fromisoformat(latest["time"])
        timing = deadline(latest["quote"], posted) if latest["plan"] else None
        if timing and timing[0] <= now:
            active = False
            basis = "Thời điểm dự kiến đã qua; hãy kiểm tra mức sử dụng trên tài khoản để xác nhận."
        elif active:
            second = "second reset" in latest["quote"].lower()
            phase = "Đợt đặt lại thứ hai" if second else "Đợt đặt lại hạn mức"
            if timing:
                title = phase + " dự kiến có hiệu lực " + timing[1] + timing[0].strftime("%H:%M ngày %d/%m/%Y")
            else:
                title = "Đã có thông báo trước; xem bài đăng gốc để biết thời điểm cụ thể"
            by = source_author(latest["source"])
            if second and latest["done"]:
                basis = by + " cho biết đợt đặt lại đầu tiên gần như hoàn tất và đã thông báo đợt thứ hai."
            else:
                basis = by + " đã thông báo trước về việc đặt lại hạn mức; thời gian và phạm vi áp dụng theo bài đăng gốc."
        elif latest["done"] and not latest["plan"]:
            basis = "Đã có thông báo hoàn tất đặt lại hạn mức; chưa thấy thông báo về đợt tiếp theo."
    stats = analyze(rows, now)
    if active:
        a, b = stats["hits"], stats["plans"]
        note = f"Trong {b} thông báo trước đã theo dõi đủ 24 giờ, {a} thông báo có ghi nhận hoàn tất trong vòng 24 giờ kể từ lúc đăng."
        label = "Tỷ lệ đặt lại trong 24 giờ sau thông báo"
    else:
        a, b = stats["activeDays"], stats["days"]
        note = f"Trong {b} ngày trọn vẹn gần nhất theo giờ Việt Nam, có {a} ngày ghi nhận hoàn tất đặt lại hạn mức."
        label = "Tần suất đặt lại thông thường"
    value = percentage(stats, active)
    rate = f"{value}%" if value is not None else "Chưa đủ mẫu"
    return title, basis, label, rate, note


def compose(history, alerts, now, match, *, probability_only=False):
    rows = collect_rows(history, match)
    title, basis, label, rate, note = forecast(rows, now)
    subject = f"[Reset Radar] {title} ({ZONE_LABEL}) · {label} {rate}"
    stamp = now.astimezone(VIETNAM).strftime("%Y-%m-%d %H:%M")
    caveat = "Tỷ lệ lịch sử chỉ để tham khảo, không bảo đảm hạn mức của tài khoản cá nhân được đặt lại trước thời điểm dự kiến."
    if probability_only:
        title = "Cảnh báo tỷ lệ đặt lại · Chưa có thông báo trước rõ ràng"
        subject = f"[Reset Radar] Tỷ lệ đặt lại tham khảo {rate} · Chưa có thông báo trước rõ ràng"
        basis = f"Tần suất đặt lại thông thường đã đạt ngưỡng cảnh báo {THRESHOLD}%; chưa có thời điểm đặt lại cụ thể."
        caveat = "Tần suất lịch sử không dự đoán được khi nào hạn mức của tài khoản cá nhân được đặt lại."
    plain = [f"{title} ({ZONE_LABEL})", basis, label + " " + rate, note, caveat, "Thông tin đối chiếu"]
    blocks = []
    for post in alerts:
        row = next((r for r in rows if r["url"] == post.url), None)
        if not row:
            continue
        time = post.date.astimezone(VIETNAM).strftime("%Y-%m-%d %H:%M")
        source = time + " · " + row["source"]
        plain.extend([source, "Nguyên văn: " + row["quote"], post.url])
        blocks.append(f"""<div style="border-top:1px solid #284058;padding:16px 0">
        <div style="color:#a9bfd6;font-size:13px">{escape(source)}</div>
        <p style="margin:6px 0;color:#ebf5ff">Nguyên văn: {escape(row['quote'])}</p>
        <a href="{escape(post.url)}" style="color:#63e8ff">Xem bài đăng gốc ↗</a></div>""")
    if probability_only:
        evidence = "Thống kê dựa trên ghi nhận hoàn tất đặt lại hạn mức Codex từ Retro AI Tracker. Nhiều lần trong cùng một ngày chỉ tính một ngày; không tính lượt đặt lại có thể tích lũy để đổi sau."
        plain.append(evidence)
        blocks.append(f'<p style="color:#bed1e5">{evidence}</p>')
    plain.append(SITE)
    html = f"""<!doctype html><html lang="vi"><meta charset="utf-8">
    <body style="margin:0;background:#070e1b">
    <table role="presentation" width="100%" bgcolor="#070e1b" cellpadding="0" cellspacing="0">
    <tr><td align="center" style="padding:24px 12px">
    <div style="max-width:600px;text-align:left;font:15px/1.65 Arial,'Segoe UI',sans-serif;color:#ebf5ff">
    <div style="color:#63e8ff;font-size:21px;font-weight:bold">◎ Reset Radar</div>
    <div style="color:#9dafc7;font-size:13px;margin:2px 0 18px">Theo dõi đặt lại hạn mức GPT · {stamp} ({ZONE_LABEL})</div>
    <div style="background:#0b2036;border:1px solid #25516e;border-radius:15px;padding:22px">
    <div style="color:#63e8ff;font-size:13px">Thời điểm dự kiến · {ZONE_LABEL}</div>
    <h1 style="font-size:23px;line-height:1.4;margin:6px 0 10px;color:#ebf5ff">{escape(title)}</h1>
    <div style="color:#bed1e5">{escape(basis)}</div>
    <div style="border-top:1px solid #25516e;margin-top:18px;padding-top:16px">{label}</div>
    <b style="font-size:46px;color:#92f3ff;line-height:1.35">{rate}</b>
    <div style="color:#bed1e5">{note}</div></div>
    <div style="background:#0e192b;border:1px solid #21364e;border-radius:15px;padding:20px 22px 4px;margin:14px 0">
    <h2 style="font-size:17px;margin:0 0 12px;color:#ebf5ff">Thông tin đối chiếu</h2>{''.join(blocks)}</div>
    <a href="{SITE}" style="display:inline-block;background:#63e8ff;color:#061829;padding:10px 18px;border-radius:8px;text-decoration:none;font-weight:bold">Xem xu hướng và lịch đặt lại ↗</a>
    <p style="color:#9dafc7;font-size:13px">{caveat}</p>
    </div></td></tr></table></body></html>"""
    return subject, "\n\n".join(plain), html

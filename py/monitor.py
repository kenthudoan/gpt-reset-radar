"""Collect public reset announcements and optionally send one digest."""
import argparse
import calendar
import hashlib
import json
import os
import re
import smtplib
import ssl
import sys
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from html.parser import HTMLParser
from pathlib import Path

import feedparser
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

UTC = timezone.utc
ARCHIVE = "Retro AI Tracker"
FEEDS = {
    ARCHIVE: "https://retroaitracker.com/resets/rss.xml",
    "Tin tức OpenAI": "https://openai.com/news/rss.xml",
    "Thông báo nhà phát triển": "https://community.openai.com/c/announcements/6.rss",
    "Cập nhật ChatGPT / Codex": "https://developers.openai.com/codex/changelog/rss.xml",
    "Trạng thái OpenAI": "https://status.openai.com/history.atom",
}
ACCOUNTS = "OpenAI,OpenAIDevs,ChatGPTapp,sama,thsottiaux"


@dataclass(frozen=True)
class Post:
    source: str
    url: str
    date: datetime
    text: str


class PlainText(HTMLParser):
    def __init__(self):
        super().__init__()
        self.parts = []

    def handle_data(self, data):
        self.parts.append(data)

    def handle_starttag(self, tag, attrs):
        if tag in ("br", "p", "li", "div", "h2"):
            self.parts.append("\n")


def parse_feed(source, data, since):
    feed = feedparser.parse(data)
    if not feed.entries:
        raise ValueError("Nguồn tin trống hoặc sai định dạng")
    dated = 0
    for item in feed.entries:
        timestamp = item.get("published_parsed") or item.get("updated_parsed")
        if not timestamp or not item.get("link"):
            continue
        dated += 1
        date = datetime.fromtimestamp(calendar.timegm(timestamp), UTC)
        if date < since:
            continue
        parser = PlainText()
        parser.feed(item.get("title", "") + "<br>" + item.get("summary", ""))
        for part in item.get("content", []):
            parser.feed("<br>" + part.value)
        text = "".join(parser.parts)
        if source == ARCHIVE:
            original = re.search(r"Original post: https://x\.com/(\w+)/status/(\d+)\b", text)
            if "Codex " not in item.title or not original:
                continue
            name, tweet_id = original.groups()
            names = os.getenv("X_ACCOUNTS") or ACCOUNTS
            if name.lower() not in {n.strip().lower() for n in names.split(",")}:
                continue
            yield Post(f"{ARCHIVE} dẫn lại @{name}", f"https://x.com/{name}/status/{tweet_id}", date, text)
        else:
            yield Post(source, item.link, date, text)
    if not dated:
        raise ValueError("Nguồn tin thiếu thời điểm hoặc liên kết")


RESET = r"\b(?:reset(?:s|ting)?|refresh(?:ed|ing)?|replenish(?:ed|ing)?)\b"
LIMIT = r"\b(?:limits?|quotas?|allowances?|usage|caps?)\b"
EXCLUDE = re.compile(
    r"\b(?:no|not|never|won't|isn't|aren't|can't|cannot|didn't|hasn't|haven't|don't|"
    r"may|might|could|should|if|rumor|wish|hope|maybe|usually|normally|automatically every|"
    r"every|password|token reset|reset token|how to|banked|redeem|referral|"
    r"scheduled refresh|incorrectly|unexpectedly|failed|unable|bug|issue|investigating|delayed)\b"
    r"|\bresets? (?:daily|weekly|monthly)\b|\bapi (?:rate )?limits?\b|\?"
)
SIGNAL = re.compile(
    r"\b(?:we|i)(?:'re|'ve|'ll| are| have| will| just| plan to| going to| also| now| already| all| be)* "
    + RESET + r"|\b(?:will|going to|scheduled to|planning to|plan to|about to|have been|has been|were|was|are being) "
    r"(?:be )?" + RESET + r"|\b(?:everyone|everybody|all users|all plans|global|full reset|"
    r"today|tomorrow|tonight|yesterday|just reset|now reset|reset now|resetting|reset at)\b"
)


def match(post):
    body = re.sub(r"https?://\S+", "", post.text.replace("**", ""))
    if post.source.startswith(ARCHIVE):
        from dashboard import archive_plan
        summary = body.split("\n", 1)[-1].strip()
        if "Banked reset:" in summary:
            return None
        if archive_plan(summary):
            return "plan", summary[:1050], summary.lower()
    for m in re.finditer(r"(?:[^.!?\n]|(?<=\d)\.(?=\d))+[.!?]?", body):
        line = " ".join(m.group().lower().replace("’", "'").split())
        short_plan = (post.source.startswith(("X @", ARCHIVE)) and
                      re.search(r"\breset (?:lands|landing|will land) (?:before|by|at|today|tomorrow|tonight)\b", line))
        if short_plan and not EXCLUDE.search(line):
            return "plan", " ".join(body.split())[:1050], line
        if EXCLUDE.search(line) or not re.search(RESET, line) or not SIGNAL.search(line):
            continue
        if not (re.search(LIMIT, line) or re.search(r"\b(?:full|global|codex) reset\b|\breset (?:for )?(?:everyone|everybody|all users)\b", line)):
            continue
        if re.search(r"\b(?:will|going to|scheduled|planning|plan to|tomorrow|tonight|reset at|we'll|about to)\b", line):
            kind = "plan"
        elif re.search(r"\b(?:we(?:'ve| have)? (?:just )?reset|have been reset|has been reset|were reset|was reset)\b", line):
            kind = "done"
        else:
            kind = "clue"
        # Preserve the stated time and adjacent context, including relative dates.
        snippet = " ".join(body.split())
        pivot = " ".join(m.group().split())[:60]
        offset = max(0, snippet.find(pivot) - 140)
        return kind, snippet[offset:offset + 1050], line


def message_key(post, line):
    tweet = re.fullmatch(r"https://x\.com/\w+/status/(\d+)", post.url)
    identity = "tweet:" + tweet[1] if tweet else post.url + "\n" + line
    return hashlib.sha256(identity.encode()).hexdigest()


def digest(posts, seen, now, history=None, *, manual=False):
    from briefing import THRESHOLD, active_plan, compose, percentage
    from dashboard import analyze, collect_rows

    history = history if history is not None else posts
    rows = collect_rows(history, match)
    active = active_plan(rows, now)
    rate = percentage(analyze(rows, now), active)
    high = rate is not None and rate >= THRESHOLD
    # A completion closes the previous round. A combined completion and
    # announcement also opens a new round at the same instant.
    ends = sorted({datetime.fromisoformat(r["time"]) for r in rows if r["done"]})

    def round_key(start):
        identity = "probability:" + (start.isoformat() if start else "initial")
        return hashlib.sha256(identity.encode()).hexdigest()

    boundary = ends[-1] if ends else None
    previous = ends[-2] if len(ends) > 1 else None
    probability_key = round_key(boundary)
    already_sent = probability_key in seen
    previous_alert = bool(boundary and round_key(previous) in seen)
    # Recover announcements sent before the threshold was introduced.
    for post in history:
        result = match(post)
        if not result or result[0] == "done":
            continue
        if message_key(post, result[2]) not in seen:
            continue
        if boundary is None or post.date >= boundary:
            already_sent = True
        elif (not previous or post.date >= previous) and boundary-post.date <= timedelta(days=1):
            previous_alert = True

    pending, alerts = {}, []
    for post in sorted(posts, key=lambda p: p.date, reverse=True):
        result = match(post)
        if not result:
            continue
        kind, _, line = result
        key = message_key(post, line)
        if key in pending:
            continue
        if not manual:
            if key in seen:
                continue
            if kind == "done":
                if previous_alert and post.date == boundary:
                    continue
            elif already_sent or (boundary and post.date < boundary):
                continue
        pending[key] = now.isoformat()
        alerts.append(post)

    probability_only = not manual and high and not active and not already_sent
    if probability_only:
        pending[probability_key] = now.isoformat()
    return pending, *compose(history, alerts, now, match, probability_only=probability_only)


MAIL_SETTINGS = ("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD", "MAIL_TO")


def missing_mail_settings():
    return [name for name in MAIL_SETTINGS if not os.getenv(name, "").strip()]


def send(subject, body, html=None):
    if missing := missing_mail_settings():
        raise ValueError("Thiếu cấu hình email " + ", ".join(missing))
    env = os.environ
    host, user, password = (env[k].strip() for k in ("SMTP_HOST", "SMTP_USER", "SMTP_PASSWORD"))
    port = int(env.get("SMTP_PORT") or 465)
    sender = (env.get("MAIL_FROM") or user).strip()
    if host.lower() == "smtp.126.com" or user.lower().endswith("@126.com"):
        if host.lower() != "smtp.126.com":
            print("::warning::SMTP_HOST không khớp với hộp thư 126; dùng máy chủ TLS của NetEase 126")
            host, port = "smtp.126.com", 465
        if not re.fullmatch(r"[^@\s]+@126\.com", user, re.I):
            raise ValueError("SMTP_USER của hộp thư 126 phải là địa chỉ email đầy đủ")
        if sender.lower() != user.lower():
            raise ValueError("Kiểm tra MAIL_FROM và SMTP_USER: hai địa chỉ phải giống nhau")
        if not password or any(ch.isspace() for ch in password):
            raise ValueError("SMTP_PASSWORD trống hoặc chứa khoảng trắng; kiểm tra mật khẩu ứng dụng")
        print("Đã kiểm tra máy chủ 126, tên đăng nhập và địa chỉ người gửi")
    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = sender
    message["To"] = env["MAIL_TO"].strip()
    message.set_content(body)
    if html:
        message.add_alternative(html, subtype="html")
    context = ssl.create_default_context()
    client = smtplib.SMTP_SSL(host, port, timeout=30, context=context) if port == 465 else smtplib.SMTP(host, port, timeout=30)
    with client:
        if port != 465:
            client.starttls(context=context)
        client.ehlo()
        print("Đã kết nối SMTP qua TLS; bắt đầu xác thực")
        # Some providers require separate username and password challenges.
        if "LOGIN" in client.esmtp_features.get("auth", "").upper().split():
            client.user, client.password = user, password
            client.auth("LOGIN", client.auth_login, initial_response_ok=False)
        else:
            client.login(user, password, initial_response_ok=False)
        print("Xác thực SMTP thành công; đang gửi email")
        client.send_message(message)
        print("Máy chủ SMTP đã chấp nhận email")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--state", type=Path, default=Path(__file__).resolve().parents[1] / ".state/sent.json")
    parser.add_argument("--site", action="store_true")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--send", action="store_true")
    mode.add_argument("--briefing", action="store_true")
    mode.add_argument("--test-mail", action="store_true")
    args = parser.parse_args()
    if args.test_mail:
        try:
            from mail_i18n import MESSAGES, mail_language
            msg = MESSAGES[mail_language()]
            send("[Reset Radar] " + msg["test_title"], msg["test_body"])
        except smtplib.SMTPAuthenticationError as exc:
            print(f"::error::SMTP từ chối đăng nhập ({exc.smtp_code}); kiểm tra mật khẩu ứng dụng, cấu hình dịch vụ và giới hạn bảo mật")
            return 1
        return 0
    now = datetime.now(UTC)
    since = now - timedelta(hours=72)
    session = requests.Session()
    session.headers["User-Agent"] = "Mozilla/5.0 (compatible; ResetMonitor/1.0)"
    session.mount("https://", HTTPAdapter(max_retries=Retry(total=2, backoff_factor=1,
                  status_forcelist=[500, 502, 503, 504], respect_retry_after_header=False)))

    from events import HISTORY, NEWS, STATUS, incidents, releases

    def fetch(source):
        response = session.get(FEEDS[source], timeout=30)
        response.raise_for_status()
        start = now - timedelta(days=180) if source == ARCHIVE or (args.site and source == NEWS) else since
        return parse_feed(source, response.content, start)

    posts, failures, history, launches = [], [], [], None
    for source in FEEDS:
        try:
            items = list(fetch(source))
            if args.site and source == NEWS:
                launches = releases(items)
                items = [p for p in items if p.date >= since]
            history.extend(items)
            items = [p for p in items if p.date >= since]
            posts.extend(items)
            print(f"{source}: {len(items)} bản tin trong 72 giờ qua")
        except Exception as exc:
            failures.append(source)
            code = getattr(getattr(exc, "response", None), "status_code", "")
            print(f"::error::{source} thu thập thất bại {type(exc).__name__} {code}")
    if args.site and ARCHIVE not in failures:
        from dashboard import build
        outages = None
        try:
            response = session.get(HISTORY, timeout=30)
            response.raise_for_status()
            outages = incidents(response.content.decode("utf8"))
        except Exception as exc:
            failures.append(STATUS)
            print(f"::error::{STATUS} thu thập thất bại {type(exc).__name__}")
        build(history, now, failures, {**FEEDS, STATUS: HISTORY}, match, outages, launches)
    seen = json.loads(args.state.read_text("utf-8")) if args.state.exists() else {}
    pending, subject, body, html = digest(posts, seen, now, history, manual=args.briefing)
    print(f"Số cảnh báo mới: {len(pending)}")
    if args.briefing:
        if not pending:
            print("Không có bản tin để gửi lại")
            return 1
        send(subject, body, html)
    elif not args.send:
        if pending:
            print(subject, body, sep="\n")
    elif missing := missing_mail_settings():
        print("::error::Thiếu cấu hình email " + ", ".join(missing))
        return 1
    elif pending:
        send(subject, body, html)
        seen.update(pending)
        recent = {k: v for k, v in seen.items() if datetime.fromisoformat(v) > now - timedelta(days=90)}
        args.state.parent.mkdir(parents=True, exist_ok=True)
        tmp = args.state.with_suffix(".tmp")
        tmp.write_text(json.dumps(recent, indent=2), "utf-8")
        tmp.replace(args.state)
        args.state.with_name("delivered").touch()
    return int(bool(failures))


if __name__ == "__main__":
    try:
        sys.exit(main())
    except smtplib.SMTPException as exc:
        # SMTP replies can include private addresses. Keep public logs free of them.
        print(f"::error::Không gửi được thư ({type(exc).__name__}). Kiểm tra SMTP và chạy test-mail.")
        sys.exit(1)

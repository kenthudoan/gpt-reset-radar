import json
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

from briefing import compose, forecast
from dashboard import analyze
from localization import PLAN, DONE, VIETNAM, NEWS
from events import releases
from monitor import Post, match, FEEDS


class LocalizationTests(unittest.TestCase):
    def test_vietnam_day_boundary(self):
        now = datetime(2026, 12, 27, 17, 30, tzinfo=timezone.utc)
        def row(t, done):
            return dict(time=t.isoformat(), archive=True, plan=False, done=done)
        rows = [row(now-timedelta(days=20), False),
                row(datetime(2026, 12, 27, 16, 30, tzinfo=timezone.utc), True)]
        self.assertEqual(now.astimezone(VIETNAM).day, 28)
        self.assertEqual(analyze(rows, now)["activeDays"], 1)

    def test_machine_classification_and_source(self):
        now = datetime(2026, 12, 27, 0, tzinfo=timezone.utc)
        self.assertIn(NEWS, FEEDS)
        self.assertEqual(match(Post(NEWS, "https://example.org/plan", now,
                                    "We will reset Codex limits tomorrow."))[0], PLAN)
        self.assertEqual(match(Post(NEWS, "https://example.org/done", now,
                                    "We have reset Codex limits."))[0], DONE)
        self.assertEqual(len(releases([Post(NEWS, "https://example.org/news", now,
                                            "Introducing GPT-6.3 Astra")])), 1)

    def test_committed_snapshot_and_generated_forecast(self):
        raw = (Path(__file__).resolve().parents[1] / "site/data.js").read_text("utf-8")
        snap = json.loads(raw.strip().removeprefix("window.snapshot=").removesuffix(";"))
        now = datetime.fromisoformat(snap["updated"])
        self.assertEqual(analyze(snap["rows"], now), snap["stats"])
        self.assertEqual(forecast(snap["rows"], now)[0], snap["forecastTitle"])

    def test_mail_preserves_evidence(self):
        now = datetime(2026, 12, 25, 22, 49, tzinfo=timezone.utc)
        quote = "Second reset landing tomorrow by 4pm PST."
        post = Post("Retro AI Tracker dẫn lại @example", "https://example.org/plan", now,
                    "Codex reset\nAnnounced: “" + quote + "”")
        subject, plain, html = compose([post], [post], now, match)
        self.assertIn("07:00 ngày 27/12/2026", subject)
        self.assertIn("UTC+7", subject)
        self.assertIn(quote, plain)
        self.assertIn('lang="vi"', html)
        self.assertIn("Nguyên văn:", html)

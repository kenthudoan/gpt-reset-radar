import unittest
from datetime import datetime, timedelta, timezone

from briefing import deadline, active_plan, forecast
from dashboard import record, analyze
from monitor import Post, match, parse_feed

UTC = timezone.utc


class VietnameseLocaleTests(unittest.TestCase):
    def test_vietnam_day_boundary(self):
        now = datetime(2026, 12, 28, 0, tzinfo=UTC)
        def row(t, done):
            return dict(time=t.isoformat(), done=done, plan=False, archive=True)
        rows = [row(now - timedelta(days=20), False),
                row(datetime(2026, 12, 26, 16, 59, tzinfo=UTC), True),
                row(datetime(2026, 12, 26, 17, 0, tzinfo=UTC), True)]
        self.assertEqual(analyze(rows, now)["activeDays"], 2)

    def test_pt_daylight_and_standard_time(self):
        for month, expected_hour in [(7, 6), (12, 7)]:
            posted = datetime(2026, month, 1, 19, tzinfo=UTC)
            target, relation = deadline("Tomorrow by 4pm PT", posted)
            self.assertEqual(target.hour, expected_hour)
            self.assertEqual(target.utcoffset(), timedelta(hours=7))
            self.assertEqual(relation, "by")

    def test_deadline_after_excerpt_limit(self):
        posted = datetime(2026, 12, 25, 19, tzinfo=UTC)
        text = "Codex reset\nAnnounced: “" + "update " * 30 + "Tomorrow before 4pm PST.”"
        row = record(Post("Retro AI Tracker", "https://x.com/test/status/1", posted, text), match)
        self.assertNotIn("Tomorrow", row["quote"])
        self.assertEqual(row["deadline"], "2026-12-27T07:00:00+07:00")
        self.assertIn("trước 07:00 ngày 27/12/2026", forecast([row], posted)[0])
        self.assertFalse(active_plan([row], posted + timedelta(days=2)))

    def test_published_date_precedes_updated(self):
        xml = b"""<feed xmlns="http://www.w3.org/2005/Atom"><entry>
        <published>2026-12-25T18:00:00Z</published><updated>2026-12-26T20:00:00Z</updated>
        <link href="https://example.org/"/><title>Reset</title><summary>Reset</summary></entry></feed>"""
        item, = parse_feed("source", xml, datetime(2026, 12, 25, tzinfo=UTC))
        self.assertEqual(item.date.hour, 18)
        self.assertEqual(item.date.day, 25)

    def test_historical_translation_keeps_source(self):
        from dashboard import QUOTE_TRANSLATIONS
        quote = "Back to 100%. What will you do this weekend?"
        self.assertIn(quote, QUOTE_TRANSLATIONS)
        posted = datetime(2026, 12, 19, 22, 21, tzinfo=UTC)
        row = record(Post("Retro AI Tracker", "https://x.com/test/status/3",
                          posted, "Codex reset\nCompleted: “" + quote + "”"), match)
        self.assertEqual(row["quote"], quote)
        self.assertEqual(row["quoteVi"], QUOTE_TRANSLATIONS[quote])
        self.assertTrue(row["done"])

    def test_no_chinese_system_labels(self):
        import re
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        paths = [root / "site" / name for name in ("index.html", "app.js", "style.css")]
        paths += [root / "py" / name for name in ("monitor.py", "briefing.py", "events.py", "dashboard.py")]
        paths += [root / "README.md", root / ".github/workflows/monitor.yml"]
        for path in paths:
            with self.subTest(path=path.name):
                self.assertIsNone(re.search(r"[\u3400-\u9fff]", path.read_text("utf-8")))

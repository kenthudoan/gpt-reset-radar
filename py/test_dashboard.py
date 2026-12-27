import unittest
from datetime import datetime, timedelta, timezone

from dashboard import analyze, record
from monitor import Post, match


class DashboardTests(unittest.TestCase):
    def test_exclude_open_windows_and_other_sources(self):
        now = datetime(2026, 12, 26, 8, tzinfo=timezone.utc)
        def row(hours, plan=True, archive=True):
            return dict(time=(now-timedelta(hours=hours)).isoformat(), plan=plan,
                        done=not plan, archive=archive)
        stats = analyze([row(1), row(26), row(20, False), row(60),
                         row(57, False, False)], now)
        self.assertEqual((stats["plans"], stats["hits"]), (2, 1))

    def test_combined_announcement(self):
        def parse(text):
            return record(Post("Retro AI Tracker dẫn lại @thsottiaux", "https://x.com/test",
                               datetime.now(timezone.utc), text), match)
        combined = parse("Codex reset\nCompleted: “Second reset landing tomorrow by 4pm PST.”")
        self.assertTrue(combined["plan"] and combined["done"])
        self.assertIsNone(parse("Codex banked reset\nBanked reset: “Banked reset is online”"))

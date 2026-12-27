from datetime import datetime, timezone, timedelta
import unittest
from unittest.mock import patch

from briefing import deadline, forecast, compose
from monitor import Post, match


class BriefingTests(unittest.TestCase):
    posted = datetime(2026, 12, 25, 22, 49, tzinfo=timezone.utc)
    quote = "Mostly propagated. Second reset landing tomorrow by 4pm PST."

    def test_deadline(self):
        t, suffix = deadline(self.quote, self.posted)
        self.assertEqual(t.isoformat(), "2026-12-27T07:00:00+07:00")
        self.assertEqual(suffix, "by")
        self.assertIsNone(deadline("Tomorrow by 4pm", self.posted))

    def test_expired(self):
        row = dict(plan=True, done=True, time=self.posted.isoformat(),
                   archive=True, quote=self.quote, source="feed")
        title, _, label, _, _ = forecast([row], self.posted + timedelta(days=2))
        self.assertIn("Chưa có", title)
        self.assertIn("Tần suất", label)

    @patch.dict("os.environ", RADAR_MAIL_LANG="vi")
    def test_html(self):
        post = Post("Retro AI Tracker dẫn lại @example", "https://example.org/test",
                    self.posted, "Codex reset\nCompleted: “" + self.quote + " <script>”")
        subject, text, html = compose([post], [post], self.posted, match)
        self.assertIn("chậm nhất lúc 07:00 ngày 27/12/2026", subject)
        self.assertIn("Chưa đủ mẫu", text)
        self.assertNotIn("<script>", html)
        self.assertIn("&lt;script&gt;", html)

    @patch.dict("os.environ", RADAR_MAIL_LANG="vi")
    def test_split_archive_announcement_and_duplicate(self):
        from monitor import digest
        posted = datetime(2026, 12, 27, 1, 21, tzinfo=timezone.utc)
        announcement = Post("Retro AI Tracker dẫn lại @example", "https://x.com/example/status/123",
                            posted, "Codex reset announced\nAnnounced: “Plus reset done. Tomorrow there is another one. Lands by 4pm PST.”")
        now = posted + timedelta(hours=1)
        pending, subject, _, _ = digest([announcement], {}, now)
        self.assertEqual(len(pending), 1)
        self.assertIn("chậm nhất lúc 07:00 ngày 28/12/2026", subject)
        self.assertIn("Chưa đủ mẫu", subject)
        self.assertFalse(digest([announcement], pending, now)[0])

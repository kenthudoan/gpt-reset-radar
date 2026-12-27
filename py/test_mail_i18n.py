from datetime import datetime, timedelta, timezone
import os
from string import Formatter
import unittest
from unittest.mock import patch

from briefing import compose, forecast
from mail_i18n import MESSAGES, dashboard_link, mail_language, source_name
from monitor import Post, digest, main, match
from test_threshold import NOW, sample


class MailLanguages(unittest.TestCase):
    posted = datetime(2026, 12, 25, 22, 49, tzinfo=timezone.utc)
    quote = "Mostly propagated. Second reset landing tomorrow by 4pm PST. Enjoy the holidays."
    post = Post("Retro AI Tracker dẫn lại @example", "https://example.org/post",
                posted, "Codex reset\nCompleted: “" + quote + "”")

    def test_catalogs_match(self):
        vi, en = MESSAGES["vi"], MESSAGES["en"]
        self.assertEqual(vi.keys(), en.keys())

        def fields(message):
            return sorted(name for _, name, _, _ in Formatter().parse(message) if name)
        for key in vi:
            self.assertEqual(fields(vi[key]), fields(en[key]), key)

    @patch.dict(os.environ, RADAR_MAIL_LANG="EN")
    def test_english_announcement(self):
        subject, plain, html = compose([self.post], [self.post], self.posted, match)
        self.assertIn("Second reset expected by 07:00 on 27 Dec 2026", subject)
        self.assertIn("Vietnam time", subject)
        self.assertIn("26 Dec 2026 05:49", plain)
        self.assertIn("@example via Retro AI Tracker", plain)
        self.assertIn("lang=en", plain)
        self.assertIn('<html lang="en">', html)
        self.assertIn("View original post", html)
        for part in [plain, html]:
            self.assertEqual(part.count(self.quote), 1)
            self.assertNotIn("dẫn lại", part)
            self.assertNotIn("hạn mức", part)
        self.assertEqual(source_name("Tin tức OpenAI", "en"), "OpenAI News")

    def test_same_threshold_and_deduplication(self):
        history = sample(14)
        with patch.dict(os.environ, RADAR_MAIL_LANG="vi"):
            sent, subject, *_ = digest([], {}, NOW, history)
        self.assertIn("70%", subject)
        with patch.dict(os.environ, RADAR_MAIL_LANG="en"):
            keys, subject, plain, html = digest([], {}, NOW, history)
            self.assertEqual(sent, keys)
            self.assertFalse(digest([], sent, NOW, history)[0])
        self.assertIn("70%", subject)
        self.assertIn("No specific announcement", subject)
        self.assertIn("Days with a confirmed reset: 14", plain)
        self.assertIn("Each day counts once", html)

    @patch.dict(os.environ, RADAR_MAIL_LANG="fr")
    def test_fallback_and_link(self):
        self.assertEqual(mail_language(), "vi")
        self.assertEqual(dashboard_link("https://example.org/r?ref=a&lang=vi#lich", "en"),
                         "https://example.org/r?ref=a&lang=en#lich")
        subject, _, html = compose([self.post], [self.post], self.posted, match)
        self.assertIn("07:00 ngày 27/12/2026", subject)
        self.assertIn('<html lang="vi">', html)
        self.assertIn("Đợt đặt lại hạn mức đầu tiên", html)

    @patch.dict(os.environ, RADAR_MAIL_LANG="en")
    def test_snapshot_keeps_its_default_language(self):
        row = dict(plan=True, done=True, time=self.posted.isoformat(), archive=True,
                   quote=self.quote, source="feed")
        self.assertIn("Dự kiến", forecast([row], self.posted)[0])
        self.assertIn("has passed", forecast([row], self.posted + timedelta(days=2), "en")[1])

    @patch.dict(os.environ, RADAR_MAIL_LANG="en")
    @patch("sys.argv", ["monitor", "--test-mail"])
    @patch("monitor.send")
    def test_test_mail(self, send):
        self.assertEqual(main(), 0)
        self.assertIn("Test email", send.call_args.args[0])

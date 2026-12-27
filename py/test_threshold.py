from datetime import datetime, timedelta
import unittest
from unittest.mock import patch

from monitor import ARCHIVE, Post, UTC, digest

NOW = datetime(2026, 12, 27, 4, tzinfo=UTC)
DAY = timedelta(days=1)


def item(key, when, kind="Completed"):
    return Post(ARCHIVE, f"https://example.org/{key}", when,
                f"Codex reset\n{kind}: “Update.”")


def sample(count, days=20):
    return [item("start", NOW-(days+1)*DAY, "Report")] + [
        item(i, NOW-i*DAY) for i in range(1, count+1)]


class ThresholdTests(unittest.TestCase):
    @patch.dict("os.environ", RADAR_MAIL_LANG="vi")
    def test_exact_threshold_without_posts(self):
        pending, subject, body, html = digest([], {}, NOW, sample(14))
        self.assertEqual(len(pending), 1)
        self.assertIn("70%", subject)
        self.assertIn("Chưa có thông báo cụ thể", subject)
        self.assertIn("14 ngày", body)
        self.assertIn("Thống kê dựa trên", html)
        self.assertFalse(digest([], {}, NOW, sample(13))[0])
        self.assertFalse(digest([], {}, NOW, sample(8, 10))[0])

    def test_no_repeat_on_fluctuation_and_later_plan(self):
        sent = digest([], {}, NOW, sample(14))[0]
        for n in [15, 13, 14]:
            self.assertFalse(digest([], sent, NOW, sample(n))[0])
        plan = item("new", NOW, "Announced")
        self.assertFalse(digest([plan], sent, NOW, [plan]+sample(14))[0])

    def test_prior_announcement_and_next_round(self):
        plan = item("first", NOW, "Announced")
        update = item("other", NOW+timedelta(hours=1), "Announced")
        sent = digest([plan], {}, NOW, [plan]+sample(12))[0]
        self.assertTrue(sent)
        self.assertFalse(digest([update], sent, update.date, [plan,update]+sample(12))[0])
        done = item("done", NOW+timedelta(hours=2))
        later = item("later", NOW+timedelta(hours=3), "Announced")
        self.assertTrue(digest([later], sent, later.date, [plan,done,later]+sample(12))[0])

    def test_no_repeat_after_plan_expires(self):
        old = item("old", NOW-2*DAY, "Announced")
        sent = digest([old], {}, old.date)[0]
        history = [old]+[item(i,NOW-i*DAY) for i in range(3,17)]+[item(21,NOW-21*DAY)]
        self.assertFalse(digest([], sent, NOW, history)[0])
        self.assertTrue(digest([old], sent, NOW, history, manual=True)[0])

    def test_new_completion_rearms_threshold(self):
        sent = digest([], {}, NOW, sample(14))[0]
        history = [item("next", NOW)]+sample(14)
        new = digest([], sent, NOW, history)[0]
        self.assertTrue(new)
        self.assertFalse(digest([], {**sent, **new}, NOW, history)[0])

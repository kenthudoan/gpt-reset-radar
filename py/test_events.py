import unittest
from datetime import datetime, timedelta, timezone

from events import analyze_events, holidays, incidents, releases, NEWS
from monitor import Post

NOW = datetime(2026, 12, 26, 9, tzinfo=timezone.utc)


class EventTests(unittest.TestCase):
    def test_complete_windows_and_boundaries(self):
        def at(hours):
            return NOW - timedelta(hours=hours)
        def row(hours, done=True, archive=True):
            return dict(time=at(hours).isoformat(), url="https://example.org", done=done, archive=archive)
        rows = [row(120, False), row(100, True, False), row(90, False), row(48), row(46), row(1)]
        events = [(at(n), str(n), None) for n in [150, 110, 73, 72, 50, 46, 24, 6, -1]]
        result = analyze_events(rows, NOW, events, None)
        group = result["outages"]
        self.assertEqual((group["total"], group["hits"]), (6, 3))
        self.assertTrue(group["items"][0]["pending"])
        self.assertIsNone(result["releases"])
        self.assertIsNone(analyze_events([], NOW, events, [])["outages"])

    def test_holiday_offset(self):
        times = {name: t for t, name, _ in holidays(NOW, NOW)}
        self.assertEqual(times["Lễ Tạ ơn Hoa Kỳ"].day, 26)
        self.assertEqual(times["Lễ Lao động Hoa Kỳ"].hour, 7)
        self.assertEqual(times["Giáng sinh"].hour, 8)

    def test_only_release_titles(self):
        items = [Post(NEWS, "https://example.org/" + name, NOW, name)
                 for name in ["Introducing GPT‑6.3 Astra", "Introducing ChatGPT Wallet",
                              "GPT-6 models improve", "Introducing GPT-6.1 Sol"]]
        self.assertEqual(len(releases(items + items)), 2)

    def test_incident_first_degradation(self):
        html = ('"id":"AB1","name":"Slow","published_at":"2026-10-12T10:00:00Z",'
                '"status_summaries":[{"start_at":"2026-10-12T08:00:00Z","worst_component_status":"operational"},'
                '{"start_at":"2026-10-12T09:00:00.36Z","worst_component_status":"partial_outage"}],'
                '"type":"incident"')
        result = incidents(html + html)
        self.assertEqual(len(result), 1)
        self.assertEqual(result[0][0].hour, 9)
        with self.assertRaises(ValueError):
            incidents("not the history page")

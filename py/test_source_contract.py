"""Guard shared source names and stable event identifiers."""
import unittest
import dashboard
import events
import localization
import monitor


class SourceContractTests(unittest.TestCase):
    def test_source_labels(self):
        self.assertIn(events.NEWS, monitor.FEEDS)
        self.assertIn(localization.ARCHIVE, monitor.FEEDS)
        self.assertEqual(events.STATUS, localization.STATUS)
        self.assertEqual(dashboard.ARCHIVE, localization.ARCHIVE)

    def test_event_identifiers(self):
        for name, value in (("PLAN", "plan"), ("DONE", "done"), ("CLUE", "clue")):
            self.assertEqual(getattr(monitor, name), value)
        self.assertEqual(dashboard.PLAN, monitor.PLAN)
        self.assertEqual(dashboard.DONE, monitor.DONE)

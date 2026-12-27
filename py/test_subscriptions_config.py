import unittest

from configure_subscriptions import worker_url


class WorkerConfigTests(unittest.TestCase):
    def test_normalized_and_optional(self):
        self.assertEqual(worker_url(" "), "")
        self.assertEqual(worker_url(" https://reset-radar.demo.workers.dev/ "),
                         "https://reset-radar.demo.workers.dev")

    def test_only_https_worker_origin(self):
        for bad in ("http://mail.demo.workers.dev", "https://mail.demo.workers.dev.evil.example",
                    "https://mail.demo.workers.dev/admin", "https://mail.demo.workers.dev?token=value",
                    "https://user:password@mail.demo.workers.dev", "https://mail.demo.workers.dev#token",
                    "https://mail.demo.workers.dev\nalert(1)"):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                worker_url(bad)

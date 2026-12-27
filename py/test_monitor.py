import os
import sys
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

import monitor as app

NOW = datetime(2026, 12, 25, 19, tzinfo=app.UTC)


def post(text):
    return app.Post("OpenAI", "https://example.org/post", NOW, text)


class MonitorTests(unittest.TestCase):
    def test_plans(self):
        for line in ["We'll reset Codex limits at 5pm PT.",
                     "ChatGPT message limits will be reset tomorrow.",
                     "We plan to reset usage limits on Friday."]:
            with self.subTest(line=line):
                self.assertEqual(app.match(post(line))[0], "plan")

    def test_christmas(self):
        result = app.match(post("For Christmas, we have **reset rate limits and doubled usage**."))
        self.assertEqual(result[0], "done")

    def test_noise(self):
        for text in ["Degraded performance in ChatGPT", "Merry Christmas!",
                     "Introducing GPT-6", "Usage limits have doubled today.",
                     "We won't reset limits tomorrow.", "Will everyone get a full reset?",
                     "Limits reset every Friday.", "Everyone can redeem a banked reset.",
                     "We're investigating usage limits resetting unexpectedly.",
                     "We reset your password today. Check your usage limits.",
                     "We reset API rate limits today."]:
            with self.subTest(text=text):
                self.assertIsNone(app.match(post(text)))

    @patch.dict("os.environ", RADAR_MAIL_LANG="vi")
    def test_dedup_and_update(self):
        plan = post("We'll reset limits tomorrow at 8 PM PT.")
        pending, _, body, _ = app.digest([plan, plan], {}, NOW)
        self.assertEqual(len(pending), 1)
        self.assertIn("8 PM PT", body)
        self.assertIn("26/12/2026 02:00", body)
        self.assertFalse(app.digest([plan], pending, NOW)[0])
        self.assertTrue(app.digest([post("We've reset usage limits.")], pending, NOW)[0])

    def test_atom(self):
        xml = b"""<feed xmlns="http://www.w3.org/2005/Atom"><entry>
        <updated>2026-12-25T20:00:00Z</updated><link href="https://example.org/"/>
        <title>Resolved</title><summary type="html">We reset &lt;b&gt;limits&lt;/b&gt; today.</summary>
        </entry></feed>"""
        item, = app.parse_feed("status", xml, NOW)
        self.assertTrue(app.match(item))
        with self.assertRaises(ValueError):
            list(app.parse_feed("status", b"<html>Forbidden</html>", NOW))

    def test_short_x_plans(self):
        for text in ["Reset lands before 1pm PST today.", "Second reset landing tomorrow by 4pm PST."]:
            url = "https://x.com/thsottiaux/status/123"
            direct = app.Post("X @thsottiaux", url, NOW, text)
            archive = app.Post(app.ARCHIVE, url, NOW, "Announced: " + text)
            self.assertEqual(app.match(direct)[0], "plan")
            self.assertEqual(len(app.digest([direct, archive], {}, NOW)[0]), 1)
        self.assertIsNone(app.match(app.Post("X @sama", url, NOW, "Password reset lands today.")))

    @patch.dict(os.environ, dict(SMTP_HOST="example", SMTP_USER="me", SMTP_PASSWORD="test",
                                 MAIL_TO="recipient"), clear=True)
    @patch("monitor.smtplib.SMTP_SSL")
    @patch("sys.stdout")
    def test_mail_login(self, stdout, smtp):
        client = smtp.return_value
        client.esmtp_features = {"auth": "PLAIN LOGIN"}
        app.send("test", "message")
        client.auth.assert_called_once_with("LOGIN", client.auth_login, initial_response_ok=False)
        client.send_message.assert_called_once()

    @patch.dict(os.environ, dict(SMTP_HOST="smtp.126.com", SMTP_USER="name",
                                SMTP_PASSWORD="test", MAIL_TO="recipient"), clear=True)
    @patch("monitor.smtplib.SMTP_SSL")
    def test_check_mailbox_before_login(self, smtp):
        with self.assertRaisesRegex(ValueError, "SMTP_USER"):
            app.send("test", "message")
        os.environ["SMTP_USER"] = "name@126.com"
        os.environ["MAIL_FROM"] = "other@126.com"
        with self.assertRaisesRegex(ValueError, "MAIL_FROM"):
            app.send("test", "message")
        smtp.assert_not_called()

    @patch.dict(os.environ, dict(SMTP_HOST="wrong.example", SMTP_PORT="587", SMTP_USER="name@126.com",
                                 SMTP_PASSWORD="test", MAIL_TO="recipient"), clear=True)
    @patch("monitor.smtplib.SMTP_SSL")
    @patch("sys.stdout")
    def test_126_host(self, stdout, smtp):
        smtp.return_value.esmtp_features = {}
        app.send("test", "message")
        self.assertEqual(smtp.call_args.args, ("smtp.126.com", 465))

    @patch("sys.stdout")
    @patch.dict(os.environ, dict(SMTP_HOST="example", SMTP_USER="me", SMTP_PASSWORD="test",
                                MAIL_TO="recipient"), clear=True)
    @patch("monitor.requests.Session")
    @patch("monitor.parse_feed")
    @patch("monitor.send")
    def test_delivery(self, send, parse, session, stdout):
        parse.return_value = [app.Post("OpenAI", "https://example.org/post", datetime.now(app.UTC), "We have reset limits.")]
        with tempfile.TemporaryDirectory() as tmp:
            state = Path(tmp) / "sent.json"
            with patch.object(sys, "argv", ["monitor", "--send", "--state", str(state)]):
                send.side_effect = OSError()
                with self.assertRaises(OSError):
                    app.main()
                self.assertFalse(state.exists())
                send.side_effect = None
                parse.side_effect = [ValueError(), [], [], [], parse.return_value]
                self.assertEqual(app.main(), 1)
                self.assertTrue(state.exists())
                parse.side_effect = None
                self.assertEqual(app.main(), 0)
                self.assertEqual(send.call_count, 2)

"""Offline checks for the publication boundary and mail delivery."""
import json
import os
import smtplib
import sys
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from unittest.mock import patch

import dashboard
import monitor
from test_threshold import NOW, sample


SETTINGS = dict(SMTP_HOST="smtp.example.org", SMTP_USER="sender@example.org",
                SMTP_PASSWORD="dummy", MAIL_TO="test@example.org")


class AutomationTests(unittest.TestCase):
    def snapshot(self, history):
        with patch.object(Path, "write_text") as write:
            dashboard.build(history, NOW, [], monitor.FEEDS, monitor.match, [], [])
        return json.loads(write.call_args.args[0].removeprefix("window.snapshot=").strip().removesuffix(";"))

    @patch.dict(os.environ, dict(**SETTINGS, GITHUB_EVENT_NAME="schedule", GITHUB_RUN_ID="123"), clear=True)
    def test_only_public_workflow_metadata(self):
        data = self.snapshot(sample(14))
        self.assertEqual(data["workflow"], {"trigger": "schedule", "id": "123"})
        for value in SETTINGS.values():
            self.assertNotIn(value, json.dumps(data))
        self.assertEqual(data["probability"], 70)
        self.assertEqual(data["rateRound"], (NOW - timedelta(days=1)).isoformat())

    @patch.dict(os.environ, {}, clear=True)
    def test_no_rate_notification_with_low_or_insufficient_sample(self):
        for history in (sample(13), sample(8, 10)):
            data = self.snapshot(history)
            self.assertNotIn("rateRound", data)
            self.assertNotIn("workflow", data)

    @patch.dict(os.environ, dict(SETTINGS, MAIL_TO="  "), clear=True)
    @patch("monitor.smtplib.SMTP_SSL")
    def test_missing_mail_config_cannot_send(self, server):
        with self.assertRaisesRegex(ValueError, "MAIL_TO"):
            monitor.send("subject", "body")
        server.assert_not_called()

    @patch.dict(os.environ, dict(SETTINGS, SMTP_PORT="587"), clear=True)
    @patch("monitor.smtplib.SMTP")
    @patch("sys.stdout")
    def test_submission_with_starttls(self, stdout, server):
        client = server.return_value
        client.esmtp_features = {}
        monitor.send("subject", "body", "<b>body</b>")
        client.starttls.assert_called_once()
        client.login.assert_called_once()
        message = client.send_message.call_args.args[0]
        self.assertEqual(message["To"], SETTINGS["MAIL_TO"])
        self.assertEqual(message.get_content_type(), "multipart/alternative")

    @patch.dict(os.environ, SETTINGS, clear=True)
    @patch("monitor.smtplib.SMTP_SSL")
    @patch("monitor.requests.Session")
    @patch("monitor.parse_feed")
    @patch("sys.stdout")
    def test_automatic_digest_records_only_accepted_mail(self, stdout, parse, session, server):
        post = monitor.Post("OpenAI", "https://example.org/plan", datetime.now(monitor.UTC),
                            "We will reset Codex limits tomorrow.")
        parse.return_value = [post]
        client = server.return_value
        client.esmtp_features = {}
        with tempfile.TemporaryDirectory() as folder:
            state = Path(folder) / "sent.json"
            with patch.object(sys, "argv", ["monitor", "--send", "--state", str(state)]):
                client.send_message.side_effect = smtplib.SMTPDataError(451, b"try again")
                with self.assertRaises(smtplib.SMTPDataError):
                    monitor.main()
                self.assertFalse(state.exists())
                client.send_message.side_effect = None
                self.assertEqual(monitor.main(), 0)
                self.assertTrue(state.with_name("delivered").exists())
                self.assertEqual(len(json.loads(state.read_text())), 1)
                self.assertEqual(monitor.main(), 0)
                self.assertEqual(client.send_message.call_count, 2)
                message = client.send_message.call_args.args[0]
                self.assertIn(post.url, message.get_body(preferencelist=("plain",)).get_content())

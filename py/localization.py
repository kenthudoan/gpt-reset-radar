"""Shared localization settings. Stored timestamps remain UTC."""
from datetime import timedelta, timezone

VIETNAM = timezone(timedelta(hours=7))
ZONE_LABEL = "giờ Việt Nam (UTC+7)"
ARCHIVE = "Retro AI Tracker"
NEWS = "Tin tức OpenAI"
DEVELOPER = "Thông báo nhà phát triển"
CHANGELOG = "Cập nhật ChatGPT / Codex"
STATUS_FEED = "Trạng thái OpenAI"
STATUS_HISTORY = "Lịch sử sự cố OpenAI"
ARCHIVE_SEPARATOR = " dẫn lại "
PLAN, DONE, CLUE = "plan", "done", "clue"


def source_author(source):
    return source.rsplit(ARCHIVE_SEPARATOR, 1)[-1]

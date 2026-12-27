"""Vietnamese locale shared by statistics, forecasts and notifications."""
from datetime import timedelta, timezone

VIETNAM = timezone(timedelta(hours=7), "ICT")
DATE_TIME_FORMAT = "%d/%m/%Y %H:%M"

# Stable source labels shared by the feed collector and all consumers.
ARCHIVE = "Retro AI Tracker"
NEWS = "Tin tức OpenAI"
STATUS = "Lịch sử sự cố OpenAI"
SOURCE_SEPARATOR = " dẫn lại "

# Machine identifiers are not translated.
PLAN = "plan"
DONE = "done"
CLUE = "clue"

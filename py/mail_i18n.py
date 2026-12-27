"""Mail copy is selected by the operator, independently of dashboard visitors."""
import os
from urllib.parse import parse_qsl, urlencode, urlsplit

from localization import DATE_TIME_FORMAT, VIETNAM

MESSAGES = {
    "vi": {
        "heading": "Theo dõi hạn mức GPT",
        "status": "Trạng thái đặt lại hạn mức",
        "zone": "Giờ Việt Nam",
        "no_time": "Chưa có lịch đặt lại hạn mức tiếp theo",
        "no_plan": "Chưa ghi nhận thông báo nào còn hiệu lực.",
        "past": "Thời điểm dự kiến đã qua. Hãy kiểm tra hạn mức của bạn.",
        "completed": "Đã có xác nhận hoàn tất. Chưa có thông báo về đợt tiếp theo.",
        "announced": "Đã có thông báo đặt lại hạn mức",
        "next": "Dự kiến đặt lại hạn mức",
        "second": "Dự kiến đặt lại lần hai",
        "by": "chậm nhất lúc",
        "before": "trước",
        "at": "lúc",
        "second_basis": "{source} cho biết đợt đầu gần như đã hoàn tất và công bố lịch đợt hai.",
        "plan_basis": "{source} đã thông báo đặt lại hạn mức. Xem bài gốc để biết thời gian và phạm vi áp dụng.",
        "plan_label": "Tỷ lệ đặt lại hạn mức trong 24 giờ sau thông báo",
        "daily_label": "Tần suất đặt lại hạn mức theo ngày",
        "plan_note": "Trong {total} thông báo đã theo dõi đủ 24 giờ, có {hits} thông báo được xác nhận hoàn tất trong khoảng thời gian đó.",
        "daily_note": "Trong {total} ngày trọn vẹn gần nhất, có {hits} ngày ghi nhận đặt lại hạn mức.",
        "no_plans": "Chưa có thông báo nào được theo dõi đủ 24 giờ.",
        "no_days": "Chưa có dữ liệu của một ngày trọn vẹn.",
        "insufficient": "Chưa đủ mẫu",
        "caveat": "Số liệu lịch sử không bảo đảm hạn mức của bạn sẽ được đặt lại đúng thời điểm dự kiến.",
        "threshold": "Tần suất đặt lại hạn mức đạt {rate} · Chưa có thông báo cụ thể",
        "threshold_basis": "Tần suất theo ngày đã đạt ngưỡng cảnh báo {threshold}%. Chưa có lịch đặt lại hạn mức cụ thể.",
        "threshold_caveat": "Tần suất trong quá khứ không cho biết khi nào hạn mức của bạn sẽ được đặt lại.",
        "evidence": "Thống kê dựa trên bản tin về hạn mức Codex từ Retro AI Tracker. Mỗi ngày chỉ được tính một lần. Không tính lượt đặt lại có thể tích lũy hoặc đổi riêng.",
        "sources": "Nguồn kiểm chứng",
        "original": "Trích dẫn gốc",
        "read": "Xem bài đăng gốc",
        "visit": "Xem xu hướng và lịch đặt lại hạn mức",
        "test_title": "Email kiểm tra",
        "test_body": "Kênh gửi email đã hoạt động. Đây là thư kiểm tra.",
    },
    "en": {
        "heading": "GPT usage limits",
        "status": "Reset status",
        "zone": "Vietnam time",
        "no_time": "No upcoming reset time announced",
        "no_plan": "There are no active reset announcements.",
        "past": "The expected reset time has passed. Check your usage limits.",
        "completed": "The last reset was confirmed. No further reset has been announced.",
        "announced": "Reset announced",
        "next": "Reset expected",
        "second": "Second reset expected",
        "by": "by",
        "before": "before",
        "at": "at",
        "second_basis": "{source} reported that the first reset was nearly complete and announced a second.",
        "plan_basis": "{source} announced a reset. Check the original post for timing and eligibility.",
        "plan_label": "Reset rate within 24 hours of announcements",
        "daily_label": "Daily reset rate",
        "plan_note": "Announcements tracked for 24 hours: {total}. Followed by a confirmation within that time: {hits}.",
        "daily_note": "Full days tracked: {total}. Days with a confirmed reset: {hits}.",
        "no_plans": "No announcements have been tracked for a full 24 hours yet.",
        "no_days": "No full days of data yet.",
        "insufficient": "Not enough data",
        "caveat": "Past results do not guarantee that your usage limits will reset at the expected time.",
        "threshold": "Daily reset rate reached {rate} · No specific announcement",
        "threshold_basis": "The daily rate has reached the {threshold}% alert threshold. No reset time has been announced.",
        "threshold_caveat": "Historical rates cannot predict when your usage limits will reset.",
        "evidence": "Based on Codex reports from Retro AI Tracker. Each day counts once. Banked and individually redeemable resets are excluded.",
        "sources": "Sources",
        "original": "Original quote",
        "read": "View original post",
        "visit": "View trends and reset calendar",
        "test_title": "Test email",
        "test_body": "Email delivery is working. This is a test message.",
    },
}

SOURCE_NAMES = {
    "Tin tức OpenAI": "OpenAI News",
    "Thông báo nhà phát triển": "Developer announcements",
    "Cập nhật ChatGPT / Codex": "ChatGPT and Codex changelog",
    "Trạng thái OpenAI": "OpenAI Status",
    "Lịch sử sự cố OpenAI": "OpenAI incident history",
}


def mail_language():
    return "en" if os.getenv("RADAR_MAIL_LANG", "").strip().lower() == "en" else "vi"


def source_name(name, lang):
    if lang == "vi":
        return name
    if name.startswith("Retro AI Tracker dẫn lại "):
        return name.split("dẫn lại ")[-1] + " via Retro AI Tracker"
    return SOURCE_NAMES.get(name, name)


def timestamp(value, lang, *, deadline=False):
    local = value.astimezone(VIETNAM)
    if lang == "vi":
        return local.strftime("%H:%M ngày %d/%m/%Y" if deadline else DATE_TIME_FORMAT)
    # The host process locale must never change report dates.
    month = "Jan Feb Mar Apr May Jun Jul Aug Sept Oct Nov Dec".split()[local.month - 1]
    date = f"{local.day} {month} {local.year}"
    return f"{local:%H:%M} on {date}" if deadline else f"{date} {local:%H:%M}"


def dashboard_link(url, lang):
    parts = urlsplit(url)
    query = [(k, v) for k, v in parse_qsl(parts.query, keep_blank_values=True) if k != "lang"]
    return parts._replace(query=urlencode([*query, ("lang", lang)])).geturl()

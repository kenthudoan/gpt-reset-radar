"""Write just the public Worker origin to the Pages artifact. No sign-up data goes to GitHub."""
import json
import os
import re
from pathlib import Path


def worker_url(raw):
    url = raw.strip().rstrip("/").lower()
    if url and not re.fullmatch(r"https://[a-z0-9-]{1,63}\.[a-z0-9-]{1,63}\.workers\.dev", url):
        raise ValueError("Invalid Worker origin")
    return url


if __name__ == "__main__":
    try:
        value = worker_url(os.getenv("SUBSCRIPTIONS_URL", ""))
    except ValueError:
        print("::warning::Kiểm tra biến SUBSCRIPTIONS_URL. Tạm ẩn biểu mẫu đăng ký.")
        value = ""
    target = Path(__file__).resolve().parents[1] / "site/subscriptions-config.js"
    target.write_text("window.subscriptionOrigin = " + json.dumps(value) + ";\n", encoding="utf8")

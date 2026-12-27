"""Optional browser checks. No external feeds, email or banking API calls."""
import argparse
from binascii import crc_hqx
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
from pathlib import Path
from threading import Thread

from PIL import Image
from playwright.sync_api import expect, sync_playwright
import zxingcpp

SITE = Path(__file__).resolve().parents[1] / "site"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check_qr(image):
    qr = zxingcpp.read_barcode(Image.open(BytesIO(image)))
    assert qr, "Không đọc được mã VietQR"
    # Static NAPAS account transfer, Techcombank 397983, VND, no fixed amount.
    data = "00020101021138500010A0000007270120000697040701063979830208QRIBFTTA53037045802VN6304"
    assert qr.text == data + f"{crc_hqx(data.encode(), 0xFFFF):04X}"


def check_page(browser, url, width, height):
    page = browser.new_page(viewport={"width": width, "height": height},
                            has_touch=width <= 900, locale="vi-VN",
                            timezone_id="Asia/Ho_Chi_Minh", reduced_motion="reduce")
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url + "?ref=test")
    english = page.locator('[data-language="en"]')
    vietnamese = page.locator('[data-language="vi"]')
    expect(vietnamese).to_have_attribute("aria-pressed", "true")
    english.click()
    expect(page.locator("html")).to_have_attribute("lang", "en")
    expect(english).to_have_attribute("aria-pressed", "true")
    expect(page.locator("h1")).to_have_text("GPT usage limits")
    expect(page.locator("#refresh")).to_have_accessible_name("Reload data")
    assert "ref=test" in page.url and "lang=en" in page.url
    page.goto(url)
    expect(page.locator("html")).to_have_attribute("lang", "en")
    expect(page.locator("#dashboard")).to_be_visible()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    if width <= 900:
        page.click("#openMenu")
    page.click("#theme")
    page.reload()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")

    page.click(".mobile-bar .support" if width <= 900 else "#support")
    expect(page.locator("#account")).to_have_text("397983")
    expect(page.locator("#copy")).to_have_text("Copy account number")
    check_qr(page.locator("#qr").screenshot())
    page.keyboard.press("Escape")
    expect(page.locator("#donate")).not_to_be_visible()

    if width <= 900:
        page.click("#openMenu")
    page.click('nav a[href="#lich"]')
    expect(page.locator("#lich")).to_be_in_viewport()
    day = page.locator("#days button:enabled").first
    if day.count():
        day.click()
        expect(day).to_have_attribute("aria-pressed", "true")
        vietnamese.click()
        expect(page.locator("#days button[aria-pressed=true]")).to_have_count(1)
        assert "#lich" in page.url
        expect(page.locator("#matches")).to_contain_text("bản tin")
        page.click("#matches")
        expect(page.locator("#ban-tin")).to_be_in_viewport()
        page.click("#clear")
    page.click('[data-filter="done"]')
    english.click()
    expect(page.locator('[data-filter="done"]')).to_have_attribute("aria-pressed", "true")
    page.click('[data-filter="all"]')
    if page.is_visible("#more"):
        before = page.locator("article").count()
        page.click("#more")
        assert page.locator("article").count() > before

    page.click("#method")
    expect(page.locator("#modal-title")).to_have_text("Methodology")
    page.keyboard.press("Escape")
    vietnamese.click()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    page.click("#method")
    expect(page.locator("#modal-title")).to_have_text("Cách thống kê")
    page.keyboard.press("Escape")
    page.route("**/data.js", lambda route: route.abort())
    page.reload()
    expect(page.locator("#retry")).to_be_visible()
    english.click()
    expect(page.locator("#retry")).to_have_text("Try again")
    page.unroute("**/data.js")
    page.click("#retry")
    expect(page.locator("#dashboard")).to_be_visible()
    expect(page.locator("html")).to_have_attribute("lang", "en")
    assert not errors, errors
    page.close()
    print(f"{browser.browser_type.name} {width}×{height} OK", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--browser", choices=["chromium", "firefox", "webkit"], default="chromium")
    parser.add_argument("--executable")
    args = parser.parse_args()
    check_qr((SITE / "vietqr.png").read_bytes())
    handler = partial(QuietHandler, directory=str(SITE))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        engine = getattr(playwright, args.browser)
        browser = engine.launch(executable_path=args.executable)
        try:
            for width, height in [(1366, 768), (768, 1024), (390, 844), (320, 568), (844, 390)]:
                check_page(browser, f"http://127.0.0.1:{server.server_port}/", width, height)
        finally:
            browser.close()
            server.shutdown()

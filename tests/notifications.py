"""Run the browser against local snapshots, with no real system notifications."""
import argparse
import json
from datetime import datetime, timedelta
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import expect, sync_playwright

from ui import QuietHandler, SITE

DATA = json.loads((Path(__file__).parent / "fixtures/dashboard.json").read_text("utf-8"))
START = datetime.fromisoformat(DATA["updated"])


def check(browser, url):
    context = browser.new_context(viewport={"width": 390, "height": 844}, reduced_motion="reduce")
    errors = []
    context.on("weberror", lambda e: errors.append(str(e.error)))
    context.add_init_script("""
      window.received = [];
      window.requests = 0;
      window.Notification = class {
        static permission = 'default';
        static async requestPermission() { window.requests++; return this.permission = 'granted'; }
        constructor(title, options) { received.push([title, options.tag]); }
      };
    """)
    response = ["window.snapshot=" + json.dumps(DATA) + ";"]
    polls = []

    def serve(route):
        if "?" in route.request.url:
            polls.append(route.request.url)
        if response[0] is None:
            route.abort()
        else:
            route.fulfill(content_type="application/javascript", body=response[0])

    context.route("**/data.js*", serve)
    first, second = context.new_page(), context.new_page()
    first.clock.install(time=START)
    for page in [first, second]:
        page.set_default_timeout(5000)
        page.goto(url)
        expect(page.locator("#dashboard")).to_be_visible()
        expect(page.locator("#alertList li").first).to_be_attached()
        expect(page.locator("#unread")).to_be_hidden()
        assert page.evaluate("requests") == 0
    second.evaluate("Notification.permission = 'granted'")
    first.click("#bell")
    first.click("#desktopAlerts")
    first.click("#soundAlerts")
    first.click("#testAlert")
    first.wait_for_function("received.length === 1")
    assert first.evaluate("requests") == 1
    first.keyboard.press("Escape")
    expect(second.locator("#desktopAlerts")).to_have_attribute("aria-checked", "true")
    first.click('[data-filter="done"]')
    first.click("#prev")
    first.select_option("#period", "30")
    first.click('[data-language="en"]')
    when = (START + timedelta(minutes=4)).isoformat()
    row = dict(DATA["rows"][0], url="https://example.org/post", time=when, plan=False, done=True)
    current = dict(DATA, updated=when, rows=[row, *DATA["rows"]],
                   workflow={"trigger": "schedule", "id": "131"})
    response[0] = "window.snapshot=" + json.dumps(current) + ";"
    assert not polls
    first.clock.fast_forward(301000)  # The clock is shared by all pages in a context.
    for page in [first, second]:
        expect(page.locator("#unread")).to_have_text("1")
        expect(page.locator("#runLink")).to_have_attribute("href", url_for_run(131))
    assert len(polls) == 2, polls
    assert sum(page.evaluate("received.length") for page in [first, second]) == 2  # test + one new
    expect(first.locator("#period")).to_have_value("30")
    expect(first.locator("#month")).to_have_text("Nov 2026")
    expect(first.locator('[data-filter="done"]')).to_have_attribute("aria-pressed", "true")
    second.click("#bell")
    second.click("#markAll")
    expect(first.locator("#unread")).to_be_hidden()
    second.keyboard.press("Escape")
    first.reload()
    first.click("#bell")
    expect(first.locator("#soundAlerts")).to_have_attribute("aria-checked", "true")
    expect(first.locator("#unread")).to_be_hidden()
    assert first.evaluate("received.length") == 0
    first.keyboard.press("Escape")
    for value in (None, "window.badPublication = true;", 'window.snapshot={"updated":"bad"};'):
        response[0] = value
        first.click("#refresh")
        expect(first.locator("#nextCheck")).to_contain_text("Could not refresh")
        assert first.evaluate("window.snapshot.updated") == when
        assert not first.evaluate("!!window.badPublication")
    response[0] = "window.snapshot=" + json.dumps(DATA) + ";"
    first.click("#refresh")
    expect(first.locator("#nextCheck")).to_contain_text("Next check")
    assert first.evaluate("window.snapshot.updated") == when
    first.clock.fast_forward(91 * 60000)
    expect(first.locator("#health")).to_contain_text("outdated")
    denied = context.new_page()
    denied.add_init_script("""
        Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } });
        document.addEventListener('readystatechange', () => { Notification.permission = 'denied'; });
    """)
    denied.goto(url)
    denied.click("#bell")
    expect(denied.locator("#desktopAlerts")).to_be_disabled()
    expect(denied.locator("#memoryOnly")).to_be_visible()
    assert not errors, errors
    context.close()
    print("PASS: polling, two tabs, permission, sound, read state, stale data and recovery")


def url_for_run(run):
    return f"https://github.com/kenthudoan/gpt-reset-radar/actions/runs/{run}"


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--executable")
    args = parser.parse_args()
    handler = partial(QuietHandler, directory=str(SITE))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = playwright.chromium.launch(executable_path=args.executable)
        try:
            check(browser, f"http://127.0.0.1:{server.server_port}/")
        finally:
            browser.close()
            server.shutdown()

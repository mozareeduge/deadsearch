#!/usr/bin/env python3
"""Playwright checks for DeadSearch (tests/test_field.py).

Serves the repo root with http.server on a free port in a thread, then
checks desktop 1440x900 and mobile 390x844. Screenshots go to tests/shots/.
"""
import functools
import http.server
import os
import sys
import threading
import time
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

REPO_ROOT = Path(__file__).resolve().parent.parent
# Screenshots are saved to tests/shots/
SHOTS_DIR = REPO_ROOT / "tests" / "shots"

ENTITY_IDS = [
    "CEMETERY_ORG",
    "SECTION",
    "ROW_IN_SECTION",
    "GRAVE",
    "BURIAL",
    "DECEASED",
    "ROUTE_TARGET",
    "MATCH",
    "SEARCH_QUERY",
    "VISITOR",
]

INDICES = ["Betweenness", "Degree", "PageRank", "Harmonic", "K-core"]

VIEWPORTS = [
    {"name": "desktop", "width": 1440, "height": 900},
    {"name": "mobile", "width": 390, "height": 844},
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        return


def start_server():
    """Serve repo root with http.server on a free port in a thread."""
    handler = functools.partial(QuietHandler, directory=str(REPO_ROOT))
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, f"http://127.0.0.1:{port}/"


def is_localhost(url):
    try:
        parsed = urlparse(url)
    except Exception:
        return False
    if parsed.scheme in ("data", "blob", "about"):
        return True
    return parsed.hostname in ("localhost", "127.0.0.1", "::1", "")


def find_index_button(page, name):
    try:
        loc = page.get_by_role("button", name=name)
        if loc.count() > 0:
            return loc.first
    except Exception:
        pass
    for selector in (
        f'[aria-pressed]:has-text("{name}")',
        f'button:has-text("{name}"), [role="button"]:has-text("{name}")',
    ):
        try:
            loc = page.locator(selector)
            if loc.count() > 0:
                return loc.first
        except Exception:
            continue
    return None


def find_entity_button(page, entity_id):
    try:
        loc = page.locator(f'[aria-label="{entity_id}"]')
        if loc.count() > 0:
            return loc.first
    except Exception:
        pass
    try:
        loc = page.get_by_role("button", name=entity_id)
        if loc.count() > 0:
            return loc.first
    except Exception:
        pass
    return None


def safe_click(locator):
    try:
        locator.click(timeout=5000)
    except Exception:
        locator.click(timeout=5000, force=True)


def wait_for_hash(page, expected, timeout_ms=4000):
    deadline = time.time() + timeout_ms / 1000.0
    while time.time() < deadline:
        try:
            if page.evaluate("window.location.hash") == expected:
                return True
        except Exception:
            pass
        page.wait_for_timeout(100)
    try:
        return page.evaluate("window.location.hash") == expected
    except Exception:
        return False


def wait_for_hash_not(page, unwanted, timeout_ms=4000):
    deadline = time.time() + timeout_ms / 1000.0
    while time.time() < deadline:
        try:
            if page.evaluate("window.location.hash") != unwanted:
                return True
        except Exception:
            pass
        page.wait_for_timeout(100)
    try:
        return page.evaluate("window.location.hash") != unwanted
    except Exception:
        return False


def text_is_shown(page, text):
    try:
        loc = page.get_by_text(text)
        count = loc.count()
        for i in range(count):
            try:
                if loc.nth(i).is_visible():
                    return True
            except Exception:
                continue
    except Exception:
        pass
    js = """
(t) => {
  if (!document.body) return false;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
  let node;
  while ((node = walker.nextNode())) {
    if (node.nodeValue && node.nodeValue.includes(t)) {
      const el = node.parentElement;
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const style = window.getComputedStyle(el);
      if (rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden' && style.opacity !== '0') return true;
    }
  }
  return false;
}
"""
    try:
        if page.evaluate(js, text):
            return True
    except Exception:
        pass
    try:
        return bool(
            page.evaluate(
                "(t) => !!(document.body && document.body.innerText && document.body.innerText.includes(t))",
                text,
            )
        )
    except Exception:
        return False


def main():
    failures = []
    passes = []

    def check(name, ok, detail=""):
        status = "PASS" if ok else "FAIL"
        line = f"{status}: {name}"
        if detail:
            line += f" ({detail})"
        print(line, flush=True)
        if ok:
            passes.append(name)
        else:
            failures.append(name)
        return ok

    SHOTS_DIR.mkdir(parents=True, exist_ok=True)
    server, base_url = start_server()
    try:
        launch_kwargs = {"args": ["--no-sandbox", "--disable-dev-shm-usage"]}
        chromium_path = os.environ.get("CHROMIUM_PATH")
        if chromium_path:
            launch_kwargs["executable_path"] = chromium_path
        try:
            with sync_playwright() as p:
                browser = p.chromium.launch(**launch_kwargs)
                try:
                    for cfg in VIEWPORTS:
                        label = cfg["name"]
                        width = cfg["width"]
                        height = cfg["height"]
                        context = browser.new_context(
                            viewport={"width": width, "height": height}
                        )
                        page = context.new_page()
                        page.set_default_timeout(10000)
                        console_errors = []
                        page_errors = []
                        request_urls = []

                        def on_console(msg):
                            if msg.type == "error" and "favicon" not in msg.text.lower():
                                console_errors.append(msg.text)

                        def on_pageerror(err):
                            page_errors.append(str(err))

                        def on_request(req):
                            request_urls.append(req.url)

                        page.on("console", on_console)
                        page.on("pageerror", on_pageerror)
                        page.on("request", on_request)
                        try:
                            loaded = True
                            load_detail = ""
                            try:
                                page.goto(base_url, wait_until="load")
                                page.wait_for_timeout(600)
                            except Exception as exc:
                                loaded = False
                                load_detail = str(exc)
                            check(f"{label}: page loads", loaded, load_detail)
                            try:
                                page.screenshot(
                                    path=str(SHOTS_DIR / f"{label}-field.png")
                                )
                            except Exception:
                                pass
                            errors_now = console_errors + page_errors
                            check(
                                f"{label}: page loads without console errors",
                                loaded and not errors_now,
                                "; ".join(errors_now[:3]),
                            )

                            # Exactly 10 role=button elements with entity aria-label.
                            # Count both explicit [role="button"] and native <button>.
                            entity_count = -1
                            try:
                                entity_count = page.evaluate(
                                    """(ids) => {
  const els = Array.from(document.querySelectorAll('[role="button"], button'));
  const seen = new Set();
  let n = 0;
  for (const el of els) {
    if (seen.has(el)) continue;
    seen.add(el);
    const a = el.getAttribute('aria-label');
    if (a && ids.includes(a)) n++;
  }
  return n;
}""",
                                    ENTITY_IDS,
                                )
                            except Exception as exc:
                                check(
                                    f"{label}: entity count evaluation",
                                    False,
                                    str(exc),
                                )
                            check(
                                f"{label}: exactly 10 elements with role=button whose aria-label is an entity id",
                                entity_count == 10,
                                f"count={entity_count}",
                            )

                            # 9 relation threads: class 'thread' or data-edge.
                            thread_count = -1
                            try:
                                thread_count = page.evaluate(
                                    "() => document.querySelectorAll('.thread, [data-edge]').length"
                                )
                            except Exception as exc:
                                check(
                                    f"{label}: thread count evaluation",
                                    False,
                                    str(exc),
                                )
                            check(
                                f"{label}: 9 relation threads (elements with class 'thread' or data-edge)",
                                thread_count == 9,
                                f"count={thread_count}",
                            )

                            # Clicking each index button sets aria-pressed.
                            for index_name in INDICES:
                                ok = False
                                detail = ""
                                loc = find_index_button(page, index_name)
                                if loc is None:
                                    detail = "index button not found"
                                else:
                                    try:
                                        safe_click(loc)
                                        deadline = time.time() + 4
                                        while time.time() < deadline:
                                            try:
                                                if loc.get_attribute("aria-pressed") == "true":
                                                    ok = True
                                                    break
                                            except Exception:
                                                pass
                                            page.wait_for_timeout(100)
                                        if ok:
                                            page.wait_for_timeout(950)
                                        else:
                                            try:
                                                detail = f"aria-pressed={loc.get_attribute('aria-pressed')!r}"
                                            except Exception as exc:
                                                detail = str(exc)
                                    except Exception as exc:
                                        detail = str(exc)
                                check(
                                    f"{label}: clicking index '{index_name}' sets aria-pressed",
                                    ok,
                                    detail,
                                )

                            # Enter on DECEASED sets hash and shows txtFatherName.
                            hash_ok = False
                            text_ok = False
                            detail = ""
                            entity_loc = find_entity_button(page, "DECEASED")
                            if entity_loc is None:
                                detail = "DECEASED button not found"
                            else:
                                try:
                                    try:
                                        entity_loc.focus(timeout=5000)
                                    except Exception:
                                        pass
                                    try:
                                        entity_loc.press("Enter", timeout=5000)
                                    except Exception:
                                        page.keyboard.press("Enter")
                                    hash_ok = wait_for_hash(page, "#DECEASED", 4000)
                                    deadline = time.time() + 4
                                    while time.time() < deadline:
                                        if text_is_shown(page, "txtFatherName"):
                                            text_ok = True
                                            break
                                        page.wait_for_timeout(150)
                                    try:
                                        page.screenshot(
                                            path=str(
                                                SHOTS_DIR / f"{label}-deceased.png"
                                            )
                                        )
                                    except Exception:
                                        pass
                                    if not hash_ok:
                                        try:
                                            detail = f"hash={page.evaluate('window.location.hash')!r}"
                                        except Exception as exc:
                                            detail = str(exc)
                                    elif not text_ok:
                                        detail = "txtFatherName not shown"
                                except Exception as exc:
                                    detail = str(exc)
                            check(
                                f"{label}: pressing Enter on DECEASED sets location.hash '#DECEASED'",
                                hash_ok,
                                detail,
                            )
                            check(
                                f"{label}: pressing Enter on DECEASED shows text txtFatherName",
                                text_ok,
                                detail if not text_ok else "",
                            )

                            # Escape returns.
                            escape_ok = False
                            detail = ""
                            try:
                                if not hash_ok:
                                    detail = "was not in DECEASED before Escape"
                                else:
                                    page.keyboard.press("Escape")
                                    escape_ok = wait_for_hash_not(
                                        page, "#DECEASED", 4000
                                    )
                                    page.wait_for_timeout(300)
                                    try:
                                        current = page.evaluate(
                                            "window.location.hash"
                                        )
                                        escape_ok = (
                                            escape_ok and current != "#DECEASED"
                                        )
                                        if not escape_ok:
                                            detail = f"hash={current!r}"
                                    except Exception as exc:
                                        detail = str(exc)
                            except Exception as exc:
                                detail = str(exc)
                            check(
                                f"{label}: Escape returns from DECEASED",
                                escape_ok,
                                detail,
                            )

                            # No network request leaves localhost.
                            external = [
                                u for u in request_urls if not is_localhost(u)
                            ]
                            check(
                                f"{label}: no network request leaves localhost",
                                not external,
                                "; ".join(external[:3]),
                            )

                            errors_final = console_errors + page_errors
                            check(
                                f"{label}: no console errors after interactions",
                                not errors_final,
                                "; ".join(errors_final[:3]),
                            )
                        except Exception as exc:
                            check(
                                f"{label}: checks complete without exception",
                                False,
                                str(exc),
                            )
                            try:
                                page.screenshot(
                                    path=str(SHOTS_DIR / f"{label}-field.png")
                                )
                            except Exception:
                                pass
                        finally:
                            try:
                                context.close()
                            except Exception:
                                pass

                    # Research annex.
                    try:
                        context = browser.new_context(
                            viewport={"width": 1440, "height": 900}
                        )
                        page = context.new_page()
                        page.set_default_timeout(10000)
                        research_url = base_url + "research/index.html"
                        loaded = True
                        detail = ""
                        try:
                            page.goto(research_url, wait_until="load")
                            page.wait_for_timeout(500)
                        except Exception as exc:
                            loaded = False
                            detail = str(exc)
                        check(
                            "research: research/index.html loads",
                            loaded,
                            detail,
                        )
                        content = ""
                        text_content = ""
                        try:
                            content = page.content()
                        except Exception:
                            pass
                        try:
                            text_content = page.evaluate(
                                "document.body ? document.body.innerText : ''"
                            )
                        except Exception:
                            pass
                        combined = content + "\n" + text_content
                        check(
                            "research: contains '23/36'",
                            "23/36" in combined,
                        )
                        check(
                            "research: contains '176'",
                            "176" in combined,
                        )
                        try:
                            page.screenshot(
                                path=str(SHOTS_DIR / "research.png")
                            )
                        except Exception:
                            pass
                        try:
                            context.close()
                        except Exception:
                            pass
                    except Exception as exc:
                        check(
                            "research: research/index.html loads",
                            False,
                            str(exc),
                        )
                        check("research: contains '23/36'", False, str(exc))
                        check("research: contains '176'", False, str(exc))
                finally:
                    browser.close()
        except Exception as exc:
            check("browser launches / test run completes", False, str(exc))
    finally:
        server.shutdown()
        server.server_close()

    print(f"SUMMARY: {len(passes)} passed, {len(failures)} failed", flush=True)
    for name in failures:
        print(f"FAILED: {name}", flush=True)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())

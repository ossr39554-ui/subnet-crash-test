import os
import sys
import time
import threading
import functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DIST_DIR = ROOT / "dist"
OUT_DIR = ROOT / "presentation" / "assets" / "ui"
OUT_DIR.mkdir(parents=True, exist_ok=True)


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server(directory: Path):
    handler = functools.partial(QuietHandler, directory=str(directory))
    server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    return server, port


def main():
    if not DIST_DIR.exists():
        print(f"ERROR: {DIST_DIR} does not exist.", file=sys.stderr)
        sys.exit(1)

    server, port = start_server(DIST_DIR)
    url = f"http://127.0.0.1:{port}/"
    print(f"Serving built main product from {DIST_DIR} at {url}")

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            context = browser.new_context(
                viewport={"width": 1440, "height": 900},
                device_scale_factor=2,
                color_scheme="dark",
            )
            page = context.new_page()
            page.goto(url, wait_until="networkidle")
            page.wait_for_timeout(600)

            # 1. Overview (Mechanism A)
            page.screenshot(path=str(OUT_DIR / "overview-a.png"))
            print("Captured overview-a.png")

            # 2. Mechanism Designer (机制设计)
            page.get_by_role("button", name="机制设计").click()
            page.wait_for_timeout(450)
            page.screenshot(path=str(OUT_DIR / "designer-a.png"))
            print("Captured designer-a.png")

            # 3. Miner Simulation (矿工模拟)
            page.get_by_role("button", name="矿工模拟").click()
            page.wait_for_timeout(550)
            page.screenshot(path=str(OUT_DIR / "miners-a.png"))
            print("Captured miners-a.png")

            # 4. Adversarial Testing (攻击诊断) - top static + adaptive
            page.get_by_role("button", name="攻击诊断").click()
            page.wait_for_timeout(500)
            page.screenshot(path=str(OUT_DIR / "testing-a.png"))
            print("Captured testing-a.png")

            # Scroll to Adaptive Exploit Finder card and capture
            adaptive_heading = page.locator("section, article").filter(has_text="180 个候选策略").first
            if adaptive_heading.count() > 0:
                adaptive_heading.scroll_into_view_if_needed()
                page.wait_for_timeout(350)
                page.screenshot(path=str(OUT_DIR / "adaptive-a.png"))
                print("Captured adaptive-a.png")

            # 5. Click Batch Stress Test (批量压力测试) and capture 324 results
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(200)
            page.locator("button.stress-button").first.click()
            page.wait_for_timeout(1200)
            page.screenshot(path=str(OUT_DIR / "stress-a.png"))
            print("Captured stress-a.png")

            # 6. Switch to Mechanism B -> Comparison (对比分析) -> Single & Batch Regression
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(200)
            page.locator("button", has_text="候选缓解机制").first.click()
            page.wait_for_timeout(400)
            page.get_by_role("button", name="对比分析").click()
            page.wait_for_timeout(500)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(250)
            page.screenshot(path=str(OUT_DIR / "comparison-single-ab.png"))
            print("Captured comparison-single-ab.png")

            reg_btn = page.locator("button", has_text="运行批量回归").first
            if reg_btn.count() == 0:
                reg_btn = page.locator("button", has_text="批量回归").first
            if reg_btn.count() > 0:
                reg_btn.scroll_into_view_if_needed()
                reg_btn.click()
                page.wait_for_timeout(1200)
                page.evaluate("window.scrollBy(0, 260)")
                page.wait_for_timeout(300)
            page.screenshot(path=str(OUT_DIR / "comparison-ab.png"))
            print("Captured comparison-ab.png")

            browser.close()
    finally:
        server.shutdown()

    print("All UI assets captured successfully in", OUT_DIR)


if __name__ == "__main__":
    main()

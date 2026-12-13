"""
Verifies the built offline presentation player in headless Chromium at 1920x1080 and 1280x720,
captures 32 deterministic keyframes across all 8 scenes via window.__SUBNET_FILM__.renderAt(t),
and generates presentation/storyboard-contact-sheet.png.
"""
import functools
import json
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

PRES_DIR = Path(__file__).resolve().parents[1]
DIST_DIR = PRES_DIR / "dist"
FRAMES_DIR = PRES_DIR / "assets" / "keyframes"
FRAMES_DIR.mkdir(parents=True, exist_ok=True)
CONTACT_SHEET = PRES_DIR / "storyboard-contact-sheet.png"
REPORT_JSON = PRES_DIR / "assets" / "verification-report.json"

KEYFRAMES = [
    # Scene 01 (0–12s)
    (2.4, "S01 · 00:02.4 · Crash Approach"),
    (3.8, "S01 · 00:03.8 · Barrier Impact"),
    (7.4, "S01 · 00:07.4 · Morph to Network"),
    (10.0, "S01 · 00:10.0 · AI Incentive Question"),
    # Scene 02 (12–35s)
    (15.0, "S02 · 00:15.0 · Honest Model"),
    (24.8, "S02 · 00:24.8 · 4 Preset Strategies"),
    (30.8, "S02 · 00:30.8 · 91.63% & 43.74"),
    (33.2, "S02 · 00:33.2 · Core Thesis"),
    # Scene 03 (35–48s)
    (37.6, "S03 · 00:37.6 · Brand Debut"),
    (41.2, "S03 · 00:41.2 · Real UI Designer"),
    (43.2, "S03 · 00:43.2 · Real UI Overview"),
    (46.8, "S03 · 00:46.8 · Real UI Stress & Flow"),
    # Scene 04 (48–65s)
    (50.8, "S04 · 00:50.8 · 1 vs 10 Question"),
    (56.6, "S04 · 00:56.6 · Fair Controls 1-2"),
    (59.6, "S04 · 00:59.6 · All 3 Fair Controls"),
    (63.2, "S04 · 01:03.2 · Net Profit = R - C"),
    # Scene 05 (65–95s)
    (68.2, "S05 · 01:08.2 · Unknown Strategy?"),
    (76.2, "S05 · 01:16.2 · 180 Grid Scan"),
    (83.6, "S05 · 01:23.6 · Obj A: 825.17"),
    (91.8, "S05 · 01:31.8 · Obj C: +75.13"),
    # Scene 06 (95–120s)
    (99.8, "S06 · 01:39.8 · 5 Vars -> 324"),
    (107.6, "S06 · 01:47.6 · 324/324 FAIL"),
    (115.6, "S06 · 01:55.6 · Boundary n = 11"),
    (118.4, "S06 · 01:58.4 · Proof Bridge"),
    # Scene 07 (120–150s)
    (125.0, "S07 · 02:05.0 · Mechanism A -> B"),
    (129.0, "S07 · 02:09.0 · 43.74 -> 960.00"),
    (132.0, "S07 · 02:12.0 · 91.63% -> 0%"),
    (134.8, "S07 · 02:14.8 · 0/4 -> 4/4 PASS"),
    (142.2, "S07 · 02:22.2 · CLIMAX 324 PASS"),
    (147.6, "S07 · 02:27.6 · Adaptive 59 -> 0"),
    # Scene 08 (150–165s)
    (153.1, "S08 · 02:33.1 · UI + 58 Tests"),
    (163.0, "S08 · 02:43.0 · Closing Brand Lockup"),
]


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
        print("ERROR: presentation/dist does not exist. Build first.", file=sys.stderr)
        sys.exit(1)

    server, port = start_server(DIST_DIR)
    base_url = f"http://127.0.0.1:{port}/"
    console_errors = []
    page_errors = []
    external_requests = []
    interaction_checks = {}

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()

            # 1. Interactive Preview Mode check at 1920x1080 and 1280x720
            for label, vp in [("1920x1080", {"width": 1920, "height": 1080}), ("1280x720", {"width": 1280, "height": 720})]:
                ctx = browser.new_context(viewport=vp, color_scheme="dark")
                page = ctx.new_page()
                page.on("console", lambda m: console_errors.append(f"[{label}] {m.text}") if m.type == "error" else None)
                page.on("pageerror", lambda e: page_errors.append(f"[{label}] {e}"))
                page.on(
                    "request",
                    lambda r: external_requests.append(r.url)
                    if not (r.url.startswith(f"http://127.0.0.1:{port}") or r.url.startswith("data:"))
                    else None,
                )
                page.goto(base_url, wait_until="networkidle")
                page.wait_for_timeout(300)

                # Test keyboard shortcuts: Space play/pause, ArrowRight, PageDown, M mute, R replay, P presentation mode
                page.keyboard.press("ArrowRight")
                page.wait_for_timeout(100)
                t_after_right = page.evaluate("window.__SUBNET_FILM__.getTime()")

                page.keyboard.press("PageDown")
                page.wait_for_timeout(100)
                scene_after_pgdn = page.evaluate("window.__SUBNET_FILM__.getSceneAt(window.__SUBNET_FILM__.getTime())")

                page.keyboard.press("Space")
                page.wait_for_timeout(350)
                page.keyboard.press("Space")
                t_after_play = page.evaluate("window.__SUBNET_FILM__.getTime()")

                page.keyboard.press("KeyM")
                page.keyboard.press("KeyR")
                page.wait_for_timeout(150)
                page.keyboard.press("Space")  # pause after replay

                # Capture Preview Mode UI screenshot at 1280x720 for verification
                if label == "1280x720":
                    page.evaluate("window.__SUBNET_FILM__.renderAt(142.2)")
                    page.wait_for_timeout(120)
                    page.screenshot(path=str(FRAMES_DIR / "preview-mode-1280x720.png"))

                # Test presentation mode hides control dock
                page.keyboard.press("KeyP")
                page.wait_for_timeout(120)
                dock_count_pres = page.locator(".control-dock").count()
                page.keyboard.press("Escape")
                page.wait_for_timeout(120)
                dock_count_prev = page.locator(".control-dock").count()

                interaction_checks[label] = {
                    "tAfterArrowRight": round(t_after_right, 2),
                    "sceneAfterPageDown": scene_after_pgdn,
                    "playedForward": t_after_play > 12.0,
                    "dockHiddenInPresentation": dock_count_pres == 0,
                    "dockVisibleInPreview": dock_count_prev == 1,
                }
                ctx.close()

            # 2. Deterministic 1920x1080 Keyframe Capture (?export=1)
            ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, color_scheme="dark")
            page = ctx.new_page()
            page.on("console", lambda m: console_errors.append(f"[export] {m.text}") if m.type == "error" else None)
            page.on("pageerror", lambda e: page_errors.append(f"[export] {e}"))
            page.goto(f"{base_url}?export=1", wait_until="networkidle")
            page.wait_for_timeout(400)

            captured_paths = []
            for idx, (ts, title) in enumerate(KEYFRAMES):
                page.evaluate(f"window.__SUBNET_FILM__.renderAt({ts})")
                page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
                out_file = FRAMES_DIR / f"kf-{idx + 1:02d}.png"
                page.screenshot(path=str(out_file))
                captured_paths.append((out_file, title))

            ctx.close()
            browser.close()
    finally:
        server.shutdown()

    # 3. Compose 4 x 8 Contact Sheet (2640 x 3200 px)
    cols = 4
    rows = 8
    thumb_w = 640
    thumb_h = 360
    pad = 16
    label_h = 32
    header_h = 84

    sheet_w = pad + cols * (thumb_w + pad)
    sheet_h = header_h + pad + rows * (thumb_h + label_h + pad)
    sheet = Image.new("RGB", (sheet_w, sheet_h), (9, 11, 14))
    draw = ImageDraw.Draw(sheet)

    draw.text((pad, 24), "SUBNET CRASH TEST — STORYBOARD CONTACT SHEET (32 KEYFRAMES · 165s · 1920x1080 @ 30fps)", fill=(245, 245, 247))
    draw.text((pad, 52), "Deterministic renderAt(t) Verification · All 8 Scenes · Offline Production Build", fill=(161, 161, 170))

    for idx, (img_path, title) in enumerate(captured_paths):
        r = idx // cols
        c = idx % cols
        x = pad + c * (thumb_w + pad)
        y = header_h + pad + r * (thumb_h + label_h + pad)

        img = Image.open(img_path).resize((thumb_w, thumb_h), Image.Resampling.LANCZOS)
        sheet.paste(img, (x, y))
        draw.rectangle([x, y, x + thumb_w - 1, y + thumb_h - 1], outline=(42, 48, 62), width=1)
        draw.rectangle([x, y + thumb_h, x + thumb_w - 1, y + thumb_h + label_h], fill=(18, 22, 28))
        draw.text((x + 10, y + thumb_h + 9), title, fill=(212, 212, 218))

    sheet.save(str(CONTACT_SHEET), optimize=True)

    report = {
        "keyframesCaptured": len(captured_paths),
        "contactSheet": str(CONTACT_SHEET),
        "consoleErrors": console_errors,
        "pageErrors": page_errors,
        "externalRequests": external_requests,
        "interactions": interaction_checks,
    }
    REPORT_JSON.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(report, indent=2, ensure_ascii=False))
    if console_errors or page_errors or external_requests:
        sys.exit(1)


if __name__ == "__main__":
    main()

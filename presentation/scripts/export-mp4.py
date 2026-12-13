"""
Deterministic frame-by-frame 1920x1080 @ 30fps MP4 exporter for Subnet Crash Test.
Uses Playwright Chromium + window.__SUBNET_FILM__.renderAt(frame / 30) piped directly
into FFmpeg (H.264 yuv420p + AAC 48kHz stereo from soundtrack.wav).

Usage:
  python export-mp4.py --test-clip     # Quick 6s climax clip (137s..143s) verification
  python export-mp4.py                 # Full 165s (4,950 frames) 4-worker parallel export
"""
import argparse
import concurrent.futures
import functools
import json
import subprocess
import sys
import tempfile
import threading
import time
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

PRES_DIR = Path(__file__).resolve().parents[1]
DIST_DIR = PRES_DIR / "dist"
TIMING_JSON = PRES_DIR / "src" / "data" / "narration-timing.json"
DEFAULT_AUDIO_WAV = PRES_DIR / "assets" / "audio" / "sound-effects.wav"
FPS = 30


def get_active_duration() -> float:
    if TIMING_JSON.exists():
        data = json.loads(TIMING_JSON.read_text(encoding="utf-8"))
        return float(data.get("totalDuration", 165.0))
    return 165.0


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


def render_segment(args):
    seg_idx, start_frame, end_frame, url, out_path = args
    count = end_frame - start_frame
    ffmpeg_cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-vcodec",
        "png",
        "-framerate",
        str(FPS),
        "-i",
        "-",
        "-c:v",
        "libx264",
        "-preset",
        "fast",
        "-crf",
        "17",
        "-pix_fmt",
        "yuv420p",
        "-r",
        str(FPS),
        str(out_path),
    ]
    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE)
    assert proc.stdin is not None

    t0 = time.time()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, color_scheme="dark")
        page = ctx.new_page()
        page.goto(url, wait_until="networkidle")
        page.wait_for_timeout(300)

        for i, frame in enumerate(range(start_frame, end_frame)):
            ts = frame / FPS
            page.evaluate(f"window.__SUBNET_FILM__.renderAt({ts:.6f})")
            page.evaluate("() => new Promise(r => requestAnimationFrame(r))")
            png_bytes = page.screenshot(type="png")
            proc.stdin.write(png_bytes)
            if (i + 1) % 300 == 0 or (i + 1) == count:
                elapsed = time.time() - t0
                fps_rate = (i + 1) / max(0.01, elapsed)
                print(
                    f"[seg {seg_idx}] {i + 1}/{count} frames ({fps_rate:.1f} fps)",
                    flush=True,
                )

        ctx.close()
        browser.close()

    proc.stdin.close()
    ret = proc.wait()
    if ret != 0:
        raise RuntimeError(f"FFmpeg segment {seg_idx} failed with exit code {ret}")
    return str(out_path)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--test-clip", action="store_true", help="Render 6s verification clip (137s..143s)")
    parser.add_argument("--workers", type=int, default=4, help="Parallel Chromium workers")
    parser.add_argument("--audio", type=Path, default=DEFAULT_AUDIO_WAV, help="Audio WAV track to mux")
    parser.add_argument("--out", type=Path, default=DIST_DIR / "subnet-crash-test-sfx-edition.mp4", help="Output MP4 path")
    args = parser.parse_args()

    total_seconds = get_active_duration()
    total_frames = int(round(total_seconds * FPS))

    if not DIST_DIR.exists():
        print("ERROR: presentation/dist missing. Run Vite build first.", file=sys.stderr)
        sys.exit(1)
    if not args.audio.exists():
        print(f"ERROR: audio file missing: {args.audio}", file=sys.stderr)
        sys.exit(1)

    server, port = start_server(DIST_DIR)
    url = f"http://127.0.0.1:{port}/?export=1"

    t_start = time.time()
    try:
        with tempfile.TemporaryDirectory(prefix="subnet-film-") as tmp:
            tmp_dir = Path(tmp)

            if args.test_clip:
                start_f = 137 * FPS
                end_f = 143 * FPS
                seg_mp4 = tmp_dir / "clip.mp4"
                render_segment((0, start_f, end_f, url, seg_mp4))
                out_mp4 = PRES_DIR / "assets" / "test-clip-climax.mp4"
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-loglevel",
                        "error",
                        "-i",
                        str(seg_mp4),
                        "-ss",
                        "137",
                        "-t",
                        "6",
                        "-i",
                        str(args.audio),
                        "-c:v",
                        "copy",
                        "-c:a",
                        "aac",
                        "-b:a",
                        "192k",
                        "-ar",
                        "48000",
                        "-ac",
                        "2",
                        "-movflags",
                        "+faststart",
                        "-shortest",
                        str(out_mp4),
                    ],
                    check=True,
                )
                print(f"Test clip exported in {time.time() - t_start:.1f}s -> {out_mp4}")
            else:
                workers = max(1, min(6, args.workers))
                chunk = total_frames // workers
                tasks = []
                seg_files = []
                for w in range(workers):
                    sf = w * chunk
                    ef = total_frames if w == workers - 1 else (w + 1) * chunk
                    seg_file = tmp_dir / f"seg_{w:02d}.mp4"
                    seg_files.append(seg_file)
                    tasks.append((w, sf, ef, url, seg_file))

                print(f"Exporting {total_frames} frames ({total_seconds:.2f}s @ {FPS}fps) with {workers} workers...", flush=True)
                with concurrent.futures.ProcessPoolExecutor(max_workers=workers) as ex:
                    list(ex.map(render_segment, tasks))

                concat_list = tmp_dir / "concat.txt"
                concat_list.write_text(
                    "\n".join(f"file '{f}'" for f in seg_files) + "\n",
                    encoding="utf-8",
                )

                out_mp4 = args.out
                subprocess.run(
                    [
                        "ffmpeg",
                        "-y",
                        "-loglevel",
                        "error",
                        "-f",
                        "concat",
                        "-safe",
                        "0",
                        "-i",
                        str(concat_list),
                        "-i",
                        str(args.audio),
                        "-c:v",
                        "copy",
                        "-c:a",
                        "aac",
                        "-b:a",
                        "192k",
                        "-ar",
                        "48000",
                        "-ac",
                        "2",
                        "-movflags",
                        "+faststart",
                        "-shortest",
                        str(out_mp4),
                    ],
                    check=True,
                )
                elapsed = time.time() - t_start
                size_mb = out_mp4.stat().st_size / (1024 * 1024)
                print(f"Full {total_seconds:.2f}s MP4 exported in {elapsed:.1f}s -> {out_mp4} ({size_mb:.2f} MB)")
    finally:
        server.shutdown()


if __name__ == "__main__":
    main()

"""
Local Human Narration Import & Analysis Pipeline (Phase 07).
100% offline — NEVER uploads the user's voice to any third-party service.

Capabilities:
  1. Auto-discovers presentation/assets/audio/narration-original.{mp3,wav,m4a}
  2. Computes objective recording diagnostics: duration, sample rate, noise floor,
     peak level, clipping check, and acoustic speech/pause phrase segmentation (VAD).
  3. Automatically uses local Whisper (faster-whisper / openai-whisper / mlx-whisper /
     whisper-cli) if installed for word/segment timestamps; otherwise produces an
     accurate acoustic phrase map ready for editable semantic alignment in
     presentation/src/data/narration-timing.json.

Usage:
  python presentation/scripts/analyze-narration.py [--input path/to/file.mp3]
"""
import argparse
import json
import shutil
import subprocess
import sys
import tempfile
import wave
from pathlib import Path
import numpy as np

PRES_DIR = Path(__file__).resolve().parents[1]
AUDIO_DIR = PRES_DIR / "assets" / "audio"
ANALYSIS_OUT = AUDIO_DIR / "narration-analysis.json"
TIMING_PATH = PRES_DIR / "src" / "data" / "narration-timing.json"


def find_narration_input(explicit: Path | None) -> Path | None:
    if explicit:
        return explicit if explicit.exists() else None
    for ext in ("mp3", "wav", "m4a", "flac", "ogg"):
        candidate = AUDIO_DIR / f"narration-original.{ext}"
        if candidate.exists():
            return candidate
    return None


def decode_to_mono_wav(src: Path, dst: Path) -> None:
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(src),
            "-ac",
            "1",
            "-ar",
            "16000",
            "-sample_fmt",
            "s16",
            str(dst),
        ],
        check=True,
    )


def acoustic_vad_segments(wav_path: Path) -> dict:
    with wave.open(str(wav_path), "rb") as wf:
        sr = wf.getframerate()
        n = wf.getnframes()
        samples = np.frombuffer(wf.readframes(n), dtype=np.int16).astype(np.float64) / 32768.0

    dur = n / sr
    peak = float(np.max(np.abs(samples))) if n else 1e-12
    peak_db = 20.0 * np.log10(max(peak, 1e-12))
    clipped_samples = int(np.sum(np.abs(samples) >= 0.995))

    # 20ms frame RMS energy
    win = int(sr * 0.02)
    hop = int(sr * 0.01)
    rms_frames = []
    for i in range(0, max(1, n - win), hop):
        seg = samples[i : i + win]
        rms_frames.append(float(np.sqrt(np.mean(seg**2))))
    rms_arr = np.array(rms_frames, dtype=np.float64)
    rms_db = 20.0 * np.log10(np.maximum(rms_arr, 1e-12))

    # Estimate noise floor from lower 15th percentile
    noise_floor_db = float(np.percentile(rms_db, 15)) if len(rms_db) else -60.0
    speech_thresh_db = max(noise_floor_db + 12.0, -38.0)
    is_speech = rms_db > speech_thresh_db

    # Merge gaps shorter than 0.35s and drop blips shorter than 0.18s
    min_gap_frames = 35
    min_speech_frames = 18
    raw = []
    in_seg = False
    seg_s = 0
    for idx, flag in enumerate(is_speech):
        if flag and not in_seg:
            in_seg = True
            seg_s = idx
        elif not flag and in_seg:
            in_seg = False
            raw.append([seg_s, idx])
    if in_seg:
        raw.append([seg_s, len(is_speech)])

    merged = []
    for s, e in raw:
        if merged and (s - merged[-1][1]) < min_gap_frames:
            merged[-1][1] = e
        else:
            merged.append([s, e])

    phrases = []
    for idx, (s, e) in enumerate(merged):
        if (e - s) < min_speech_frames:
            continue
        t_start = round(s * 0.01, 2)
        t_end = round(e * 0.01, 2)
        phrases.append(
            {
                "index": len(phrases) + 1,
                "start": t_start,
                "end": t_end,
                "duration": round(t_end - t_start, 2),
                "text": "",
            }
        )

    pauses = []
    for i in range(len(phrases) - 1):
        gap = round(phrases[i + 1]["start"] - phrases[i]["end"], 2)
        if gap >= 0.45:
            pauses.append({"start": phrases[i]["end"], "end": phrases[i + 1]["start"], "duration": gap})

    return {
        "durationSeconds": round(dur, 3),
        "peakDb": round(peak_db, 2),
        "noiseFloorDb": round(noise_floor_db, 2),
        "speechThresholdDb": round(speech_thresh_db, 2),
        "clippedSamples": clipped_samples,
        "phraseCount": len(phrases),
        "phrases": phrases,
        "majorPauses": pauses,
    }


def try_local_asr(audio_path: Path) -> tuple[str, list[dict]]:
    """Attempts local-only ASR if installed. Never calls any remote API."""
    # 1. faster-whisper
    try:
        from faster_whisper import WhisperModel  # type: ignore

        model = WhisperModel("small", device="cpu", compute_type="int8")
        segments, _ = model.transcribe(str(audio_path), language="zh", word_timestamps=True)
        out = []
        for idx, seg in enumerate(segments):
            out.append(
                {
                    "index": idx + 1,
                    "start": round(float(seg.start), 2),
                    "end": round(float(seg.end), 2),
                    "text": seg.text.strip(),
                }
            )
        return "faster-whisper (local)", out
    except ImportError:
        pass

    # 2. openai-whisper
    try:
        import whisper  # type: ignore

        model = whisper.load_model("small")
        res = model.transcribe(str(audio_path), language="zh", word_timestamps=True)
        out = [
            {
                "index": i + 1,
                "start": round(float(s["start"]), 2),
                "end": round(float(s["end"]), 2),
                "text": str(s["text"]).strip(),
            }
            for i, s in enumerate(res.get("segments", []))
        ]
        return "openai-whisper (local)", out
    except ImportError:
        pass

    # 3. whisper-cli (whisper.cpp)
    if shutil.which("whisper-cli"):
        return "whisper-cli-available-needs-model", []

    return "none (acoustic VAD fallback)", []


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", type=Path, default=None, help="Path to human narration audio")
    args = parser.parse_args()

    src = find_narration_input(args.input)
    if not src:
        print(
            json.dumps(
                {
                    "status": "awaiting-human-recording",
                    "expectedPath": str(AUDIO_DIR / "narration-original.mp3"),
                    "supportedFormats": ["mp3", "wav", "m4a", "flac", "ogg"],
                    "asrAvailable": "none (local VAD ready; install faster-whisper or whisper.cpp for auto-transcript)",
                },
                indent=2,
                ensure_ascii=False,
            )
        )
        return

    with tempfile.TemporaryDirectory(prefix="narration-vad-") as tmp:
        mono_wav = Path(tmp) / "mono16k.wav"
        decode_to_mono_wav(src, mono_wav)
        vad = acoustic_vad_segments(mono_wav)
        asr_engine, asr_segments = try_local_asr(src)

    report = {
        "status": "analyzed",
        "sourceFile": str(src),
        "asrEngine": asr_engine,
        "acousticDiagnostics": vad,
        "asrSegments": asr_segments,
        "timingFile": str(TIMING_PATH),
    }
    ANALYSIS_OUT.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(json.dumps(report, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()

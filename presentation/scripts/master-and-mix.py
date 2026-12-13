"""
Natural Human Voice Mastering + Envelope-Following Audio Ducking Mix Pipeline (Phase 07).
Preserves the original recording untouched and produces:
  1. presentation/assets/audio/narration-cleaned.wav  (natural voice polish, -15 LUFS)
  2. presentation/assets/audio/sound-effects.wav      (timing-aligned SFX master)
  3. presentation/assets/audio/final-mix.wav          (voice-priority ducked stereo mix, -15 LUFS / <= -1.0 dBTP)
  4. presentation/dist/subnet-crash-test-final.mp4    (when video input is supplied)

Usage:
  python presentation/scripts/master-and-mix.py [--narration path/to/narration-original.mp3] [--video path/to/video.mp4]
"""
import argparse
import json
import subprocess
import sys
import wave
from pathlib import Path
import numpy as np
from scipy.ndimage import uniform_filter1d

PRES_DIR = Path(__file__).resolve().parents[1]
AUDIO_DIR = PRES_DIR / "assets" / "audio"
DIST_DIR = PRES_DIR / "dist"
TIMING_PATH = PRES_DIR / "src" / "data" / "narration-timing.json"
SAMPLE_RATE = 48000


def find_narration(explicit: Path | None) -> Path | None:
    if explicit:
        return explicit if explicit.exists() else None
    for ext in ("mp3", "wav", "m4a", "flac", "ogg"):
        c = AUDIO_DIR / f"narration-original.{ext}"
        if c.exists():
            return c
    return None


def master_voice(src: Path, dst: Path) -> None:
    """
    Restrained, natural voice processing chain via FFmpeg:
    - High-pass 75 Hz (removes desk rumble without thinning voice)
    - Very light FFT noise reduction (8 dB max, avoids metallic artifacts)
    - Subtle de-mud (-1.5 dB @ 220 Hz), clarity (+1.8 dB @ 3.2 kHz), gentle de-ess (-1.5 dB @ 7.5 kHz)
    - Natural 2.4:1 dynamic smoothing preserving real breath & phrasing
    - EBU R128 loudness normalization to -15 LUFS, True Peak <= -1.5 dBTP
    """
    filter_chain = ",".join(
        [
            "highpass=f=75:p=2",
            "afftdn=nr=8:nf=-38:tn=1",
            "equalizer=f=220:t=q:w=1.2:g=-1.5",
            "equalizer=f=3200:t=q:w=1.4:g=1.8",
            "equalizer=f=7500:t=q:w=2.0:g=-1.5",
            "acompressor=threshold=-20dB:ratio=2.4:attack=12:release=140:makeup=3",
            "loudnorm=I=-15:TP=-1.5:LRA=8",
            "alimiter=limit=0.89:attack=5:release=50",
        ]
    )
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(src),
            "-af",
            filter_chain,
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "2",
            "-sample_fmt",
            "s16",
            str(dst),
        ],
        check=True,
    )


def load_stereo_wav(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as wf:
        ch = wf.getnchannels()
        n = wf.getnframes()
        raw = np.frombuffer(wf.readframes(n), dtype=np.int16).astype(np.float64) / 32768.0
    if ch == 1:
        return np.column_stack([raw, raw])
    return raw.reshape(-1, ch)[:, :2]


def save_stereo_wav(path: Path, stereo: np.ndarray) -> None:
    clipped = np.clip(stereo, -0.98, 0.98)
    interleaved = np.empty(len(clipped) * 2, dtype=np.int16)
    interleaved[0::2] = np.round(clipped[:, 0] * 32767.0).astype(np.int16)
    interleaved[1::2] = np.round(clipped[:, 1] * 32767.0).astype(np.int16)
    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(interleaved.tobytes())


def mix_with_smooth_ducking(
    voice_wav: Path,
    sfx_wav: Path,
    out_wav: Path,
    sfx_base_db: float = -4.5,
    duck_depth_db: float = -7.5,
) -> dict:
    """
    Voice-priority stereo mix with smooth envelope-following audio ducking:
    - Keeps narration front-and-center at full natural clarity.
    - Smoothly attenuates SFX by `duck_depth_db` during spoken phrases (80ms attack / 320ms release).
    - Allows SFX to bloom naturally during pauses (impact, 91.63%, climax 324 green sweep, outro).
    """
    voice = load_stereo_wav(voice_wav)
    sfx = load_stereo_wav(sfx_wav)
    total_n = max(len(voice), len(sfx))

    v_pad = np.zeros((total_n, 2), dtype=np.float64)
    s_pad = np.zeros((total_n, 2), dtype=np.float64)
    v_pad[: len(voice)] = voice
    s_pad[: len(sfx)] = sfx

    # Compute smooth voice activity envelope (RMS over 50ms, then asymmetric smooth)
    v_mono = 0.5 * (np.abs(v_pad[:, 0]) + np.abs(v_pad[:, 1]))
    env = uniform_filter1d(v_mono, size=int(0.06 * SAMPLE_RATE))
    # Map voice envelope above -34 dBFS (0.02) smoothly to [0, 1] duck amount
    speech_amount = np.clip((env - 0.015) / 0.045, 0.0, 1.0)
    # Smooth release/attack so ducking never pumps mechanically (~240ms window)
    duck_curve = uniform_filter1d(speech_amount, size=int(0.24 * SAMPLE_RATE))

    sfx_base_lin = 10.0 ** (sfx_base_db / 20.0)
    duck_lin = 10.0 ** ((duck_depth_db * duck_curve) / 20.0)
    sfx_gain = sfx_base_lin * duck_lin

    mixed = v_pad + s_pad * sfx_gain[:, None]
    # Soft broadcast safety ceiling (True Peak <= -1.0 dBTP)
    tmp_raw = out_wav.with_suffix(".raw.wav")
    save_stereo_wav(tmp_raw, mixed)
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-loglevel",
            "error",
            "-i",
            str(tmp_raw),
            "-af",
            "loudnorm=I=-15:TP=-1.2:LRA=9,alimiter=limit=0.87:attack=4:release=40",
            "-ar",
            str(SAMPLE_RATE),
            "-ac",
            "2",
            "-sample_fmt",
            "s16",
            str(out_wav),
        ],
        check=True,
    )
    tmp_raw.unlink(missing_ok=True)

    probe = subprocess.run(
        ["ffmpeg", "-i", str(out_wav), "-af", "ebur128=peak=true", "-f", "null", "-"],
        capture_output=True,
        text=True,
    )
    summary_lines = [line.strip() for line in probe.stderr.splitlines() if any(k in line for k in ("I:", "LRA:", "Peak:"))]
    return {"finalMixWav": str(out_wav), "durationSeconds": round(total_n / SAMPLE_RATE, 3), "ebur128": summary_lines[-4:]}


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--narration", type=Path, default=None)
    parser.add_argument("--use-cleaned", action="store_true", help="Use already-edited presentation/assets/audio/narration-cleaned.wav")
    parser.add_argument("--video", type=Path, default=None, help="Optional silent/rendered MP4 to mux final-mix.wav into")
    args = parser.parse_args()

    cleaned_wav = AUDIO_DIR / "narration-cleaned.wav"
    sfx_wav = AUDIO_DIR / "sound-effects.wav"
    final_mix = AUDIO_DIR / "final-mix.wav"

    if not args.use_cleaned:
        src = find_narration(args.narration)
        if not src:
            print("ERROR: No human narration file found at presentation/assets/audio/narration-original.{mp3,wav,m4a}.", file=sys.stderr)
            print("Record your narration using presentation/TELEPROMPTER.txt and place it there first.", file=sys.stderr)
            sys.exit(2)
        master_voice(src, cleaned_wav)
    elif not cleaned_wav.exists():
        print(f"ERROR: {cleaned_wav} not found. Run edit-narration.py first.", file=sys.stderr)
        sys.exit(2)
    # 2. Re-render SFX aligned to current narration-timing.json
    subprocess.run(
        [sys.executable, str(PRES_DIR / "scripts" / "render-audio.py"), "--timing", str(TIMING_PATH), "--out", str(sfx_wav)],
        check=True,
    )
    # 3. Mix voice + ducked SFX -> final-mix.wav
    stats = mix_with_smooth_ducking(cleaned_wav, sfx_wav, final_mix)

    # 4. Optionally mux into presentation/dist/subnet-crash-test-final.mp4
    if args.video and args.video.exists():
        out_mp4 = DIST_DIR / "subnet-crash-test-final.mp4"
        subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-loglevel",
                "error",
                "-i",
                str(args.video),
                "-i",
                str(final_mix),
                "-map",
                "0:v:0",
                "-map",
                "1:a:0",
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
        stats["finalMp4"] = str(out_mp4)

    print(json.dumps(stats, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()

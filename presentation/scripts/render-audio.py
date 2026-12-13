"""
Studio-grade deterministic offline stereo SFX synthesizer for Subnet Crash Test.
Uses numpy + scipy.signal for rich harmonic body, filtered tactile transients,
stereo width, subtle studio room tail, and broadcast-safe peak limiting.

Outputs:
  1. presentation/assets/audio/sound-effects.wav   (165s stereo 48kHz master SFX track)
  2. presentation/assets/audio/soundtrack.wav      (compatible alias copy)
  3. presentation/dist/sound-effects-preview.wav   (standalone audition reel of 10 key SFX)
"""
import argparse
import json
import shutil
import wave
from pathlib import Path
import numpy as np
from scipy.signal import butter, sosfilt

SAMPLE_RATE = 48000
CANONICAL_DURATION = 165.0

PRES_DIR = Path(__file__).resolve().parents[1]
AUDIO_DIR = PRES_DIR / "assets" / "audio"
DIST_DIR = PRES_DIR / "dist"
AUDIO_DIR.mkdir(parents=True, exist_ok=True)
DIST_DIR.mkdir(parents=True, exist_ok=True)

CANONICAL_CUES = [
    {"id": "s1-impact", "sceneId": "scene-01", "offset": 3.6, "time": 3.6, "kind": "impact", "gain": 1.0},
    {"id": "s1-connect", "sceneId": "scene-01", "offset": 7.4, "time": 7.4, "kind": "node-connect", "gain": 0.92},
    {"id": "s2-flow", "sceneId": "scene-02", "offset": 1.8, "time": 13.8, "kind": "reward-flow", "gain": 0.84},
    {"id": "s2-strategies", "sceneId": "scene-02", "offset": 6.2, "time": 18.2, "kind": "strategy-enter", "gain": 0.90},
    {"id": "s2-risk", "sceneId": "scene-02", "offset": 15.4, "time": 27.4, "kind": "risk-alert", "gain": 0.98},
    {"id": "s3-brand", "sceneId": "scene-03", "offset": 0.6, "time": 35.6, "kind": "brand-in", "gain": 0.95},
    {"id": "s4-question", "sceneId": "scene-04", "offset": 2.0, "time": 50.0, "kind": "caliper-click", "gain": 0.90},
    {"id": "s4-controls", "sceneId": "scene-04", "offset": 5.6, "time": 53.6, "kind": "controls-open", "gain": 0.88},
    {"id": "s5-scan", "sceneId": "scene-05", "offset": 6.5, "time": 71.5, "kind": "scan-sweep", "gain": 0.92},
    {"id": "s5-overall", "sceneId": "scene-05", "offset": 15.3, "time": 80.3, "kind": "confirm-a", "gain": 0.94},
    {"id": "s5-exploit", "sceneId": "scene-05", "offset": 22.3, "time": 87.3, "kind": "confirm-b", "gain": 0.96},
    {"id": "s6-matrix", "sceneId": "scene-06", "offset": 7.8, "time": 102.8, "kind": "matrix-expand", "gain": 0.92},
    {"id": "s6-fail", "sceneId": "scene-06", "offset": 11.6, "time": 106.6, "kind": "risk-verdict", "gain": 0.98},
    {"id": "s6-boundary", "sceneId": "scene-06", "offset": 19.4, "time": 114.4, "kind": "threshold-ping", "gain": 0.96},
    {"id": "s7-rules", "sceneId": "scene-07", "offset": 1.2, "time": 121.2, "kind": "rule-switch", "gain": 0.92},
    {"id": "s7-metrics", "sceneId": "scene-07", "offset": 7.5, "time": 127.5, "kind": "metric-lift", "gain": 0.92},
    {"id": "s7-regression", "sceneId": "scene-07", "offset": 17.7, "time": 137.7, "kind": "regression-pass", "gain": 1.0},
    {"id": "s7-adaptive-zero", "sceneId": "scene-07", "offset": 24.6, "time": 144.6, "kind": "verify-chime", "gain": 0.96},
    {"id": "s8-outro", "sceneId": "scene-08", "offset": 11.1, "time": 161.1, "kind": "brand-out", "gain": 0.96},
]

CANONICAL_SCENES = {
    "scene-01": (0.0, 12.0),
    "scene-02": (12.0, 35.0),
    "scene-03": (35.0, 48.0),
    "scene-04": (48.0, 65.0),
    "scene-05": (65.0, 95.0),
    "scene-06": (95.0, 120.0),
    "scene-07": (120.0, 150.0),
    "scene-08": (150.0, 165.0),
}


def make_env(n: int, attack_s: float, decay_rate: float = 5.0) -> np.ndarray:
    t = np.arange(n, dtype=np.float64) / SAMPLE_RATE
    env = np.zeros(n, dtype=np.float64)
    atk = max(1, int(attack_s * SAMPLE_RATE))
    if atk < n:
        env[:atk] = np.sin(0.5 * np.pi * np.linspace(0.0, 1.0, atk))
        dt = t[atk:] - t[atk]
        dur = max((n - atk) / SAMPLE_RATE, 0.005)
        env[atk:] = np.exp(-decay_rate * dt / dur)
    else:
        env[:] = np.linspace(0.0, 1.0, n)
    tail = min(int(0.012 * SAMPLE_RATE), n)
    if tail > 1:
        env[-tail:] *= np.linspace(1.0, 0.0, tail)
    return env


def synth_tone(
    dur: float,
    f0: float,
    f1: float,
    peak: float,
    attack: float = 0.008,
    decay: float = 5.2,
    harmonics: tuple[tuple[float, float], ...] = ((1.0, 1.0), (2.0, 0.28), (3.0, 0.09)),
    drive: float = 1.0,
) -> np.ndarray:
    n = max(1, int(dur * SAMPLE_RATE))
    t = np.arange(n, dtype=np.float64) / SAMPLE_RATE
    if abs(f1 - f0) < 1e-6:
        phase = 2.0 * np.pi * f0 * t
    else:
        ratio = max(20.0, f1) / max(20.0, f0)
        k = np.log(ratio) / max(dur, 1e-4)
        phase = 2.0 * np.pi * f0 * (np.exp(k * t) - 1.0) / k

    sig = np.zeros(n, dtype=np.float64)
    for mult, amp in harmonics:
        sig += amp * np.sin(phase * mult)
    if drive > 1.0:
        sig = np.tanh(sig * drive) / np.tanh(drive)
    max_v = np.max(np.abs(sig))
    if max_v > 1e-9:
        sig /= max_v
    return sig * make_env(n, attack, decay) * peak


def synth_filtered_noise(
    dur: float,
    low_hz: float,
    high_hz: float,
    peak: float,
    attack: float = 0.004,
    decay: float = 6.0,
    seed: int = 42,
) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = max(1, int(dur * SAMPLE_RATE))
    noise = rng.standard_normal(n)
    nyq = SAMPLE_RATE * 0.5
    lo = max(20.0, min(low_hz, nyq - 100.0)) / nyq
    hi = max(lo + 0.01, min(high_hz, nyq - 50.0) / nyq)
    sos = butter(4, [lo, hi], btype="bandpass", output="sos")
    filtered = sosfilt(sos, noise)
    max_v = np.max(np.abs(filtered))
    if max_v > 1e-9:
        filtered /= max_v
    return filtered * make_env(n, attack, decay) * peak


def add_mono(buf_l: np.ndarray, buf_r: np.ndarray, start_s: float, sig: np.ndarray, pan: float = 0.0) -> None:
    i0 = int(start_s * SAMPLE_RATE)
    if i0 < 0 or i0 >= len(buf_l):
        return
    i1 = min(len(buf_l), i0 + len(sig))
    seg = sig[: i1 - i0]
    gl = np.cos((pan + 1.0) * np.pi / 4.0)
    gr = np.sin((pan + 1.0) * np.pi / 4.0)
    buf_l[i0:i1] += seg * gl
    buf_r[i0:i1] += seg * gr


def render_cue(buf_l: np.ndarray, buf_r: np.ndarray, t0: float, kind: str, g: float) -> None:
    if kind == "impact":
        # Weighted low-end impact + laptop-audible mid-bass punch + metallic chassis + crisp transient
        add_mono(buf_l, buf_r, t0, synth_tone(0.68, 125, 38, 0.72 * g, 0.003, 4.6, ((1, 1.0), (2, 0.55), (3, 0.25)), drive=2.2), 0.0)
        add_mono(buf_l, buf_r, t0, synth_tone(0.28, 280, 92, 0.44 * g, 0.002, 5.8, ((1, 1.0), (2, 0.4)), drive=1.8), -0.06)
        add_mono(buf_l, buf_r, t0 + 0.004, synth_tone(0.24, 540, 480, 0.24 * g, 0.002, 6.2, ((1, 1.0), (2.76, 0.35))), 0.12)
        add_mono(buf_l, buf_r, t0, synth_filtered_noise(0.16, 450, 3200, 0.50 * g, 0.002, 7.5, seed=101), 0.0)
        add_mono(buf_l, buf_r, t0 + 0.015, synth_filtered_noise(0.32, 140, 900, 0.28 * g, 0.008, 5.0, seed=102), 0.05)

    elif kind == "node-connect":
        # Clean electronic connection triad with micro-click transients
        notes = [(0.0, 523.25, -0.22), (0.09, 659.25, 0.0), (0.18, 783.99, 0.22), (0.28, 1046.5, 0.0)]
        for dt, freq, pan in notes:
            add_mono(buf_l, buf_r, t0 + dt, synth_tone(0.65, freq, freq, 0.30 * g, 0.006, 5.0, ((1, 1.0), (2, 0.22), (4, 0.06))), pan)
            add_mono(buf_l, buf_r, t0 + dt, synth_filtered_noise(0.035, 2200, 6500, 0.16 * g, 0.002, 8.0, seed=int(freq)), pan)

    elif kind == "reward-flow":
        # Subtle silky data flow whoosh + gentle harmonic pulses
        add_mono(buf_l, buf_r, t0, synth_filtered_noise(1.05, 500, 2600, 0.18 * g, 0.22, 3.8, seed=201), -0.15)
        for i, freq in enumerate([392.0, 493.88, 587.33]):
            add_mono(buf_l, buf_r, t0 + i * 0.16, synth_tone(0.45, freq, freq * 1.01, 0.22 * g, 0.03, 4.5, ((1, 1.0), (2, 0.18))), -0.25 + i * 0.25)

    elif kind == "strategy-enter":
        # Four crisp sequential tactile mechanical clicks matching ST-001..ST-004 entering
        offsets = [(0.0, 620, -0.2), (1.9, 580, -0.07), (3.8, 540, 0.07), (5.7, 460, 0.2)]
        for idx, (dt, freq, pan) in enumerate(offsets):
            add_mono(buf_l, buf_r, t0 + dt, synth_tone(0.18, freq, freq * 0.86, 0.36 * g, 0.003, 6.2, ((1, 1.0), (2, 0.38), (3, 0.15))), pan)
            add_mono(buf_l, buf_r, t0 + dt, synth_filtered_noise(0.045, 1600, 5200, 0.24 * g, 0.002, 8.5, seed=300 + idx), pan)

    elif kind == "risk-alert":
        # Distinctive, restrained architectural risk alert (dissonant low-mid body + glass strike)
        add_mono(buf_l, buf_r, t0, synth_tone(1.15, 196.0, 185.0, 0.56 * g, 0.008, 4.2, ((1, 1.0), (2, 0.48), (3, 0.22)), drive=1.6), 0.0)
        add_mono(buf_l, buf_r, t0 + 0.02, synth_tone(0.95, 293.66, 277.18, 0.36 * g, 0.010, 4.8, ((1, 1.0), (2, 0.35))), -0.18)
        add_mono(buf_l, buf_r, t0 + 0.04, synth_tone(0.60, 587.33, 554.37, 0.26 * g, 0.005, 5.5, ((1, 1.0), (2, 0.25))), 0.18)
        add_mono(buf_l, buf_r, t0, synth_filtered_noise(0.11, 900, 3800, 0.28 * g, 0.002, 7.2, seed=401), 0.0)

    elif kind == "brand-in":
        # Confident architectural brand chord (C3, G3, C4, D4->E4 bloom)
        chord = [(0.0, 130.81, 0.42, 0.0), (0.04, 261.63, 0.38, -0.18), (0.10, 392.0, 0.34, 0.18), (0.16, 523.25, 0.30, -0.10), (0.24, 659.25, 0.24, 0.10)]
        for dt, freq, amp, pan in chord:
            add_mono(buf_l, buf_r, t0 + dt, synth_tone(1.85, freq, freq, amp * g, 0.07, 4.0, ((1, 1.0), (2, 0.24), (3, 0.08))), pan)
        add_mono(buf_l, buf_r, t0, synth_filtered_noise(0.65, 600, 3200, 0.14 * g, 0.18, 4.2, seed=501), 0.0)

    elif kind == "caliper-click":
        # Crisp measurement caliper double-click
        add_mono(buf_l, buf_r, t0, synth_tone(0.11, 1180, 880, 0.34 * g, 0.002, 7.0, ((1, 1.0), (2, 0.3))), -0.1)
        add_mono(buf_l, buf_r, t0, synth_filtered_noise(0.03, 2400, 7200, 0.26 * g, 0.001, 9.0, seed=601), -0.1)
        add_mono(buf_l, buf_r, t0 + 0.075, synth_tone(0.14, 1480, 1480, 0.26 * g, 0.002, 6.5, ((1, 1.0), (2, 0.2))), 0.1)

    elif kind == "controls-open":
        # Three measured telemetry locks matching the 3 fair comparison cards (53.6, 55.6, 57.7)
        for idx, (dt, freq) in enumerate([(0.0, 440.0), (2.05, 523.25), (4.10, 659.25)]):
            pan = -0.22 + idx * 0.22
            add_mono(buf_l, buf_r, t0 + dt, synth_tone(0.42, freq, freq, 0.32 * g, 0.006, 5.4, ((1, 1.0), (2, 0.26), (3, 0.08))), pan)
            add_mono(buf_l, buf_r, t0 + dt, synth_filtered_noise(0.035, 1800, 5600, 0.18 * g, 0.002, 8.5, seed=700 + idx), pan)

    elif kind == "scan-sweep":
        # Measured, tactile 12-step rhythmic discrete grid scan (structured, never frantic)
        freqs = [392, 440, 493.88, 523.25, 587.33, 659.25, 587.33, 659.25, 739.99, 783.99, 880.0, 987.77]
        for i, freq in enumerate(freqs):
            dt = i * 0.22
            pan = -0.32 + 0.64 * (i / (len(freqs) - 1))
            add_mono(buf_l, buf_r, t0 + dt, synth_tone(0.17, freq, freq, 0.28 * g, 0.004, 6.0, ((1, 1.0), (2, 0.28), (3, 0.09))), pan)
            add_mono(buf_l, buf_r, t0 + dt, synth_filtered_noise(0.025, 2200, 6800, 0.15 * g, 0.001, 9.0, seed=800 + i), pan)

    elif kind == "confirm-a":
        # Objective A confirmation lock (warm analytical fifth)
        add_mono(buf_l, buf_r, t0, synth_tone(0.45, 440.0, 440.0, 0.36 * g, 0.005, 5.2, ((1, 1.0), (2, 0.30), (3, 0.10))), -0.12)
        add_mono(buf_l, buf_r, t0 + 0.09, synth_tone(0.62, 659.25, 659.25, 0.34 * g, 0.006, 4.8, ((1, 1.0), (2, 0.25))), 0.12)
        add_mono(buf_l, buf_r, t0, synth_filtered_noise(0.035, 2000, 6000, 0.20 * g, 0.002, 8.0, seed=901), 0.0)

    elif kind == "confirm-b":
        # Objective C exploit lock (distinct higher precision interval)
        add_mono(buf_l, buf_r, t0, synth_tone(0.42, 523.25, 523.25, 0.36 * g, 0.005, 5.2, ((1, 1.0), (2, 0.32), (3, 0.12))), -0.14)
        add_mono(buf_l, buf_r, t0 + 0.09, synth_tone(0.68, 783.99, 739.99, 0.38 * g, 0.006, 4.6, ((1, 1.0), (2, 0.28))), 0.14)
        add_mono(buf_l, buf_r, t0, synth_filtered_noise(0.04, 1800, 5600, 0.22 * g, 0.002, 8.0, seed=951), 0.0)

    elif kind == "matrix-expand":
        # Precision digital matrix lattice unfolding (low harmonic foundation + structured ticks)
        add_mono(buf_l, buf_r, t0, synth_tone(2.2, 146.83, 164.81, 0.34 * g, 0.25, 3.8, ((1, 1.0), (2, 0.4), (3, 0.18)), drive=1.3), 0.0)
        for i in range(12):
            dt = i * 0.18
            f = 310 + i * 38
            pan = -0.35 + 0.70 * (i / 11.0)
            add_mono(buf_l, buf_r, t0 + dt, synth_tone(0.15, f, f * 0.98, 0.24 * g, 0.004, 6.2, ((1, 1.0), (2, 0.32))), pan)
            add_mono(buf_l, buf_r, t0 + dt, synth_filtered_noise(0.022, 1800, 5800, 0.14 * g, 0.002, 8.5, seed=1000 + i), pan)

    elif kind == "risk-verdict":
        # Stark 324/324 FAIL verdict confirmation
        add_mono(buf_l, buf_r, t0, synth_tone(1.25, 146.83, 138.59, 0.62 * g, 0.006, 4.0, ((1, 1.0), (2, 0.52), (3, 0.24)), drive=1.8), 0.0)
        add_mono(buf_l, buf_r, t0 + 0.025, synth_tone(0.90, 220.0, 207.65, 0.38 * g, 0.008, 4.6, ((1, 1.0), (2, 0.34))), -0.15)
        add_mono(buf_l, buf_r, t0, synth_filtered_noise(0.12, 650, 2600, 0.30 * g, 0.002, 7.0, seed=1101), 0.0)

    elif kind == "threshold-ping":
        # Restrained critical boundary sonar ping at n = 11
        add_mono(buf_l, buf_r, t0, synth_tone(0.95, 739.99, 739.99, 0.42 * g, 0.004, 4.5, ((1, 1.0), (2, 0.22), (3, 0.06))), 0.14)
        add_mono(buf_l, buf_r, t0 + 0.02, synth_tone(0.90, 185.0, 174.61, 0.40 * g, 0.008, 4.4, ((1, 1.0), (2, 0.42))), -0.14)
        add_mono(buf_l, buf_r, t0, synth_filtered_noise(0.035, 2400, 7000, 0.20 * g, 0.002, 8.5, seed=1201), 0.0)

    elif kind == "rule-switch":
        # Five tactile mechanical/structural relay clicks for A -> B parameter switches
        for i in range(5):
            dt = i * 0.72
            f = 480 + i * 95
            pan = -0.24 + i * 0.12
            add_mono(buf_l, buf_r, t0 + dt, synth_tone(0.20, f, f * 1.12, 0.34 * g, 0.003, 5.8, ((1, 1.0), (2, 0.35), (3, 0.12))), pan)
            add_mono(buf_l, buf_r, t0 + dt, synth_filtered_noise(0.04, 1500, 5800, 0.24 * g, 0.002, 8.2, seed=1300 + i), pan)

    elif kind == "metric-lift":
        # Three crisp ascending verification steps (at 0s, 3.0s, 6.0s for the 3 A->B single-scenario beats)
        beats = [(0.0, 392.0, 493.88), (3.0, 440.0, 554.37), (6.0, 523.25, 659.25)]
        for idx, (dt, f1, f2) in enumerate(beats):
            add_mono(buf_l, buf_r, t0 + dt, synth_tone(0.50, f1, f1, 0.32 * g, 0.008, 4.8, ((1, 1.0), (2, 0.25))), -0.14)
            add_mono(buf_l, buf_r, t0 + dt + 0.11, synth_tone(0.68, f2, f2, 0.34 * g, 0.010, 4.4, ((1, 1.0), (2, 0.24), (3, 0.08))), 0.14)
            add_mono(buf_l, buf_r, t0 + dt, synth_filtered_noise(0.04, 2000, 6200, 0.16 * g, 0.002, 8.0, seed=1400 + idx), 0.0)

    elif kind == "regression-pass":
        # CLIMAX: 324 Red -> Green sweep with lush resolving Cadd9 studio bloom
        add_mono(buf_l, buf_r, t0, synth_filtered_noise(1.5, 450, 3600, 0.22 * g, 0.35, 3.6, seed=1501), 0.0)
        notes = [
            (0.00, 130.81, 0.46, 0.0),
            (0.08, 261.63, 0.40, -0.22),
            (0.18, 329.63, 0.36, 0.22),
            (0.30, 392.00, 0.34, -0.14),
            (0.42, 523.25, 0.36, 0.14),
            (0.56, 587.33, 0.28, -0.26),
            (0.68, 659.25, 0.32, 0.26),
            (0.84, 783.99, 0.24, 0.0),
        ]
        for dt, freq, amp, pan in notes:
            add_mono(buf_l, buf_r, t0 + dt, synth_tone(2.4, freq, freq, amp * g, 0.06, 3.6, ((1, 1.0), (2, 0.26), (3, 0.08))), pan)

    elif kind == "verify-chime":
        # Pure bright crystalline verification (59 -> 0)
        add_mono(buf_l, buf_r, t0, synth_tone(0.62, 587.33, 587.33, 0.38 * g, 0.005, 4.8, ((1, 1.0), (2, 0.24), (3, 0.06))), -0.15)
        add_mono(buf_l, buf_r, t0 + 0.12, synth_tone(0.95, 880.0, 880.0, 0.40 * g, 0.006, 4.2, ((1, 1.0), (2, 0.22))), 0.15)
        add_mono(buf_l, buf_r, t0, synth_filtered_noise(0.03, 2800, 8000, 0.16 * g, 0.002, 8.5, seed=1601), 0.0)

    elif kind == "brand-out":
        # Memorable, clean warm closing brand signature (Aadd9 chord with gentle decay to silence)
        notes = [
            (0.00, 110.00, 0.40, 0.0),
            (0.06, 220.00, 0.36, -0.18),
            (0.14, 329.63, 0.34, 0.18),
            (0.24, 440.00, 0.30, -0.12),
            (0.36, 493.88, 0.24, 0.12),
            (0.48, 554.37, 0.28, 0.0),
        ]
        for dt, freq, amp, pan in notes:
            add_mono(buf_l, buf_r, t0 + dt, synth_tone(2.85, freq, freq, amp * g, 0.10, 3.8, ((1, 1.0), (2, 0.22), (3, 0.06))), pan)


def apply_studio_reverb(buf_l: np.ndarray, buf_r: np.ndarray, wet: float = 0.18) -> tuple[np.ndarray, np.ndarray]:
    """Subtle clean multi-tap early reflections + exponential diffused tail for natural studio space."""
    out_l = buf_l.copy()
    out_r = buf_r.copy()
    taps = [
        (0.017, 0.22, 0.14),
        (0.031, 0.14, 0.21),
        (0.053, 0.16, 0.12),
        (0.089, 0.11, 0.15),
        (0.137, 0.09, 0.08),
        (0.193, 0.06, 0.07),
    ]
    n = len(buf_l)
    for delay_s, gl, gr in taps:
        d = int(delay_s * SAMPLE_RATE)
        if d < n:
            out_l[d:] += wet * (gl * buf_l[:-d] + 0.35 * gr * buf_r[:-d])
            out_r[d:] += wet * (gr * buf_r[:-d] + 0.35 * gl * buf_l[:-d])
    return out_l, out_r


def write_wav(path: Path, buf_l: np.ndarray, buf_r: np.ndarray, target_peak_db: float = -2.2) -> dict:
    # Subtle studio reverb + gentle soft-clip + calibrate peak strictly below -1.5 dBFS
    l_rev, r_rev = apply_studio_reverb(buf_l, buf_r, wet=0.22)
    l_sat = np.tanh(l_rev * 0.92)
    r_sat = np.tanh(r_rev * 0.92)

    peak = max(float(np.max(np.abs(l_sat))), float(np.max(np.abs(r_sat))), 1e-9)
    target_lin = 10.0 ** (target_peak_db / 20.0)
    scale = target_lin / peak
    l_out = np.clip(l_sat * scale, -0.98, 0.98)
    r_out = np.clip(r_sat * scale, -0.98, 0.98)

    interleaved = np.empty(len(l_out) * 2, dtype=np.int16)
    interleaved[0::2] = np.round(l_out * 32767.0).astype(np.int16)
    interleaved[1::2] = np.round(r_out * 32767.0).astype(np.int16)

    with wave.open(str(path), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SAMPLE_RATE)
        wf.writeframes(interleaved.tobytes())

    final_peak_db = 20.0 * np.log10(max(float(np.max(np.abs(l_out))), float(np.max(np.abs(r_out))), 1e-12))
    rms_db = 20.0 * np.log10(max(float(np.sqrt(np.mean(0.5 * (l_out**2 + r_out**2)))), 1e-12))
    return {"path": str(path), "duration": len(l_out) / SAMPLE_RATE, "peak_db": round(final_peak_db, 2), "rms_db": round(rms_db, 2)}


def remap_cues_from_timing(timing_path: Path | None) -> tuple[float, list[dict]]:
    if not timing_path or not timing_path.exists():
        return CANONICAL_DURATION, [dict(c) for c in CANONICAL_CUES]

    timing = json.loads(timing_path.read_text(encoding="utf-8"))
    total_dur = float(timing.get("totalDuration", CANONICAL_DURATION))
    scene_map = {s["id"]: s for s in timing.get("scenes", [])}
    remapped = []
    for cue in CANONICAL_CUES:
        sid = cue["sceneId"]
        c_start, c_end = CANONICAL_SCENES[sid]
        c_dur = c_end - c_start
        s_entry = scene_map.get(sid)
        if not s_entry:
            remapped.append(dict(cue))
            continue
        n_start = float(s_entry["start"])
        n_end = float(s_entry["end"])
        n_dur = n_end - n_start
        anchors = s_entry.get("anchors", [])
        pts = sorted(
            [(0.0, 0.0)]
            + [(float(a["canonicalOffset"]), float(a["actualOffset"])) for a in anchors]
            + [(c_dur, n_dur)],
            key=lambda x: x[0],
        )
        new_off = (cue["offset"] / max(c_dur, 0.001)) * n_dur
        for i in range(len(pts) - 1):
            c0, a0 = pts[i]
            c1, a1 = pts[i + 1]
            if c0 <= cue["offset"] <= c1:
                span = max(1e-4, c1 - c0)
                ratio = (cue["offset"] - c0) / span
                new_off = a0 + ratio * (a1 - a0)
                break
        c_copy = dict(cue)
        c_copy["time"] = round(n_start + new_off, 3)
        remapped.append(c_copy)
    return total_dur, remapped


def render_preview_reel(out_path: Path) -> dict:
    """Renders a 24-second audition reel showcasing the 10 key redesigned sound effects sequentially."""
    showcase = [
        (0.4, "impact", 1.0, "01 Opening Car Crash Impact"),
        (2.4, "node-connect", 0.92, "02 Network Node Connection"),
        (4.4, "reward-flow", 0.88, "03 Reward Flow Data Pulse"),
        (6.5, "risk-alert", 0.98, "04 Economic Vulnerability Alert"),
        (8.8, "scan-sweep", 0.92, "05 Adaptive 180-Candidate Grid Scan"),
        (12.2, "matrix-expand", 0.92, "06 324 Stress Matrix Expansion"),
        (15.2, "threshold-ping", 0.96, "07 Critical Boundary n=11 Threshold"),
        (17.1, "rule-switch", 0.92, "08 Mechanism A->B Rule Transition"),
        (21.2, "regression-pass", 1.0, "09 324 Red->Green Climax Resolution"),
        (24.8, "brand-out", 0.96, "10 Brand Closing Signature"),
    ]
    dur = 28.5
    n = int(dur * SAMPLE_RATE)
    bl = np.zeros(n, dtype=np.float64)
    br = np.zeros(n, dtype=np.float64)
    for t0, kind, g, _ in showcase:
        render_cue(bl, br, t0, kind, g)
    return write_wav(out_path, bl, br, target_peak_db=-2.0)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--timing", type=Path, default=None, help="Optional narration-timing.json to remap cues")
    parser.add_argument("--out", type=Path, default=AUDIO_DIR / "sound-effects.wav")
    args = parser.parse_args()

    total_dur, cues = remap_cues_from_timing(args.timing)
    n = int(round(total_dur * SAMPLE_RATE))
    bl = np.zeros(n, dtype=np.float64)
    br = np.zeros(n, dtype=np.float64)

    for cue in cues:
        render_cue(bl, br, float(cue["time"]), str(cue["kind"]), float(cue["gain"]))

    info = write_wav(args.out, bl, br, target_peak_db=-2.2)
    # Keep soundtrack.wav synced when writing default master
    if args.out == AUDIO_DIR / "sound-effects.wav":
        shutil.copy2(args.out, AUDIO_DIR / "soundtrack.wav")

    preview_info = render_preview_reel(DIST_DIR / "sound-effects-preview.wav")

    # Print per-cue objective verification table
    with wave.open(str(args.out), "rb") as wf:
        data = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).reshape(-1, 2).astype(np.float64) / 32768.0
    print(f"Rendered SFX master: {info}")
    print(f"Rendered SFX preview reel: {preview_info}")
    print("Per-cue objective loudness (after studio upgrade):")
    for cue in cues:
        t0 = float(cue["time"])
        i0 = int(t0 * SAMPLE_RATE)
        i1 = min(len(data), int((t0 + 2.5) * SAMPLE_RATE))
        seg = data[i0:i1]
        pk = float(np.max(np.abs(seg))) if len(seg) else 1e-12
        mono = np.mean(np.abs(seg), axis=1)
        active = seg[mono > 2e-3]
        act_rms = float(np.sqrt(np.mean(active**2))) if len(active) else 1e-12
        act_ms = len(active) / SAMPLE_RATE * 1000.0
        print(f"  {t0:6.2f}s  {cue['id']:18s}  peak={20*np.log10(max(pk,1e-12)):6.2f} dB  activeRMS={20*np.log10(max(act_rms,1e-12)):6.2f} dB  dur={act_ms:5.0f}ms")


if __name__ == "__main__":
    main()

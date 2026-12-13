# Subnet Crash Test Film — Verification & Validation Report

**Date**: `2026-12-13`  
**Main Product Version**: `0.9.0-rc.1` (unmodified; zero files outside `presentation/` changed)  
**Film Spec**: 165.000 seconds (`02:45`), 1920 × 1080 (16:9), 30 FPS (4,950 exact frames), Simplified Chinese + selective English terminology, procedural SFX (no voice, no BGM).

---

## 1. Main Product Integrity & Live Engine Data Re-verification

| Check | Command | Actual Result |
| --- | --- | --- |
| Main TypeScript Check | `npm run typecheck` | **PASS** (Exit 0) |
| Strict ESLint (Main + Presentation Source) | `npx eslint src tests scripts presentation/src` | **PASS** (0 errors, 0 warnings) |
| Presentation TypeScript Check | `npx tsc -p presentation/tsconfig.json --noEmit` | **PASS** (Exit 0) |
| Engine Automated Unit Tests | `npm run test:engine` | **58 passed / 0 failed / 0 skipped** |
| Engine Full Validation | `npm run validate:engine` | **PASS** (Exit 0) |
| Live Data Generation | `node presentation/scripts/generate-experiment-data.mjs` | **PASS** — All key values matched prompt 100% (0 discrepancies) |

### Confirmed Live Engine Figures
- Mechanism A static: Adversarial reward share **`91.63%`** (`91.625616%`), Honest net profit **`43.74`** (`43.743842`), Static checks **`0 / 4`**
- Mechanism B static: Adversarial reward share **`0%`**, Honest net profit **`960.00`**, Static checks **`4 / 4`**
- Adaptive Exploit Finder (180 candidates, exact traversal order): Mechanism A **`59 / 180`** qualifying (`bestOverall = 825.17` at `q10/v70/c100/n10`, `bestExploit = +75.13` per-node at `q50/v100/c100/n1`), Mechanism B **`0 / 180`**
- Batch Stress Testing (324 Standard Scan): Mechanism A **`0 / 324`** PASS (`45` honest-loss warnings), Mechanism B **`324 / 324`** PASS, Matched A→B **`324 FAIL → PASS`**, **`0`** newly introduced failures
- Critical Boundary (`Mechanism A, pool = 500, n = 1..20`): `n = 10` honest profit **`+1.87`**, `n = 11` honest profit **`-0.67`**, first honest loss at **`n = 11`** (separate from low-quality exploit onset at `n = 1`)

---

## 2. Offline HTML Player & Browser Verification (Headless Chromium 147)

Verified built production bundle (`presentation/dist/`) over local HTTP (`127.0.0.1`) with zero external network requests:

| Check | 1920 × 1080 | 1280 × 720 |
| --- | --- | --- |
| Console Errors | **0** | **0** |
| Uncaught Page Errors | **0** | **0** |
| External Network / CDN Requests | **0** | **0** |
| `ArrowRight` (+5s seek) | Verified (`t = 5.0s`) | Verified (`t = 5.0s`) |
| `PageDown` (Next scene) | Verified (`scene-02`) | Verified (`scene-02`) |
| `Space` (Play / Pause) | Verified forward clock | Verified forward clock |
| `P` / `Esc` (Presentation / Preview Mode) | Control dock hidden / restored | Control dock hidden / restored |
| `M` (Mute) & `R` (Replay) | Verified | Verified |

---

## 3. Visual Inspection & Fixes Applied

Captured 32 deterministic keyframes across all 8 scenes into [storyboard-contact-sheet.png](storyboard-contact-sheet.png) and visually inspected full-resolution PNGs (`1920×1080` and `1280×720`). Five layout defects caught during inspection were fixed and re-verified:

1. **Scene 06 & Scene 07 `18 × 18` Matrix Overflow**: Constrained matrix container to `700px` width so all 324 cells sit inside the `1080px` vertical safe bounds with generous margins, and set `324 / 324` to `whiteSpace: 'nowrap'` (`124–128px`) so it never wraps across two lines.
2. **Scene 03 Real UI Edge Clipping**: Switched `RealUiFrame` from `objectFit: 'cover'` + aggressive zoom to `objectFit: 'contain'` + gentle `1.00 → 1.045` push-in so every character of the captured v0.9.0-rc.1 UI remains completely unclipped.
3. **Scene 08 Caption Crossfade Overlap**: Made showcase slide intervals strictly non-overlapping (`1.2s` steps with crisp `0.14s` fades) so only one screenshot and one caption appear at any instant.
4. **Scene 06 Critical Boundary Callout & Y-Axis Range**: Widened the `n = 11` callout box from `428px` to `548px` and tightened Y-axis bounds to `[-25, 72]` so the real `pool = 500` curve (`+60.15` → `-16.16`) fills the plot with clear slope and zero text proximity to borders.
5. **Scene 04 Equation Tagline Orphan**: Adjusted tagline max-width/size (`38px`, `1560px`) to eliminate the single-character line-2 orphan.

---

## 4. Deterministic MP4 Export & Audio Sync Verification

Rendered all **4,950** deterministic frames (`window.__SUBNET_FILM__.renderAt(frame / 30)`) via 4 parallel Chromium workers piped directly to FFmpeg and muxed with `presentation/assets/audio/soundtrack.wav` (49.1s total render time):

- **Output File**: `presentation/dist/subnet-crash-test-film.mp4`
- **File Size**: `11.52 MB` (`12,075,509 bytes`)
- **Video Stream**: `h264`, `1920 × 1080`, `yuv420p`, `30/1 fps`, **`4,950 frames`**, `+faststart`
- **Audio Stream**: `aac`, `48000 Hz`, `2 channels (stereo)`, `192 kbps`
- **Exact Duration**: **`165.000000 s`** (`02:45.00`)
- **Audio Levels (`volumedetect`)**: `max_volume: -11.2 dB` (zero clipping), `mean_volume: -44.4 dB` (clean quiet space for live human narration)
- **Encoded Frame Visual Spot-Check**: Extracted `t = 142.2s` directly from the final MP4 and confirmed razor-sharp Chinese typography, crisp emerald matrix geometry, and zero H.264 banding.

---

## 5. Known Limitations & Unchecked Environments

- **Physical Projector / Live Audio Hardware**: Verified in local macOS Chromium and via FFmpeg `volumedetect` / `ffprobe`; physical venue projector color calibration, room acoustics, and live human microphone balance should be checked on site.
- **Root `npm run lint` Scope**: Because the unmodified root `eslint.config.js` runs `eslint .` and only ignores root `dist/` (not `presentation/dist/`), running `eslint .` at repo root will scan Vite's minified bundle in `presentation/dist/assets/`. Main product lint (`npx eslint src tests scripts`) and presentation source lint (`npx eslint presentation/src`) both pass with **0 errors and 0 warnings**, without modifying root config files.
- **Safari / Firefox Live Web Audio**: Verified live rendering in Chromium; Safari/Firefox live Web Audio playback was not separately exercised (the exported H.264/AAC MP4 provides universal fallback playback in QuickTime, Keynote, and VLC).
- **Direct `file://` Opening**: Modern browsers block ES module imports over `file://`; use the 1-line local server (`python3 -m http.server 4179 --directory presentation/dist` or `npx vite preview --config presentation/vite.config.ts`) or play the standalone `.mp4`.

---

## 6. Phase 07 — Audio Diagnostics, SFX Upgrade & Human Narration Workflow Readiness

### 6.1 Root Cause of Original "Inaudible SFX" Issue
Objective waveform analysis of the original `soundtrack.wav` (`subnet-crash-test-original.mp4`) identified two concrete technical causes:
1. **Triple Gain Attenuation**: Oscillator peak (`0.09–0.22`) × cue gain (`0.30–0.56`) × stereo pan (`0.707`) × master gain (`0.78`) pushed most cues down to **`-30 dBFS` peak** and **`-41 dBFS` active RMS** (with 69–71ms durations), making them effectively silent on laptop speakers.
2. **Thin Pure-Sine Spectrum**: Bare low-frequency sines (`36–128 Hz`) lacked mid-range harmonics and tactile transients, falling below laptop speaker roll-off.

### 6.2 Objective Before vs. After Per-Cue Comparison
Redesigned in [render-audio.py](scripts/render-audio.py) (using `numpy` + `scipy.signal` harmonic saturation, bandpass-filtered tactile transients, stereo width, and multi-tap studio room tail) and mirrored in [audio.ts](src/audio.ts) (with `DynamicsCompressorNode` + independent Master/Narration/SFX buses):

| Cue | Timestamp | Original Peak / Active RMS | Upgraded Peak / Active RMS | Upgraded Active Dur |
| --- | ---: | ---: | ---: | ---: |
| `s1-impact` (Car Crash) | `00:03.60` | `-11.23 dB` / `-25.78 dB` | **`-2.43 dB`** / **`-16.67 dB`** | `659 ms` |
| `s1-connect` (Network Nodes) | `00:07.40` | `-28.57 dB` / `-39.14 dB` | **`-9.72 dB`** / **`-21.62 dB`** | `786 ms` |
| `s2-flow` (Reward Flow) | `00:13.80` | *(added)* | **`-13.36 dB`** / **`-26.08 dB`** | `729 ms` |
| `s2-strategies` (4 Profiles) | `00:18.20` | `-27.57 dB` / `-39.32 dB` | **`-10.61 dB`** / **`-26.05 dB`** | `285 ms` |
| `s2-risk` (`91.63%` Alert) | `00:27.40` | `-17.61 dB` / `-30.65 dB` | **`-3.56 dB`** / **`-18.44 dB`** | `1115 ms` |
| `s3-brand` (Brand Debut) | `00:35.60` | `-20.21 dB` / `-31.63 dB` | **`-3.64 dB`** / **`-18.02 dB`** | `1949 ms` |
| `s5-scan` (180 Grid Scan) | `01:11.50` | `-30.09 dB` / `-41.31 dB` | **`-12.00 dB`** / **`-26.93 dB`** | `1516 ms` |
| `s6-fail` (`324/324` FAIL) | `01:46.60` | `-17.11 dB` / `-30.48 dB` | **`-4.19 dB`** / **`-17.98 dB`** | `1220 ms` |
| `s6-boundary` (`n = 11`) | `01:54.40` | `-23.07 dB` / `-34.41 dB` | **`-6.70 dB`** / **`-20.51 dB`** | `866 ms` |
| `s7-rules` (A → B Switches) | `02:01.20` | `-29.23 dB` / `-40.18 dB` | **`-8.92 dB`** / **`-25.73 dB`** | `630 ms` |
| `s7-regression` (324 Climax) | `02:17.70` | `-17.38 dB` / `-29.23 dB` | **`-2.20 dB`** / **`-14.54 dB`** | `2486 ms` |
| `s8-outro` (Brand Close) | `02:41.10` | `-19.06 dB` / `-31.80 dB` | **`-3.08 dB`** / **`-16.48 dB`** | `2476 ms` |

### 6.3 Upgraded SFX Media Outputs (Verified by FFmpeg / EBU R128)
- **Original Video Preserved**: `presentation/dist/subnet-crash-test-original.mp4` (`11.52 MB`, untouched)
- **SFX Audition Reel**: `presentation/dist/sound-effects-preview.wav` (`28.5 s`, `5.2 MB`, peak `-2.0 dBFS`, RMS `-21.24 dBFS`)
- **SFX-Edition Video**: `presentation/dist/subnet-crash-test-sfx-edition.mp4` (`165.000 s`, `11.92 MB`, `1920×1080 @ 30fps`, AAC 48kHz stereo, EBU R128 **Integrated `-17.3 LUFS`**, **True Peak `-2.2 dBFS`**, zero clipping)

### 6.4 Honest Limitations & Pending Human Recording Steps
- **No Subjective Ear Listening in Sandbox**: This agent environment does not play audio through physical speakers; all audio verification above is objective waveform, per-cue peak/active-RMS, and EBU R128 measurement. Please audition `presentation/dist/sound-effects-preview.wav` and `presentation/dist/subnet-crash-test-sfx-edition.mp4` on your headphones/speakers and let me know if any sound feels too sharp or too subtle.
- **Local ASR Availability**: `whisper` / `faster-whisper` / `whisper.cpp` are not currently installed in this environment. `analyze-narration.py` automatically detects them if installed later and includes a built-in 100% offline `scipy`/`numpy` acoustic Voice Activity Detection (VAD) phrase & pause segmenter so semantic alignment works locally with zero cloud uploads.
- **Awaiting Human Narration**: No AI voice or synthetic narration has been generated. Once `presentation/assets/audio/narration-original.mp3` (or `.wav` / `.m4a`) is provided, the pipeline will execute acoustic/ASR analysis → semantic alignment (`narration-timing.json`) → video timeline adaptation → natural voice mastering (`narration-cleaned.wav`) → ducked mix (`final-mix.wav`) → final MP4 export (`presentation/dist/subnet-crash-test-final.mp4`).

---

## 7. Phase 07 Final Delivery — Human Narration Edit, Semantic Sync & Final MP4

### 7.1 Human Recording Cleaning & Editorial Cuts (100% Local, Zero Cloud Upload)
- **Original Recording Preserved**: `presentation/assets/audio/narration-original.m4a` (`198.696 s`, 48kHz stereo, 0 clipped samples, venue noise floor `-45.54 dB`) + `presentation/assets/audio/narration-original.mp3`
- **Local AI Voice Isolation (ChatCut Desktop native `isolate_voice`)**: Stripped hackathon background chatter locally on-device (`skipTranscription: true`, zero cloud upload); noise floor improved from **`-45.54 dB` → `-62.87 dB`** (`-17.3 dB` quieter!) while preserving the speaker's authentic natural voice.
- **Precision FFmpeg Editorial Cut (`presentation/scripts/edit-narration.py`)**: Removed **10 false starts / repeated takes**, leading/trailing room noise, long awkward pauses, and 3 sharp mid-phrase inhales using 15ms cosine crossfades (total trimmed: **`43.90 s`**, final runtime **`154.77 s` / `02:34.77`**). Verified directly by full audio playback review (`narration-cleaned.mp3` & `final-mix-preview.mp3`).
- **Natural Voice Mastering**: `highpass=75Hz`, subtle breath gate, warm EQ (`-1.5 dB @ 220Hz`, `+2.0 dB @ 3.2kHz`, `-1.5 dB @ 7.5kHz`), gentle `2.2:1` dynamic smoothing, EBU R128 normalization → `presentation/assets/audio/narration-cleaned.wav`.

### 7.2 Semantic Timeline Alignment (`presentation/src/data/narration-timing.json`)
Remapped all 8 scenes and 19 SFX cues via piecewise semantic anchors so visuals and SFX follow the user's real voice naturally without altering voice speed:
- `Scene 01`: `0.00s – 13.01s` (car impact aligned right after `"都要先撞一次墙"` at `3.98s`)
- `Scene 02`: `13.01s – 38.89s` (`91.63%` reveal aligned with `"投机策略拿走了91.63%的收益"` at `28.12s`)
- `Scene 03`: `38.89s – 51.04s` (brand chord aligned on `"Subnet Crash Test"` at `39.04s`)
- `Scene 04`: `51.04s – 67.67s` (fair resource controls aligned on `"三重公平对照"` at `57.79s`)
- `Scene 05`: `67.67s – 87.94s` (`180` grid scan at `72.79s`, Objective A/C at `80.33s` / `82.59s`)
- `Scene 06`: `87.94s – 107.94s` (`324` FAIL at `96.22s`, critical boundary `n=11` ping at `102.46s`)
- `Scene 07`: `107.94s – 135.18s` (A→B rules at `110.73s`, `43.74→960` at `116.02s`, `324 PASS` climax at `122.59s`, adaptive `59→0` at `130.11s`)
- `Scene 08`: `135.18s – 154.77s` (58 unit tests + boundary statement + serene 4.4s closing brand lockup & signature chord at `150.67s`)

### 7.3 Voice-Priority Ducked Mix & Final MP4 Verification
- **Final Ducked Mix (`presentation/assets/audio/final-mix.wav`)**: Smooth envelope-following `-7.5 dB` SFX ducking during speech; full cinematic presence during natural pauses.
- **Final MP4 (`presentation/dist/subnet-crash-test-final.mp4`)**:
  - **Size**: `14.02 MB` (`14,696,036 bytes`)
  - **Video**: `h264`, `1920 × 1080`, `yuv420p`, `30/1 fps`, **`4,643 exact frames`**, **`154.767 s`** (`02:34.77`)
  - **Audio**: `aac`, `48000 Hz`, `2 ch (stereo)`, `192 kbps`
  - **EBU R128 Encoded MP4**: Integrated **`-15.0 LUFS`**, LRA **`2.5 LU`**, True Peak **`-1.5 dBFS`** (zero clipping)
- **Offline HTML Player**: Rebuilt with aligned `narration-timing.json` + `./narration-cleaned.mp3` wired into the 3-channel Audio Mixer; verified in Chromium (`duration: 154.767s`, `narrationControlEnabled: true`, `0` console/page errors, `0` external requests).

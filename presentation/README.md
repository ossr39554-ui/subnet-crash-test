# Subnet Crash Test — Cinematic Product Film (`presentation/`)

Independent, completely offline 165-second (1920 × 1080, 30 FPS) product launch film engineered for live Bittensor Hackathon presentation, built without modifying the completed v0.9.0-rc.1 main product.

## Quick Start (Live Playback)

### Option A — Local Preview Server (Recommended for Live Pitch)
From the repository root:
```sh
npx vite preview --config presentation/vite.config.ts --port 4179
```
Then open `http://localhost:4179/` in Chrome/Edge/Safari.

### Option B — Development Mode (Hot Reload)
```sh
npx vite --config presentation/vite.config.ts
```

### Option C — Built Offline Static Bundle
The pre-built offline player lives in `presentation/dist/`. Serve it with any local static server (zero internet/CDN required):
```sh
python3 -m http.server 4179 --directory presentation/dist
```

### Option D — Exported MP4 Video
If `presentation/dist/subnet-crash-test-film.mp4` is present, play it directly in QuickTime / VLC / Keynote (1920 × 1080, 30 FPS, H.264 `yuv420p`, AAC 48kHz stereo synced SFX, no voiceover).

---

## Player Modes & Keyboard Controls

- **Preview Mode** (default): Interactive timeline scrubber with 8 scene markers, play/pause, scene navigation, volume/mute, and mode switchers.
- **Presentation Mode** (`F` or `P` or click **全屏** / **路演模式**): Pure 16:9 letterboxed stage with pure black bars on non-16:9 screens, hidden cursor, zero controls or debug chrome.

| Key | Action |
| --- | --- |
| `Space` | Play / Pause |
| `F` | Toggle Fullscreen Presentation Mode |
| `P` | Toggle Presentation Mode (in-window) |
| `Esc` | Exit Presentation / Fullscreen Mode |
| `M` | Mute / Unmute SFX |
| `R` | Replay from `00:00` |
| `←` / `→` | Seek −5s / +5s (hold `Shift` for ±1s) |
| `Page Up` / `Page Down` | Jump to Previous / Next Scene |

---

## Rebuilding & Exporting

All commands are run from the repository root (`<PROJECT_ROOT>`):

```sh
# 1. Re-generate verified experiment data directly from the live TypeScript engine
node presentation/scripts/generate-experiment-data.mjs

# 2. Re-capture 2x retina real UI screenshots from the built main product (dist/)
/opt/homebrew/Caskroom/miniforge/base/bin/python presentation/scripts/capture-ui-assets.py

# 3. Re-synthesize deterministic 165s stereo WAV soundtrack (no voice, no BGM)
/opt/homebrew/Caskroom/miniforge/base/bin/python presentation/scripts/render-audio.py

# 4. Strict TypeScript check + production offline build
npx tsc -p presentation/tsconfig.json --noEmit
npx vite build --config presentation/vite.config.ts

# 5. Run browser verification + regenerate 32-keyframe contact sheet
/opt/homebrew/Caskroom/miniforge/base/bin/python presentation/scripts/capture-keyframes.py

# 6. Export full deterministic 1920x1080 @ 30fps MP4 (4,950 frames + synced AAC audio)
/opt/homebrew/Caskroom/miniforge/base/bin/python presentation/scripts/export-mp4.py
```

---

## Directory Layout

- `presentation/src/` — Deterministic React + TypeScript + SVG motion-graphics engine (`renderAt(timeInSeconds)`), 8 scene modules, design tokens, procedural Web Audio engine, and player.
- `presentation/src/data/experiment-results.ts` — Auto-generated verified dataset from live engine.
- `presentation/assets/ui/` — Real 2x retina screenshots captured from the built v0.9.0-rc.1 product.
- `presentation/assets/audio/soundtrack.wav` — Deterministic 165s 48kHz stereo SFX track.
- `presentation/assets/keyframes/` — 32 captured 1920×1080 verification keyframes.
- `presentation/storyboard-contact-sheet.png` — Full 32-frame static storyboard overview.
- `presentation/dist/` — Offline built HTML player (and exported MP4).
- `presentation/NARRATION.md` — Timed live Chinese pitch script + one-page presenter cue card.
- `presentation/STORYBOARD.md` — Scene-by-scene visual, motion, and audio breakdown.
- `presentation/DATA_SOURCES.md` — Complete metric provenance and scientific boundaries.
- `presentation/VALIDATION.md` — Actual verification measurements, ffprobe output, and known limits.

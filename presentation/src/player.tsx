import { useCallback, useEffect, useRef, useState, type ChangeEvent, type JSX, type MouseEvent } from 'react';
import {
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { clamp, formatTimecode } from './animations';
import { PresentationAudioEngine } from './audio';
import { FilmStage } from './components/FilmStage';
import { STAGE_HEIGHT, STAGE_WIDTH } from './design-tokens';
import { ACTIVE_DURATION_SECONDS, getSceneAtTime, NARRATION_AUDIO_URL, SCENES } from './timeline';

declare global {
  interface Window {
    __SUBNET_FILM__?: {
      renderAt: (timeInSeconds: number) => void;
      getDuration: () => number;
      getTime: () => number;
      getSceneAt: (timeInSeconds: number) => string;
      setMode: (mode: 'preview' | 'presentation') => void;
    };
  }
}

function getInitialParams(): { exportMode: boolean; initialTime: number; presentation: boolean } {
  if (typeof window === 'undefined') {
    return { exportMode: false, initialTime: 0, presentation: false };
  }
  const params = new URLSearchParams(window.location.search);
  const exportMode = params.get('export') === '1';
  const presentation = exportMode || params.get('mode') === 'presentation';
  const tParam = Number(params.get('t') ?? '0');
  const initialTime = Number.isFinite(tParam) ? clamp(tParam, 0, ACTIVE_DURATION_SECONDS) : 0;
  return { exportMode, initialTime, presentation };
}

export function PresentationPlayer(): JSX.Element {
  const initial = getInitialParams();
  const [time, setTime] = useState<number>(initial.initialTime);
  const [playing, setPlaying] = useState<boolean>(false);
  const [presentationMode, setPresentationMode] = useState<boolean>(initial.presentation);

  // 3-channel Audio Mixer state: Master, Narration, SFX (with independent mute)
  const [masterMuted, setMasterMuted] = useState<boolean>(false);
  const [masterVolume, setMasterVolume] = useState<number>(0.85);
  const [narrationMuted, setNarrationMuted] = useState<boolean>(false);
  const [narrationVolume, setNarrationVolume] = useState<number>(1.0);
  const [sfxMuted, setSfxMuted] = useState<boolean>(false);
  const [sfxVolume, setSfxVolume] = useState<number>(0.85);
  const [mixerOpen, setMixerOpen] = useState<boolean>(false);

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [stageScale, setStageScale] = useState<number>(1);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const scrubberRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<PresentationAudioEngine | null>(null);
  const timeRef = useRef<number>(initial.initialTime);
  const playingRef = useRef<boolean>(false);

  const getAudio = useCallback((): PresentationAudioEngine => {
    if (!audioRef.current) {
      audioRef.current = new PresentationAudioEngine();
    }
    return audioRef.current;
  }, []);

  useEffect((): void => {
    timeRef.current = time;
  }, [time]);

  useEffect((): void => {
    playingRef.current = playing;
    audioRef.current?.syncPlaybackState(playing, timeRef.current);
  }, [playing]);

  // Responsive strict 16:9 letterboxing scale (never stretches or crops)
  useEffect((): (() => void) => {
    const computeScale = (): void => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setStageScale(Math.min(vw / STAGE_WIDTH, vh / STAGE_HEIGHT));
    };
    computeScale();
    window.addEventListener('resize', computeScale);
    return (): void => window.removeEventListener('resize', computeScale);
  }, []);

  // Fullscreen change listener
  useEffect((): (() => void) => {
    const onFsChange = (): void => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (!fs && !initial.exportMode) {
        setPresentationMode(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return (): void => document.removeEventListener('fullscreenchange', onFsChange);
  }, [initial.exportMode]);

  const seekTo = useCallback((nextTime: number): void => {
    const clamped = clamp(nextTime, 0, ACTIVE_DURATION_SECONDS);
    timeRef.current = clamped;
    setTime(clamped);
    audioRef.current?.resetAt(clamped);
  }, []);

  const togglePlay = useCallback((): void => {
    getAudio().ensureUnlocked();
    setPlaying((prev: boolean): boolean => {
      if (!prev && timeRef.current >= ACTIVE_DURATION_SECONDS - 0.02) {
        seekTo(0);
      }
      return !prev;
    });
  }, [getAudio, seekTo]);

  const replay = useCallback((): void => {
    getAudio().ensureUnlocked();
    seekTo(0);
    setPlaying(true);
  }, [getAudio, seekTo]);

  const jumpScene = useCallback(
    (delta: -1 | 1): void => {
      const curr = getSceneAtTime(timeRef.current);
      if (delta === -1) {
        if (timeRef.current - curr.start > 1.2) {
          seekTo(curr.start);
        } else {
          const prevIdx = Math.max(0, curr.index - 1);
          seekTo(SCENES[prevIdx].start);
        }
      } else {
        const nextIdx = Math.min(SCENES.length - 1, curr.index + 1);
        seekTo(SCENES[nextIdx].start);
      }
    },
    [seekTo],
  );

  const toggleFullscreen = useCallback(async (): Promise<void> => {
    const el = viewportRef.current ?? document.documentElement;
    if (!document.fullscreenElement) {
      setPresentationMode(true);
      try {
        await el.requestFullscreen();
      } catch {
        // Stay in clean presentation mode if fullscreen API is restricted
      }
    } else {
      try {
        await document.exitFullscreen();
      } catch {
        // ignore
      }
      setPresentationMode(false);
    }
  }, []);

  const toggleMasterMute = useCallback((): void => {
    const audio = getAudio();
    audio.ensureUnlocked();
    setMasterMuted((prev: boolean): boolean => {
      const next = !prev;
      audio.setMasterMuted(next);
      return next;
    });
  }, [getAudio]);

  const handleMasterVolume = useCallback(
    (v: number): void => {
      const audio = getAudio();
      audio.ensureUnlocked();
      setMasterVolume(v);
      audio.setMasterVolume(v);
      if (v > 0) {
        setMasterMuted(false);
        audio.setMasterMuted(false);
      }
    },
    [getAudio],
  );

  const toggleSfxMute = useCallback((): void => {
    const audio = getAudio();
    audio.ensureUnlocked();
    setSfxMuted((prev: boolean): boolean => {
      const next = !prev;
      audio.setSfxMuted(next);
      return next;
    });
  }, [getAudio]);

  const handleSfxVolume = useCallback(
    (v: number): void => {
      const audio = getAudio();
      audio.ensureUnlocked();
      setSfxVolume(v);
      audio.setSfxVolume(v);
      if (v > 0) {
        setSfxMuted(false);
        audio.setSfxMuted(false);
      }
    },
    [getAudio],
  );

  const toggleNarrationMute = useCallback((): void => {
    const audio = getAudio();
    audio.ensureUnlocked();
    setNarrationMuted((prev: boolean): boolean => {
      const next = !prev;
      audio.setNarrationMuted(next);
      return next;
    });
  }, [getAudio]);

  const handleNarrationVolume = useCallback(
    (v: number): void => {
      const audio = getAudio();
      audio.ensureUnlocked();
      setNarrationVolume(v);
      audio.setNarrationVolume(v);
      if (v > 0) {
        setNarrationMuted(false);
        audio.setNarrationMuted(false);
      }
    },
    [getAudio],
  );

  // Deterministic animation clock when playing
  useEffect((): (() => void) | undefined => {
    if (!playing) return undefined;
    let rafId = 0;
    let lastTs = performance.now();

    const tick = (now: number): void => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      const prev = timeRef.current;
      const next = Math.min(ACTIVE_DURATION_SECONDS, prev + dt);
      timeRef.current = next;
      setTime(next);
      audioRef.current?.update(prev, next, true);
      if (next >= ACTIVE_DURATION_SECONDS) {
        setPlaying(false);
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return (): void => cancelAnimationFrame(rafId);
  }, [playing]);

  // Expose deterministic renderAt(timeInSeconds) API for frame-by-frame MP4 & contact-sheet export
  useEffect((): (() => void) => {
    window.__SUBNET_FILM__ = {
      renderAt: (timeInSeconds: number): void => {
        setPlaying(false);
        const clamped = clamp(timeInSeconds, 0, ACTIVE_DURATION_SECONDS);
        timeRef.current = clamped;
        setTime(clamped);
      },
      getDuration: (): number => ACTIVE_DURATION_SECONDS,
      getTime: (): number => timeRef.current,
      getSceneAt: (timeInSeconds: number): string => getSceneAtTime(timeInSeconds).id,
      setMode: (mode: 'preview' | 'presentation'): void => {
        setPresentationMode(mode === 'presentation');
      },
    };
    return (): void => {
      delete window.__SUBNET_FILM__;
    };
  }, []);

  // Keyboard controls: Space, F, M, R, ArrowLeft, ArrowRight, PageUp, PageDown, Escape, P
  useEffect((): (() => void) => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if (e.target instanceof HTMLInputElement && e.target.type === 'range') {
        if (e.code === 'Space') {
          e.preventDefault();
          togglePlay();
        }
        return;
      }
      switch (e.code) {
        case 'Space':
          e.preventDefault();
          togglePlay();
          break;
        case 'KeyF':
          e.preventDefault();
          void toggleFullscreen();
          break;
        case 'KeyM':
          e.preventDefault();
          toggleMasterMute();
          break;
        case 'KeyR':
          e.preventDefault();
          replay();
          break;
        case 'KeyP':
          e.preventDefault();
          setPresentationMode((prev: boolean): boolean => !prev);
          break;
        case 'Escape':
          if (presentationMode && !document.fullscreenElement) {
            setPresentationMode(false);
          }
          break;
        case 'ArrowLeft':
          e.preventDefault();
          seekTo(timeRef.current - (e.shiftKey ? 1 : 5));
          break;
        case 'ArrowRight':
          e.preventDefault();
          seekTo(timeRef.current + (e.shiftKey ? 1 : 5));
          break;
        case 'PageUp':
          e.preventDefault();
          jumpScene(-1);
          break;
        case 'PageDown':
          e.preventDefault();
          jumpScene(1);
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return (): void => window.removeEventListener('keydown', onKeyDown);
  }, [jumpScene, presentationMode, replay, seekTo, toggleFullscreen, toggleMasterMute, togglePlay]);

  // Scrubber drag interaction
  const scrubFromClientX = useCallback(
    (clientX: number): void => {
      const track = scrubberRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const ratio = clamp((clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      seekTo(ratio * ACTIVE_DURATION_SECONDS);
    },
    [seekTo],
  );

  useEffect((): (() => void) | undefined => {
    if (!isDragging) return undefined;
    const onMove = (e: globalThis.MouseEvent): void => scrubFromClientX(e.clientX);
    const onUp = (): void => setIsDragging(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return (): void => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isDragging, scrubFromClientX]);

  const handleScrubDown = (e: MouseEvent<HTMLDivElement>): void => {
    getAudio().ensureUnlocked();
    setIsDragging(true);
    scrubFromClientX(e.clientX);
  };

  const currentScene = getSceneAtTime(time);
  const progressPct = (time / ACTIVE_DURATION_SECONDS) * 100;
  const hasNarration = Boolean(NARRATION_AUDIO_URL);

  return (
    <div
      ref={viewportRef}
      className={`player-viewport${presentationMode ? ' presentation-mode' : ''}`}
      onDoubleClick={(): void => {
        if (!initial.exportMode) void toggleFullscreen();
      }}
    >
      {/* Fixed 1920×1080 Design Canvas, Letterboxed Cleanly */}
      <div
        style={{
          width: STAGE_WIDTH,
          height: STAGE_HEIGHT,
          transform: `scale(${stageScale})`,
          transformOrigin: 'center center',
        }}
      >
        <FilmStage time={time} />
      </div>

      {/* Preview Mode Control Dock (completely hidden in Presentation / Export Mode) */}
      {!presentationMode ? (
        <>
          <div className="mode-badge mono">
            PREVIEW MODE · Space 播放 · F 全屏路演 · ←/→ 跳转 · PgUp/PgDn 切场
          </div>

          {mixerOpen ? (
            <div className="mixer-popover" role="region" aria-label="音频混音台">
              <div className="mixer-title mono">AUDIO MIXER · 独立音轨控制</div>

              <div className="mixer-row">
                <button
                  type="button"
                  className="ctrl-btn icon-only"
                  onClick={toggleMasterMute}
                  aria-label={masterMuted ? '取消总静音' : '总静音'}
                >
                  {masterMuted || masterVolume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
                </button>
                <span className="mixer-label">Master 总音量</span>
                <input
                  type="range"
                  className="volume-slider"
                  min={0}
                  max={1}
                  step={0.02}
                  value={masterMuted ? 0 : masterVolume}
                  onChange={(e: ChangeEvent<HTMLInputElement>): void => handleMasterVolume(Number(e.target.value))}
                  aria-label="Master Volume"
                />
                <span className="mixer-val mono">{`${Math.round((masterMuted ? 0 : masterVolume) * 100)}%`}</span>
              </div>

              <div className="mixer-row">
                <button
                  type="button"
                  className="ctrl-btn icon-only"
                  onClick={toggleNarrationMute}
                  disabled={!hasNarration}
                  aria-label={narrationMuted ? '取消人声静音' : '人声静音'}
                >
                  {narrationMuted || !hasNarration ? <MicOff size={14} /> : <Mic size={14} />}
                </button>
                <span className="mixer-label">
                  Narration 人工旁白{!hasNarration ? '（待导入）' : ''}
                </span>
                <input
                  type="range"
                  className="volume-slider"
                  min={0}
                  max={1}
                  step={0.02}
                  disabled={!hasNarration}
                  value={!hasNarration || narrationMuted ? 0 : narrationVolume}
                  onChange={(e: ChangeEvent<HTMLInputElement>): void => handleNarrationVolume(Number(e.target.value))}
                  aria-label="Narration Volume"
                />
                <span className="mixer-val mono">
                  {hasNarration ? `${Math.round((narrationMuted ? 0 : narrationVolume) * 100)}%` : '—'}
                </span>
              </div>

              <div className="mixer-row">
                <button
                  type="button"
                  className="ctrl-btn icon-only"
                  onClick={toggleSfxMute}
                  aria-label={sfxMuted ? '取消音效静音' : '音效静音'}
                >
                  {sfxMuted || sfxVolume === 0 ? <VolumeX size={14} /> : <Sparkles size={14} />}
                </button>
                <span className="mixer-label">SFX 科技音效</span>
                <input
                  type="range"
                  className="volume-slider"
                  min={0}
                  max={1}
                  step={0.02}
                  value={sfxMuted ? 0 : sfxVolume}
                  onChange={(e: ChangeEvent<HTMLInputElement>): void => handleSfxVolume(Number(e.target.value))}
                  aria-label="SFX Volume"
                />
                <span className="mixer-val mono">{`${Math.round((sfxMuted ? 0 : sfxVolume) * 100)}%`}</span>
              </div>
            </div>
          ) : null}

          <div className="control-dock" role="region" aria-label="影片播放控制栏">
            {/* Timeline Scrubber with Scene Markers */}
            <div
              ref={scrubberRef}
              className="scrubber-row"
              onMouseDown={handleScrubDown}
              role="slider"
              aria-label="播放时间轴"
              aria-valuemin={0}
              aria-valuemax={Math.round(ACTIVE_DURATION_SECONDS)}
              aria-valuenow={Math.round(time)}
              tabIndex={0}
            >
              <div className="scrubber-track">
                <div className="scrubber-fill" style={{ width: `${progressPct}%` }} />
                {SCENES.map((scene: (typeof SCENES)[number]): JSX.Element => (
                  <div
                    key={scene.id}
                    className="scrubber-marker"
                    style={{ left: `${(scene.start / ACTIVE_DURATION_SECONDS) * 100}%` }}
                    title={`${scene.code} ${scene.titleZh} (${formatTimecode(scene.start)})`}
                  />
                ))}
                <div className="scrubber-thumb" style={{ left: `${progressPct}%` }} />
              </div>
            </div>

            {/* Bottom Controls Bar */}
            <div className="controls-bar">
              <div className="controls-group">
                <button
                  type="button"
                  className="ctrl-btn primary"
                  onClick={togglePlay}
                  aria-label={playing ? '暂停' : '播放'}
                >
                  {playing ? <Pause size={15} /> : <Play size={15} />}
                  <span>{playing ? '暂停' : '播放'}</span>
                </button>
                <button
                  type="button"
                  className="ctrl-btn icon-only"
                  onClick={(): void => jumpScene(-1)}
                  title="上一场景 (Page Up)"
                  aria-label="上一场景"
                >
                  <SkipBack size={15} />
                </button>
                <button
                  type="button"
                  className="ctrl-btn icon-only"
                  onClick={(): void => jumpScene(1)}
                  title="下一场景 (Page Down)"
                  aria-label="下一场景"
                >
                  <SkipForward size={15} />
                </button>
                <button
                  type="button"
                  className="ctrl-btn icon-only"
                  onClick={replay}
                  title="重新播放 (R)"
                  aria-label="重新播放"
                >
                  <RotateCcw size={15} />
                </button>
              </div>

              <div className="scene-indicator">
                <span className="scene-pill mono">{`SCENE ${currentScene.code}`}</span>
                <strong>{currentScene.titleZh}</strong>
                <span className="mono">{currentScene.titleEn}</span>
                <span className="mono" style={{ color: '#f5f5f7', marginLeft: 8 }}>
                  {`${formatTimecode(time)} / ${formatTimecode(ACTIVE_DURATION_SECONDS)}`}
                </span>
              </div>

              <div className="controls-group">
                <button
                  type="button"
                  className="ctrl-btn icon-only"
                  onClick={toggleMasterMute}
                  title="总静音 (M)"
                  aria-label={masterMuted ? '取消静音' : '静音'}
                >
                  {masterMuted || masterVolume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
                </button>
                <input
                  type="range"
                  className="volume-slider"
                  min={0}
                  max={1}
                  step={0.02}
                  value={masterMuted ? 0 : masterVolume}
                  onChange={(e: ChangeEvent<HTMLInputElement>): void => handleMasterVolume(Number(e.target.value))}
                  aria-label="总音量"
                />
                <button
                  type="button"
                  className="ctrl-btn"
                  onClick={(): void => setMixerOpen((prev: boolean): boolean => !prev)}
                  title="打开三轨音频混音台（Master / Narration / SFX）"
                >
                  <Sliders size={14} />
                  <span>混音</span>
                </button>
                <button
                  type="button"
                  className="ctrl-btn"
                  onClick={(): void => setPresentationMode(true)}
                  title="纯画面路演模式 (P / Esc 退出)"
                >
                  <Tv size={15} />
                  <span>路演模式</span>
                </button>
                <button
                  type="button"
                  className="ctrl-btn"
                  onClick={(): void => {
                    void toggleFullscreen();
                  }}
                  title="全屏播放 (F)"
                >
                  {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
                  <span>全屏</span>
                </button>
              </div>
            </div>
          </div>
        </>
      ) : null}
    </div>
  );
}

import timingData from './data/narration-timing.json';
import { AUDIO_CUES, type AudioCue } from './audio-cues';

export interface SceneAnchor {
  readonly id: string;
  readonly canonicalOffset: number;
  readonly actualOffset: number;
  readonly keyword: string;
}

export interface SceneDefinition {
  readonly id: string;
  readonly index: number;
  readonly code: string;
  readonly titleEn: string;
  readonly titleZh: string;
  readonly start: number;
  readonly end: number;
  readonly canonicalDuration: number;
  readonly anchors: readonly SceneAnchor[];
}

interface RawTimingScene {
  readonly id: string;
  readonly start: number;
  readonly end: number;
  readonly canonicalDuration: number;
  readonly anchors: readonly SceneAnchor[];
}

const SCENE_METADATA: readonly {
  readonly id: string;
  readonly code: string;
  readonly titleEn: string;
  readonly titleZh: string;
}[] = [
  { id: 'scene-01', code: '01', titleEn: 'Crash Before Failure', titleZh: '碰撞先于失败' },
  { id: 'scene-02', code: '02', titleEn: 'When Incentives Go Wrong', titleZh: '当激励走向失衡' },
  { id: 'scene-03', code: '03', titleEn: 'Introducing Subnet Crash Test', titleZh: '子网激励机制碰撞实验室' },
  { id: 'scene-04', code: '04', titleEn: 'Is It Really an Exploit?', titleZh: '收益更高，就一定是漏洞吗？' },
  { id: 'scene-05', code: '05', titleEn: 'Adaptive Exploit Finder', titleZh: '主动漏洞搜索' },
  { id: 'scene-06', code: '06', titleEn: 'Push the Mechanism to Its Limits', titleZh: '压力测试与临界边界' },
  { id: 'scene-07', code: '07', titleEn: 'Repair. Retest. Verify.', titleZh: '修复 · 重测 · 回归验证' },
  { id: 'scene-08', code: '08', titleEn: 'Built for Subnet Developers', titleZh: '为子网开发者而建' },
];

const timingScenes = timingData.scenes as readonly RawTimingScene[];

export const TIMELINE_MODE: string = timingData.mode;
export const NARRATION_AUDIO_URL: string | null = timingData.narrationCleanedFile ?? timingData.narrationSourceFile;
export const ACTIVE_DURATION_SECONDS: number = timingData.totalDuration;

export const SCENES: readonly SceneDefinition[] = SCENE_METADATA.map(
  (meta: (typeof SCENE_METADATA)[number], index: number): SceneDefinition => {
    const matched = timingScenes.find((s: RawTimingScene): boolean => s.id === meta.id);
    if (!matched) {
      throw new Error(`Missing scene timing entry for ${meta.id}`);
    }
    return {
      ...meta,
      index,
      start: matched.start,
      end: matched.end,
      canonicalDuration: matched.canonicalDuration,
      anchors: matched.anchors,
    };
  },
);

export function getSceneAtTime(time: number): SceneDefinition {
  const t = Math.max(0, Math.min(ACTIVE_DURATION_SECONDS - 0.001, time));
  for (const scene of SCENES) {
    if (t >= scene.start && t < scene.end) {
      return scene;
    }
  }
  return SCENES[SCENES.length - 1];
}

/**
 * Piecewise semantic time mapping: maps an actual scene-local timestamp (driven by
 * human narration timing) smoothly into the scene's canonical localTime so every
 * key visual beat aligns with the exact spoken moment without stretching audio.
 */
export function mapActualToCanonicalLocalTime(scene: SceneDefinition, actualLocalTime: number): number {
  const actualDur = Math.max(0.001, scene.end - scene.start);
  const clamped = Math.max(0, Math.min(actualDur, actualLocalTime));

  if (TIMELINE_MODE === 'canonical' || scene.anchors.length === 0) {
    return (clamped / actualDur) * scene.canonicalDuration;
  }

  const pts: { actual: number; canonical: number }[] = [
    { actual: 0, canonical: 0 },
    ...scene.anchors.map((a: SceneAnchor): { actual: number; canonical: number } => ({
      actual: a.actualOffset,
      canonical: a.canonicalOffset,
    })),
    { actual: actualDur, canonical: scene.canonicalDuration },
  ].sort((a: { actual: number }, b: { actual: number }): number => a.actual - b.actual);

  for (let i = 0; i < pts.length - 1; i += 1) {
    const p0 = pts[i];
    const p1 = pts[i + 1];
    if (clamped >= p0.actual && clamped <= p1.actual) {
      const span = Math.max(0.0001, p1.actual - p0.actual);
      const ratio = (clamped - p0.actual) / span;
      return p0.canonical + ratio * (p1.canonical - p0.canonical);
    }
  }
  return scene.canonicalDuration;
}

/** Inverse mapping for remapping SFX cues onto the active narration-aligned timeline. */
export function getAdaptedAudioCues(): readonly AudioCue[] {
  return AUDIO_CUES.map((cue: AudioCue): AudioCue => {
    const scene = SCENES.find((s: SceneDefinition): boolean => s.id === cue.sceneId);
    if (!scene) return cue;
    const actualDur = scene.end - scene.start;
    if (TIMELINE_MODE === 'canonical') {
      return { ...cue, time: scene.start + cue.canonicalOffset };
    }
    const pts: { actual: number; canonical: number }[] = [
      { actual: 0, canonical: 0 },
      ...scene.anchors.map((a: SceneAnchor): { actual: number; canonical: number } => ({
        actual: a.actualOffset,
        canonical: a.canonicalOffset,
      })),
      { actual: actualDur, canonical: scene.canonicalDuration },
    ].sort((a: { canonical: number }, b: { canonical: number }): number => a.canonical - b.canonical);

    for (let i = 0; i < pts.length - 1; i += 1) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      if (cue.canonicalOffset >= p0.canonical && cue.canonicalOffset <= p1.canonical) {
        const span = Math.max(0.0001, p1.canonical - p0.canonical);
        const ratio = (cue.canonicalOffset - p0.canonical) / span;
        return { ...cue, time: Number((scene.start + p0.actual + ratio * (p1.actual - p0.actual)).toFixed(3)) };
      }
    }
    return { ...cue, time: scene.start + (cue.canonicalOffset / scene.canonicalDuration) * actualDur };
  });
}

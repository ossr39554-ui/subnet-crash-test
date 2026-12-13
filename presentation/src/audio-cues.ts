export type AudioCueKind =
  | 'impact'
  | 'node-connect'
  | 'reward-flow'
  | 'strategy-enter'
  | 'risk-alert'
  | 'brand-in'
  | 'caliper-click'
  | 'controls-open'
  | 'scan-sweep'
  | 'confirm-a'
  | 'confirm-b'
  | 'matrix-expand'
  | 'risk-verdict'
  | 'threshold-ping'
  | 'rule-switch'
  | 'metric-lift'
  | 'regression-pass'
  | 'verify-chime'
  | 'brand-out';

export interface AudioCue {
  readonly id: string;
  readonly sceneId: string;
  /** Offset in seconds inside the scene's canonical 165s timeline. */
  readonly canonicalOffset: number;
  /** Default timestamp on the canonical 165s timeline. */
  readonly time: number;
  readonly kind: AudioCueKind;
  readonly gain: number;
  readonly label: string;
}

/**
 * Single source of truth for all cinematic SFX cues.
 * Anchored to both canonical scene offset (so timeline adaptation remaps cues accurately)
 * and canonical global timestamp. Shared with scripts/render-audio.py.
 */
export const AUDIO_CUES: readonly AudioCue[] = [
  { id: 's1-impact', sceneId: 'scene-01', canonicalOffset: 3.6, time: 3.6, kind: 'impact', gain: 1.0, label: 'Scene 01 — Opening crash-test impact' },
  { id: 's1-connect', sceneId: 'scene-01', canonicalOffset: 7.4, time: 7.4, kind: 'node-connect', gain: 0.92, label: 'Scene 01 — AI network nodes connect' },
  { id: 's2-flow', sceneId: 'scene-02', canonicalOffset: 1.8, time: 13.8, kind: 'reward-flow', gain: 0.84, label: 'Scene 02 — Honest reward flow' },
  { id: 's2-strategies', sceneId: 'scene-02', canonicalOffset: 6.2, time: 18.2, kind: 'strategy-enter', gain: 0.90, label: 'Scene 02 — Four adversarial profiles enter' },
  { id: 's2-risk', sceneId: 'scene-02', canonicalOffset: 15.4, time: 27.4, kind: 'risk-alert', gain: 0.98, label: 'Scene 02 — 91.63% economic vulnerability alert' },
  { id: 's3-brand', sceneId: 'scene-03', canonicalOffset: 0.6, time: 35.6, kind: 'brand-in', gain: 0.95, label: 'Scene 03 — Subnet Crash Test brand debut' },
  { id: 's4-question', sceneId: 'scene-04', canonicalOffset: 2.0, time: 50.0, kind: 'caliper-click', gain: 0.90, label: 'Scene 04 — Fair comparison caliper click' },
  { id: 's4-controls', sceneId: 'scene-04', canonicalOffset: 5.6, time: 53.6, kind: 'controls-open', gain: 0.88, label: 'Scene 04 — Three fair resource controls' },
  { id: 's5-scan', sceneId: 'scene-05', canonicalOffset: 6.5, time: 71.5, kind: 'scan-sweep', gain: 0.92, label: 'Scene 05 — 180-candidate deterministic grid scan' },
  { id: 's5-overall', sceneId: 'scene-05', canonicalOffset: 15.3, time: 80.3, kind: 'confirm-a', gain: 0.94, label: 'Scene 05 — Objective A (825.17) lock' },
  { id: 's5-exploit', sceneId: 'scene-05', canonicalOffset: 22.3, time: 87.3, kind: 'confirm-b', gain: 0.96, label: 'Scene 05 — Objective C (+75.13) lock' },
  { id: 's6-matrix', sceneId: 'scene-06', canonicalOffset: 7.8, time: 102.8, kind: 'matrix-expand', gain: 0.92, label: 'Scene 06 — 324 Standard Scan matrix wave' },
  { id: 's6-fail', sceneId: 'scene-06', canonicalOffset: 11.6, time: 106.6, kind: 'risk-verdict', gain: 0.98, label: 'Scene 06 — 324 / 324 FAIL verdict' },
  { id: 's6-boundary', sceneId: 'scene-06', canonicalOffset: 19.4, time: 114.4, kind: 'threshold-ping', gain: 0.96, label: 'Scene 06 — Critical boundary n = 11 threshold' },
  { id: 's7-rules', sceneId: 'scene-07', canonicalOffset: 1.2, time: 121.2, kind: 'rule-switch', gain: 0.92, label: 'Scene 07 — Mechanism A → B five rule switches' },
  { id: 's7-metrics', sceneId: 'scene-07', canonicalOffset: 7.5, time: 127.5, kind: 'metric-lift', gain: 0.92, label: 'Scene 07 — Single-scenario A/B metric lifts' },
  { id: 's7-regression', sceneId: 'scene-07', canonicalOffset: 17.7, time: 137.7, kind: 'regression-pass', gain: 1.0, label: 'Scene 07 — 324 Red → Green climax resolution' },
  { id: 's7-adaptive-zero', sceneId: 'scene-07', canonicalOffset: 24.6, time: 144.6, kind: 'verify-chime', gain: 0.96, label: 'Scene 07 — Adaptive 59 → 0 confirmation' },
  { id: 's8-outro', sceneId: 'scene-08', canonicalOffset: 11.1, time: 161.1, kind: 'brand-out', gain: 0.96, label: 'Scene 08 — Closing brand signature chord' },
] as const;

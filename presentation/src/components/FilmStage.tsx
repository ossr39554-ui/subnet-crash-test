import type { JSX } from 'react';
import { clamp, easeOutCubic, progress } from '../animations';
import {
  ACTIVE_DURATION_SECONDS,
  getSceneAtTime,
  mapActualToCanonicalLocalTime,
} from '../timeline';
import { SandboxFooter } from './Primitives';
import { Scene01CrashBeforeFailure } from '../scenes/Scene01CrashBeforeFailure';
import { Scene02WhenIncentivesGoWrong } from '../scenes/Scene02WhenIncentivesGoWrong';
import { Scene03IntroducingProduct } from '../scenes/Scene03IntroducingProduct';
import { Scene04FairComparison } from '../scenes/Scene04FairComparison';
import { Scene05AdaptiveExploitFinder } from '../scenes/Scene05AdaptiveExploitFinder';
import { Scene06BatchStressAndBoundary } from '../scenes/Scene06BatchStressAndBoundary';
import { Scene07RepairRetestVerify } from '../scenes/Scene07RepairRetestVerify';
import { Scene08BuiltForDevelopers } from '../scenes/Scene08BuiltForDevelopers';

interface FilmStageProps {
  time: number;
}

/**
 * Pure deterministic renderer for the entire film at any timestamp `time`.
 * Supports both canonical 165s timing and narration-aligned semantic timing.
 */
export function FilmStage({ time }: FilmStageProps): JSX.Element {
  const t = clamp(time, 0, ACTIVE_DURATION_SECONDS);
  const scene = getSceneAtTime(t);
  const actualLocal = Math.max(0, t - scene.start);
  const localTime = mapActualToCanonicalLocalTime(scene, actualLocal);

  // Subtle persistent sandbox boundary footer starting from Scene 07 onward, fading before final brand lockup
  const showFooter = scene.id === 'scene-07' || (scene.id === 'scene-08' && localTime < 11.2);
  let footerOpacity = 0;
  if (showFooter) {
    if (scene.id === 'scene-07') {
      footerOpacity = easeOutCubic(progress(localTime, 0.5, 1.6));
    } else {
      footerOpacity = 1 - easeOutCubic(progress(localTime, 10.2, 11.2));
    }
  }

  return (
    <div
      className="stage-container"
      data-time={t.toFixed(3)}
      data-scene={scene.id}
    >
      {scene.id === 'scene-01' ? <Scene01CrashBeforeFailure localTime={localTime} /> : null}
      {scene.id === 'scene-02' ? <Scene02WhenIncentivesGoWrong localTime={localTime} /> : null}
      {scene.id === 'scene-03' ? <Scene03IntroducingProduct localTime={localTime} /> : null}
      {scene.id === 'scene-04' ? <Scene04FairComparison localTime={localTime} /> : null}
      {scene.id === 'scene-05' ? <Scene05AdaptiveExploitFinder localTime={localTime} /> : null}
      {scene.id === 'scene-06' ? <Scene06BatchStressAndBoundary localTime={localTime} /> : null}
      {scene.id === 'scene-07' ? <Scene07RepairRetestVerify localTime={localTime} /> : null}
      {scene.id === 'scene-08' ? <Scene08BuiltForDevelopers localTime={localTime} /> : null}

      <SandboxFooter opacity={footerOpacity} />
    </div>
  );
}

import type { JSX } from 'react';
import { FlaskConical, Play, RotateCcw, Zap } from 'lucide-react';
import type { ActivePresetId } from '../../utils/weights';
import { presetDisplayName } from '../../utils/weights';

interface HeaderProps {
  activePreset: ActivePresetId;
  onSelectVulnerable: () => void;
  onSelectMitigated: () => void;
  onReset: () => void;
  onRunStress: () => void;
  stressRunning: boolean;
}

export function Header({
  activePreset,
  onSelectVulnerable,
  onSelectMitigated,
  onReset,
  onRunStress,
  stressRunning,
}: HeaderProps): JSX.Element {
  return (
    <div className="header-stack">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark">
            <Zap size={19} aria-hidden="true" />
          </div>
          <div>
            <div className="brand-name">
              <span>Subnet Crash Test</span>
              <span className="version">v0.9 RC</span>
            </div>
            <p className="brand-slogan">Break Your Incentives Before Others Do.</p>
          </div>
        </div>

        <div className="topbar-meta">
          <div className="workspace-pill">
            <FlaskConical size={13} aria-hidden="true" />
            <span>链下经济实验沙盒</span>
          </div>
          <div className="sandbox-badge" role="status" aria-label="本地沙盒运行中">
            <span className="status-dot live" />
            <span>本地沙盒</span>
          </div>
        </div>
      </header>

      <div className="scenario-toolbar" role="region" aria-label="场景与预设控制">
        <div className="toolbar-left">
          <div className="preset-buttons" role="group" aria-label="机制预设">
            <button
              type="button"
              className={`button preset ${activePreset === 'vulnerable' ? 'active-vulnerable' : ''}`}
              onClick={onSelectVulnerable}
              aria-pressed={activePreset === 'vulnerable'}
            >
              <span className="preset-letter">A</span>
              <span>脆弱机制</span>
            </button>

            <button
              type="button"
              className={`button preset ${activePreset === 'mitigated' ? 'active-mitigated' : ''}`}
              onClick={onSelectMitigated}
              aria-pressed={activePreset === 'mitigated'}
            >
              <span className="preset-letter">B</span>
              <span>候选缓解机制</span>
            </button>

            <button
              type="button"
              className="button reset-button"
              onClick={onReset}
              title="恢复脆弱机制 A 的初始参数"
            >
              <RotateCcw size={13} aria-hidden="true" />
              <span>重置配置</span>
            </button>
          </div>

          <div
            className={`active-config-pill state-${activePreset}`}
            data-testid="active-mechanism-status"
          >
            <span className="pill-dot" />
            <span>{presetDisplayName(activePreset)}</span>
          </div>
        </div>

        <button
          type="button"
          className="button stress-button"
          disabled={stressRunning}
          onClick={onRunStress}
          title="运行 324 个静态压力场景及独立热力图、临界扫描"
        >
          <Play size={13} aria-hidden="true" />
          <span>批量压力测试</span>
          <span className="button-phase">{stressRunning ? '运行中' : '324 场景'}</span>
        </button>
      </div>
    </div>
  );
}

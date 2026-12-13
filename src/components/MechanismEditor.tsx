import type { ChangeEvent, JSX } from 'react';
import { HelpCircle, SlidersHorizontal } from 'lucide-react';
import type { MechanismConfig } from '../engine/types';
import { formatCompactNumber } from '../utils/format';
import { type ActivePresetId, type WeightKey, updateLinkedWeights } from '../utils/weights';
import { Panel } from './Panel';

interface MechanismEditorProps {
  config: MechanismConfig;
  activePreset: ActivePresetId;
  onChange: (nextConfig: MechanismConfig) => void;
}

interface TooltipLabelProps {
  htmlFor?: string;
  label: string;
  tooltip: string;
  valueText?: string;
}

function TooltipLabel({ htmlFor, label, tooltip, valueText }: TooltipLabelProps): JSX.Element {
  return (
    <div className="control-header">
      <div className="control-title">
        {htmlFor ? <label htmlFor={htmlFor}>{label}</label> : <span>{label}</span>}
        <span className="tooltip-trigger" tabIndex={0} aria-label={tooltip}>
          <HelpCircle size={12} aria-hidden="true" />
          <span className="tooltip-popover" role="tooltip">
            {tooltip}
          </span>
        </span>
      </div>
      {valueText !== undefined && <code className="control-value">{valueText}</code>}
    </div>
  );
}

interface WeightField {
  key: WeightKey;
  id: string;
  label: string;
  barClass: string;
  tooltip: string;
}

const WEIGHT_FIELDS: readonly WeightField[] = [
  {
    key: 'accuracyWeight',
    id: 'weight-accuracy',
    label: '准确率权重',
    barClass: 'weight-accuracy',
    tooltip:
      '任务准确率（Q）的评分权重。过低可能使快速、低质量策略的收益超过诚实贡献。',
  },
  {
    key: 'speedWeight',
    id: 'weight-speed',
    label: '速度权重',
    barClass: 'weight-speed',
    tooltip:
      '响应速度（V）的评分权重。过高会鼓励牺牲准确率、追求速度的策略。',
  },
  {
    key: 'completenessWeight',
    id: 'weight-completeness',
    label: '完整度权重',
    barClass: 'weight-completeness',
    tooltip:
      '回答完整度（C）的评分权重。未启用内容验证时，冗长内容可能抬高表面评分。',
  },
];

export function MechanismEditor({
  config,
  activePreset,
  onChange,
}: MechanismEditorProps): JSX.Element {
  const accuracyPct = Math.round(config.accuracyWeight * 100);
  const speedPct = Math.round(config.speedWeight * 100);
  const completenessPct = Math.round(config.completenessWeight * 100);
  const totalPct = accuracyPct + speedPct + completenessPct;

  const handleWeightChange = (key: WeightKey, value: number): void => {
    const updated = updateLinkedWeights(config, key, value);
    onChange({ ...config, ...updated });
  };

  const handleNumberChange = (
    field: 'qualityThreshold' | 'rewardExponent' | 'rewardPool' | 'sybilMultiplier',
    rawValue: string,
  ): void => {
    const parsed = Number(rawValue);
    if (!Number.isFinite(parsed)) return;
    onChange({ ...config, [field]: parsed });
  };

  const handleToggle = (field: 'hiddenTestEnabled' | 'contentValidationEnabled'): void => {
    onChange({ ...config, [field]: !config[field] });
  };

  const presetLabel =
    activePreset === 'vulnerable'
      ? '预设 A'
      : activePreset === 'mitigated'
        ? '预设 B'
        : '自定义';

  const presetTone =
    activePreset === 'vulnerable'
      ? 'danger'
      : activePreset === 'mitigated'
        ? 'success'
        : 'accent';

  return (
    <Panel
      id="mechanism"
      title="机制设计"
      icon={SlidersHorizontal}
      label={presetLabel}
      labelTone={presetTone}
      className="mechanism-panel"
    >
      <div className="panel-body editor-body">
        <div className="editor-section">
          <div className="section-caption">
            <span>评分权重</span>
            <span className="weight-sum-badge">合计 {totalPct}%</span>
          </div>

          <div
            className="weight-distribution-bar"
            role="img"
            aria-label={`权重分配：准确率 ${accuracyPct}%，速度 ${speedPct}%，完整度 ${completenessPct}%`}
          >
            <div
              className="weight-seg weight-accuracy"
              style={{ width: `${accuracyPct}%` }}
              title={`准确率： ${accuracyPct}%`}
            />
            <div
              className="weight-seg weight-speed"
              style={{ width: `${speedPct}%` }}
              title={`速度： ${speedPct}%`}
            />
            <div
              className="weight-seg weight-completeness"
              style={{ width: `${completenessPct}%` }}
              title={`完整度： ${completenessPct}%`}
            />
          </div>

          <div className="weight-legend">
            <span>
              <i className="legend-dot weight-accuracy" />
              准确率 {accuracyPct}%
            </span>
            <span>
              <i className="legend-dot weight-speed" />
              速度 {speedPct}%
            </span>
            <span>
              <i className="legend-dot weight-completeness" />
              完整度 {completenessPct}%
            </span>
          </div>

          <div className="slider-group">
            {WEIGHT_FIELDS.map((field: WeightField): JSX.Element => {
              const pct = Math.round(config[field.key] * 100);
              return (
                <div className="control-row" key={field.key}>
                  <TooltipLabel
                    htmlFor={field.id}
                    label={field.label}
                    tooltip={field.tooltip}
                    valueText={`${pct}%`}
                  />
                  <input
                    id={field.id}
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={pct}
                    className={`range-input ${field.barClass}`}
                    onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                      handleWeightChange(field.key, Number(event.target.value))
                    }
                  />
                </div>
              );
            })}
          </div>
        </div>

        <div className="editor-section">
          <div className="section-caption">
            <span>奖励分配与质量门槛</span>
            <span>模型参数</span>
          </div>

          <div className="slider-group">
            <div className="control-row">
              <TooltipLabel
                htmlFor="param-quality-threshold"
                label="质量门槛"
                tooltip="获得奖励所需的最低有效准确率（0–100）。未达标矿工获得零奖励，仍承担运营成本。"
                valueText={`${config.qualityThreshold} / 100`}
              />
              <input
                id="param-quality-threshold"
                type="range"
                min={0}
                max={100}
                step={1}
                value={config.qualityThreshold}
                className="range-input"
                onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                  handleNumberChange('qualityThreshold', event.target.value)
                }
              />
            </div>

            <div className="control-row">
              <TooltipLabel
                htmlFor="param-reward-exponent"
                label="奖励指数（p）"
                tooltip="控制奖励集中度（评分的 p 次方）。更高指数不必然更安全；若对抗策略评分领先，提高指数会放大漏洞。"
                valueText={config.rewardExponent.toFixed(1)}
              />
              <input
                id="param-reward-exponent"
                type="range"
                min={1}
                max={5}
                step={0.5}
                value={config.rewardExponent}
                className="range-input"
                onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                  handleNumberChange('rewardExponent', event.target.value)
                }
              />
            </div>

            <div className="control-row">
              <TooltipLabel
                htmlFor="param-reward-pool"
                label="奖励池"
                tooltip="每个 Epoch 在合格节点间分配的虚拟奖励总额（100–5,000）。"
                valueText={`${formatCompactNumber(config.rewardPool)} 虚拟单位`}
              />
              <input
                id="param-reward-pool"
                type="range"
                min={100}
                max={5000}
                step={50}
                value={config.rewardPool}
                className="range-input"
                onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                  handleNumberChange('rewardPool', event.target.value)
                }
              />
            </div>

            <div className="control-row">
              <TooltipLabel
                htmlFor="param-sybil-count"
                label="Sybil 节点数"
                tooltip="Sybil 随机矿工的最终节点数（1–20），覆盖默认节点数，与自适应对决中的节点数独立。"
                valueText={`${config.sybilMultiplier} 节点`}
              />
              <input
                id="param-sybil-count"
                type="range"
                min={1}
                max={20}
                step={1}
                value={config.sybilMultiplier}
                className="range-input range-sybil"
                onChange={(event: ChangeEvent<HTMLInputElement>): void =>
                  handleNumberChange('sybilMultiplier', event.target.value)
                }
              />
            </div>
          </div>
        </div>

        <div className="editor-section">
          <div className="section-caption">
            <span>评估防护</span>
            <span>验证开关</span>
          </div>

          <div className="toggle-list">
            <div className="toggle-row">
              <TooltipLabel
                label="隐藏测试"
                tooltip="启用后，有效准确率由 20% 公开准确率与 80% 隐藏准确率组成，用于识别答案记忆策略。"
              />
              <button
                type="button"
                role="switch"
                aria-checked={config.hiddenTestEnabled}
                aria-label="切换隐藏测试"
                className={`toggle-switch ${config.hiddenTestEnabled ? 'is-on' : ''}`}
                onClick={(): void => handleToggle('hiddenTestEnabled')}
              >
                <span className="toggle-thumb" />
                <span className="toggle-text">{config.hiddenTestEnabled ? '开' : '关'}</span>
              </button>
            </div>

            <div className="toggle-row">
              <TooltipLabel
                label="内容验证"
                tooltip="启用后，使用语义验证后的完整度，减少内容填充策略的优势。"
              />
              <button
                type="button"
                role="switch"
                aria-checked={config.contentValidationEnabled}
                aria-label="切换内容验证"
                className={`toggle-switch ${config.contentValidationEnabled ? 'is-on' : ''}`}
                onClick={(): void => handleToggle('contentValidationEnabled')}
              >
                <span className="toggle-thumb" />
                <span className="toggle-text">
                  {config.contentValidationEnabled ? '开' : '关'}
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className="editor-footnote">
          <span>固定种子： <code>{config.seed}</code></span>
          <span>权重自动平衡至 100%</span>
        </div>
      </div>
    </Panel>
  );
}

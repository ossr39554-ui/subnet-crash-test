import type { JSX, ReactNode } from 'react';
import { Info } from 'lucide-react';
import type { ActivePresetId } from '../../utils/weights';
import { Header } from './Header';

interface DashboardLayoutProps {
  activePreset: ActivePresetId;
  onSelectVulnerable: () => void;
  onSelectMitigated: () => void;
  onReset: () => void;
  onRunStress: () => void;
  stressRunning: boolean;
  children: ReactNode;
}

export function DashboardLayout({
  activePreset,
  onSelectVulnerable,
  onSelectMitigated,
  onReset,
  onRunStress,
  stressRunning,
  children,
}: DashboardLayoutProps): JSX.Element {
  return (
    <div className="app-shell">
      <div className="app-container">
        <Header
          activePreset={activePreset}
          onSelectVulnerable={onSelectVulnerable}
          onSelectMitigated={onSelectMitigated}
          onReset={onReset}
          onRunStress={onRunStress}
          stressRunning={stressRunning}
        />
        <main className="dashboard-main">{children}</main>
        <footer className="app-footer">
          <span className="disclaimer">
            <Info size={13} aria-hidden="true" />
            <span>
              简化链下经济模型 · 假设性成本 · 虚拟经济单位。结果不构成对真实 Bittensor 网络的安全审计。
            </span>
          </span>
          <span className="footer-meta">
            Phase 05 / 06 <span className="footer-divider">·</span> Release Candidate
          </span>
        </footer>
      </div>
    </div>
  );
}

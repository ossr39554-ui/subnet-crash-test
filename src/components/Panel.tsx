import type { JSX, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

interface PanelProps {
  id: string;
  title: string;
  subtitle?: string;
  icon: LucideIcon;
  label?: string;
  labelTone?: 'neutral' | 'success' | 'danger' | 'warning' | 'accent';
  headerAction?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function Panel({
  id,
  title,
  subtitle,
  icon: Icon,
  label,
  labelTone = 'neutral',
  headerAction,
  children,
  className = '',
}: PanelProps): JSX.Element {
  return (
    <section className={`panel ${className}`.trim()} aria-labelledby={id}>
      <div className="panel-heading">
        <div className="panel-title-wrap">
          <h2 id={id}>
            <Icon size={15} aria-hidden="true" />
            <span>{title}</span>
          </h2>
          {subtitle && <span className="panel-subtitle">{subtitle}</span>}
        </div>
        <div className="panel-heading-right">
          {headerAction}
          {label && <span className={`stage-label tone-${labelTone}`}>{label}</span>}
        </div>
      </div>
      {children}
    </section>
  );
}

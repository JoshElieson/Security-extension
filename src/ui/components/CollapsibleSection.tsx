import type { ReactNode } from 'react';
import { scoreTone } from '../utils/category-scores';

interface CollapsibleSectionProps {
  title: string;
  score?: number;
  count?: string | number;
  hint?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}

export function CollapsibleSection({
  title,
  score,
  count,
  hint,
  defaultOpen = false,
  children,
}: CollapsibleSectionProps) {
  const tone = score !== undefined ? scoreTone(score) : undefined;

  return (
    <details className="section collapsible" {...(defaultOpen ? { open: true } : {})}>
      <summary className="section-header">
        <span className="section-title">{title}</span>
        <span className="section-header-meta">
          {hint ? <span className="section-hint">{hint}</span> : null}
          {count !== undefined ? <span className="section-count">{count}</span> : null}
          {score !== undefined ? (
            <span
              className={`section-score section-score--${tone}`}
              aria-label={`Score ${score} out of 100`}
            >
              {score}
            </span>
          ) : null}
        </span>
      </summary>
      <div className="section-body">{children}</div>
    </details>
  );
}

import { CATEGORY_LABELS, RISK_COPY, getTopScoreFactors } from '../../shared/risk-copy';
import type { SecurityScoreBreakdown } from '../../shared/types';
import { CollapsibleSection } from './CollapsibleSection';

interface WhyScoreProps {
  score: SecurityScoreBreakdown;
}

export function WhyScore({ score }: WhyScoreProps) {
  const factors = getTopScoreFactors(score, 6);
  const hint =
    factors.length === 0
      ? 'No deductions'
      : `${factors.length} issue${factors.length === 1 ? '' : 's'}`;

  return (
    <CollapsibleSection title={RISK_COPY.scoreExplainTitle} hint={hint} count={factors.length || undefined}>
      {factors.length === 0 ? (
        <p className="empty">No deductions — minimal privacy or security concerns detected.</p>
      ) : (
        factors.map((item, i) => (
          <div key={`${item.label}-${i}`} className="breakdown-item">
            <span>
              {item.label}
              {item.detail && (
                <span className="breakdown-detail">{item.detail}</span>
              )}
            </span>
            <span>
              −{Math.abs(item.points)} · {CATEGORY_LABELS[item.category] ?? item.category}
            </span>
          </div>
        ))
      )}
    </CollapsibleSection>
  );
}

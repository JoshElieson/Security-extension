import type { SecurityScoreBreakdown } from '../../shared/types';

interface Props {
  score: SecurityScoreBreakdown;
}

export function ScoreBreakdown({ score }: Props) {
  if (score.items.length === 0) return null;

  return (
    <details className="section collapsible">
      <summary className="section-header">
        <span>Score Breakdown</span>
        <span className="section-count">{score.items.length} deductions</span>
      </summary>
      <div className="section-body">
        {score.items.map((item) => (
          <div key={item.label} className="breakdown-item">
            <span>{item.label}</span>
            <span>{item.points}</span>
          </div>
        ))}
      </div>
    </details>
  );
}

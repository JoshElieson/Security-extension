import type { ScanResult } from '../../shared/types';
import { getResultExplanation, getRiskLabel, riskLevelClass } from '../utils/result-copy';

interface PrimaryResultCardProps {
  scan: ScanResult;
}

function scoreTone(total: number): 'low' | 'medium' | 'high' {
  if (total >= 80) return 'low';
  if (total >= 60) return 'medium';
  return 'high';
}

export function PrimaryResultCard({ scan }: PrimaryResultCardProps) {
  const level = scan.score.riskLevel ?? 'low';
  const riskLabel = getRiskLabel(level);
  const explanation = getResultExplanation(scan);
  const tone = riskLevelClass(level);

  return (
    <section
      className={`primary-result primary-result--${tone}`}
      aria-label="Overall scan result"
    >
      <div className="primary-result-main">
        <p className="primary-result-label">{riskLabel}</p>
        <div className="primary-result-score-row">
          <span
            className={`primary-result-score ${scoreTone(scan.score.total)}`}
            aria-label={`Privacy score ${scan.score.total} out of 100`}
          >
            {scan.score.total}
          </span>
          <span className="primary-result-score-caption">/ 100</span>
          {scan.isDemo ? <span className="demo-badge">Demo</span> : null}
        </div>
      </div>

      <p className="primary-result-explanation">{explanation}</p>
    </section>
  );
}

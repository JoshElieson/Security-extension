import type { ScanResult, ScoreCategory } from '../../shared/types';
import { CATEGORY_LABELS } from '../../shared/risk-copy';
import { CollapsibleSection } from './CollapsibleSection';

interface Props {
  scan: ScanResult;
}

const CATEGORY_ORDER: ScoreCategory[] = [
  'network',
  'cookies',
  'storage',
  'permissions',
  'forms',
  'scripts',
];

function scoreColor(total: number): string {
  if (total >= 80) return 'var(--low)';
  if (total >= 60) return 'var(--medium)';
  return 'var(--high)';
}

export function Scorecard({ scan }: Props) {
  const subScores =
    scan.score.subScores ??
    CATEGORY_ORDER.map((category) => ({ category, score: scan.score.total, maxScore: 100 }));

  return (
    <CollapsibleSection title="Category scores" count={subScores.length}>
      <div className="subscores-grid">
        {subScores.map((sub) => (
          <div key={sub.category} className="subscore-card">
            <div className="subscore-header">
              <span>{CATEGORY_LABELS[sub.category] ?? sub.category}</span>
              <strong style={{ color: scoreColor(sub.score) }}>{sub.score}</strong>
            </div>
            <div className="subscore-bar">
              <div
                className="subscore-fill"
                style={{ width: `${sub.score}%`, background: scoreColor(sub.score) }}
              />
            </div>
          </div>
        ))}
      </div>
      <p className="url-line compact-url">{scan.url}</p>
    </CollapsibleSection>
  );
}

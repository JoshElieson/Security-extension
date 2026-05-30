import type { RiskFinding } from '../../shared/types';

interface Props {
  risks: RiskFinding[];
  limit?: number;
}

export function RiskList({ risks, limit = 6 }: Props) {
  const sorted = [...risks].sort((a, b) => b.scoreImpact - a.scoreImpact).slice(0, limit);

  return (
    <section className="section">
      <div className="section-header">
        <span>Top Risks</span>
        <span className="section-count">{risks.length} total</span>
      </div>
      <div className="section-body">
        {sorted.length === 0 ? (
          <p className="empty">No significant risks detected.</p>
        ) : (
          sorted.map((risk) => (
            <article key={risk.id} className="risk-item">
              <div className="risk-title-row">
                <span className={`severity ${risk.severity}`}>{risk.severity}</span>
                <span className="risk-title">{risk.title}</span>
              </div>
              <p className="risk-desc">{risk.description}</p>
              {risk.evidence && <p className="risk-evidence">{risk.evidence}</p>}
            </article>
          ))
        )}
      </div>
    </section>
  );
}

import type { DomainSummary, ScanResult } from '../../shared/types';
import { DOMAIN_CATEGORY_LABELS } from '../../shared/risk-copy';
import { CollapsibleSection } from './CollapsibleSection';

interface NetworkPanelProps {
  scan: ScanResult;
  score?: number;
  embedded?: boolean;
}

export function NetworkPanel({ scan, score, embedded = false }: NetworkPanelProps) {
  const thirdParty = scan.domains.filter((d) => d.isThirdParty);
  const recent = [...scan.network].sort((a, b) => b.timestamp - a.timestamp).slice(0, 25);
  const hint = `${scan.network.length} req · ${thirdParty.length} third-party`;

  const content = (
    <>
      <p className="section-intro">
        {scan.network.length} request(s) captured since navigation · {thirdParty.length} third-party
        domain(s)
      </p>

      <h3 className="section-subtitle">Domains ({scan.domains.length})</h3>
      {scan.domains.length === 0 ? (
        <p className="muted">No requests captured yet. Reload the page and scan again.</p>
      ) : (
        <ul className="domain-list">
          {scan.domains.map((d) => (
            <DomainCard key={d.host} domain={d} />
          ))}
        </ul>
      )}

      <h3 className="section-subtitle">Recent requests</h3>
      {recent.length === 0 ? (
        <p className="muted">No requests recorded.</p>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Domain</th>
                <th>Type</th>
                <th>Party</th>
                <th>Method</th>
                <th>Secure</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((r) => (
                <tr key={r.requestId}>
                  <td className="mono" title={r.url}>
                    {r.domain}
                  </td>
                  <td>{r.resourceType}</td>
                  <td>{r.isThirdParty ? 'Third' : 'First'}</td>
                  <td>{r.method}</td>
                  <td>{r.isSecure ? 'Yes' : 'No'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );

  if (embedded) {
    return content;
  }

  return (
    <CollapsibleSection title="Network activity" score={score} hint={hint} count={scan.domains.length}>
      {content}
    </CollapsibleSection>
  );
}

function DomainCard({ domain }: { domain: DomainSummary }) {
  const category = domain.category ?? 'unknown';
  const types = Object.entries(domain.resourceTypeCounts)
    .map(([t, n]) => `${t} (${n})`)
    .join(', ');

  return (
    <li className="domain-card">
      <div className="domain-card-header">
        <span className="domain-host mono">{domain.host}</span>
        <span className="badge">{DOMAIN_CATEGORY_LABELS[category] ?? category}</span>
      </div>
      <div className="domain-meta">
        {domain.requestCount} request(s) · {domain.isThirdParty ? 'Third-party' : 'First-party'}
        {domain.isTrackerLike ? ' · Tracker-like' : ''}
      </div>
      {types ? <div className="domain-types">{types}</div> : null}
    </li>
  );
}

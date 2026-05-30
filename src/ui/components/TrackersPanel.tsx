import type { DomainSummary, ScanResult } from '../../shared/types';
import { DOMAIN_CATEGORY_LABELS } from '../../shared/risk-copy';

interface TrackersPanelProps {
  scan: ScanResult;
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

export function TrackersPanel({ scan }: TrackersPanelProps) {
  const trackers = scan.domains.filter((d) => d.isTrackerLike);
  const thirdParty = scan.domains.filter((d) => d.isThirdParty && !d.isTrackerLike);
  const domains = trackers.length > 0 ? trackers : thirdParty;

  if (domains.length === 0) {
    return <p className="empty">No tracker-like or third-party domains flagged.</p>;
  }

  return (
    <>
      <p className="section-intro">
        {trackers.length > 0
          ? `${trackers.length} tracker-like domain(s) detected.`
          : `${thirdParty.length} third-party domain(s) contacted.`}
      </p>
      <ul className="domain-list">
        {domains.map((d) => (
          <DomainCard key={d.host} domain={d} />
        ))}
      </ul>
    </>
  );
}

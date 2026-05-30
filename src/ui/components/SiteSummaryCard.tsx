import { useState } from 'react';
import type { ScanResult } from '../../shared/types';
import { getSummaryImpactTier, scanHostname, type SummaryImpactTier } from '../utils/category-scores';
import { CookieStoragePanel } from './CookieStoragePanel';
import { PermissionsPanel } from './PermissionsPanel';
import { TrackersPanel } from './TrackersPanel';
import { ScriptsPanel } from './ScriptsPanel';
import { NetworkPanel } from './NetworkPanel';
import { SecurityPanel } from './SecurityPanel';

interface SiteSummaryCardProps {
  scan: ScanResult;
}

export type SummaryCategory =
  | 'cookies'
  | 'permissions'
  | 'trackers'
  | 'scripts'
  | 'network'
  | 'security';

interface SummaryGridItem {
  id: SummaryCategory;
  label: string;
  title: string;
  value: string;
  impact: SummaryImpactTier;
}

function buildSummaryGrid(scan: ScanResult): SummaryGridItem[] {
  const cookieCount = scan.cookies.length;
  const permissionCount = scan.permissions.length;
  const trackerCount = scan.domains.filter((d) => d.isTrackerLike).length;
  const thirdPartyScriptCount = scan.scripts.filter((s) => s.isThirdParty).length;
  const requestCount = scan.network.length;
  const isHttps = scan.url.startsWith('https://');
  const insecureRequestCount = scan.network.filter((r) => !r.isSecure).length;
  const securityCount = (isHttps ? 0 : 1) + insecureRequestCount;

  const rows: Array<[SummaryCategory, string, string, string]> = [
    ['cookies', 'Cookies', 'Cookies & Storage', String(cookieCount)],
    ['permissions', 'Permissions', 'Permissions', String(permissionCount)],
    ['trackers', 'Trackers', 'Trackers & Third Parties', String(trackerCount)],
    ['scripts', 'Scripts', 'Scripts & Page Behavior', String(thirdPartyScriptCount)],
    ['network', 'Network', 'Network Activity', String(requestCount)],
    ['security', 'Security', 'Security & Transport', String(securityCount)],
  ];

  return rows.map(([id, label, title, value]) => ({
    id,
    label,
    title,
    value,
    impact: getSummaryImpactTier(scan, id),
  }));
}

function CategoryDetail({ scan, category }: { scan: ScanResult; category: SummaryCategory }) {
  switch (category) {
    case 'cookies':
      return <CookieStoragePanel cookies={scan.cookies} storage={scan.storage} embedded />;
    case 'permissions':
      return <PermissionsPanel permissions={scan.permissions} embedded />;
    case 'trackers':
      return <TrackersPanel scan={scan} />;
    case 'scripts':
      return <ScriptsPanel scan={scan} />;
    case 'network':
      return <NetworkPanel scan={scan} embedded />;
    case 'security':
      return <SecurityPanel scan={scan} />;
    default:
      return null;
  }
}

export function SiteSummaryCard({ scan }: SiteSummaryCardProps) {
  const hostname = scanHostname(scan);
  const items = buildSummaryGrid(scan);
  const [selected, setSelected] = useState<SummaryCategory | null>(null);

  const selectedItem = items.find((item) => item.id === selected);

  function toggleCategory(id: SummaryCategory) {
    setSelected((current) => (current === id ? null : id));
  }

  return (
    <section className="site-summary-card" aria-label="Site summary">
      <h2 className="site-summary-name">{hostname}</h2>
      <div className="site-summary-grid" role="list">
        {items.map((item) => {
          const isSelected = selected === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="listitem"
              className={`site-summary-item${isSelected ? ' site-summary-item--selected' : ''}`}
              title={item.title}
              aria-expanded={isSelected}
              aria-controls={isSelected ? 'site-summary-detail' : undefined}
              onClick={() => toggleCategory(item.id)}
            >
              <span className="site-summary-label">{item.label}</span>
              <span className={`site-summary-value site-summary-value--${item.impact}`}>{item.value}</span>
            </button>
          );
        })}
      </div>

      {selected && selectedItem ? (
        <div
          id="site-summary-detail"
          className="site-summary-detail"
          aria-label={`${selectedItem.title} details`}
        >
          <h3 className="site-summary-detail-heading">{selectedItem.title}</h3>
          <div className="site-summary-detail-body">
            <CategoryDetail scan={scan} category={selected} />
          </div>
        </div>
      ) : null}
    </section>
  );
}

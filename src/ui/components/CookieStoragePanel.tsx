import { useMemo, useState } from 'react';
import type { CookieRecord, StorageSummary } from '../../shared/types';
import { cookieFlagsToLabels } from '../../shared/cookie-utils';
import { RISK_COPY } from '../../shared/risk-copy';
import { formatBytes } from './shared';
import { CollapsibleSection } from './CollapsibleSection';

interface CookieStoragePanelProps {
  cookies: CookieRecord[];
  storage: StorageSummary;
  score?: number;
  embedded?: boolean;
}

export function CookieStoragePanel({
  cookies,
  storage,
  score,
  embedded = false,
}: CookieStoragePanelProps) {
  const [filter, setFilter] = useState('');
  const highRisk = cookies.filter((c) => c.riskLevel === 'high' || c.riskLevel === 'critical').length;
  const hint = highRisk > 0 ? `${highRisk} high-risk` : undefined;

  const filtered = useMemo(() => {
    const q = filter.toLowerCase();
    return cookies.filter((c) => {
      const flags = cookieFlagsToLabels(c.riskFlags).join(' ');
      return c.name.toLowerCase().includes(q) || c.domain.toLowerCase().includes(q) || flags.toLowerCase().includes(q);
    });
  }, [cookies, filter]);

  const content = (
    <>
      <div className="storage-stats">
        <div className="storage-stat">
          <strong>{storage.localStorageKeyCount}</strong> localStorage
          <span className="mono muted-inline">{formatBytes(storage.estimatedLocalStorageBytes)}</span>
        </div>
        <div className="storage-stat">
          <strong>{storage.sessionStorageKeyCount}</strong> sessionStorage
          <span className="mono muted-inline">{formatBytes(storage.estimatedSessionStorageBytes)}</span>
        </div>
      </div>
      <p className="storage-note">{RISK_COPY.storagePrivacyNote}</p>
      <input
        type="text"
        className="filter-input"
        placeholder="Filter cookies…"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />
      {filtered.length === 0 ? (
        <p className="empty">No cookies match this filter.</p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Domain</th>
                <th>Secure</th>
                <th>HttpOnly</th>
                <th>SameSite</th>
                <th>Flags</th>
                <th>Risk</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={`${c.name}-${c.domain}`}>
                  <td className="mono">{c.name}</td>
                  <td className="mono">{c.domain}</td>
                  <td>{c.secure ? 'Yes' : 'No'}</td>
                  <td>{c.httpOnly ? 'Yes' : 'No'}</td>
                  <td>{c.sameSite}</td>
                  <td>{cookieFlagsToLabels(c.riskFlags).join(', ') || '—'}</td>
                  <td><span className={`severity ${c.riskLevel}`}>{c.riskLevel}</span></td>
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
    <CollapsibleSection title="Cookies & storage" score={score} hint={hint} count={`${cookies.length} cookies`}>
      {content}
    </CollapsibleSection>
  );
}

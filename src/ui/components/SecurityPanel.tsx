import type { ScanResult } from '../../shared/types';

interface SecurityPanelProps {
  scan: ScanResult;
}

export function SecurityPanel({ scan }: SecurityPanelProps) {
  const isHttps = scan.url.startsWith('https://');
  const insecureRequests = scan.network.filter((r) => !r.isSecure);
  const insecureForms = scan.forms.filter((f) => !f.isSecureAction);
  const riskyCookies = scan.cookies.filter(
    (c) => c.riskLevel === 'high' || c.riskLevel === 'critical',
  );

  return (
    <>
      <div className="security-summary">
        <div className="security-stat">
          <span className="security-stat-label">Page transport</span>
          <span className={`security-stat-value ${isHttps ? 'security-stat-value--ok' : 'security-stat-value--bad'}`}>
            {isHttps ? 'HTTPS' : 'Not secure'}
          </span>
        </div>
        <div className="security-stat">
          <span className="security-stat-label">Insecure requests</span>
          <span className={`security-stat-value ${insecureRequests.length === 0 ? 'security-stat-value--ok' : 'security-stat-value--bad'}`}>
            {insecureRequests.length}
          </span>
        </div>
        <div className="security-stat">
          <span className="security-stat-label">Insecure forms</span>
          <span className={`security-stat-value ${insecureForms.length === 0 ? 'security-stat-value--ok' : 'security-stat-value--bad'}`}>
            {insecureForms.length}
          </span>
        </div>
        <div className="security-stat">
          <span className="security-stat-label">High-risk cookies</span>
          <span className={`security-stat-value ${riskyCookies.length === 0 ? 'security-stat-value--ok' : 'security-stat-value--bad'}`}>
            {riskyCookies.length}
          </span>
        </div>
      </div>

      {insecureRequests.length > 0 ? (
        <>
          <h3 className="section-subtitle">Insecure requests</h3>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Domain</th>
                  <th>Type</th>
                  <th>Method</th>
                </tr>
              </thead>
              <tbody>
                {insecureRequests.slice(0, 20).map((r) => (
                  <tr key={r.requestId}>
                    <td className="mono">{r.domain}</td>
                    <td>{r.resourceType}</td>
                    <td>{r.method}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      {isHttps && insecureRequests.length === 0 && insecureForms.length === 0 && riskyCookies.length === 0 ? (
        <p className="empty">No transport or cookie security issues detected.</p>
      ) : null}
    </>
  );
}

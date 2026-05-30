import type { ScanResult } from '../../shared/types';

interface ResultsSummaryProps {
  scan: ScanResult;
}

type Severity = 'clean' | 'review' | 'risky';

interface SummaryItem {
  label: string;
  value: string;
  severity: Severity;
}

function severityClass(severity: Severity): string {
  return `finding-chip finding-chip--${severity}`;
}

function buildSummaryItems(scan: ScanResult): SummaryItem[] {
  const permissionCount = scan.permissions.length;
  const highPermissions = scan.permissions.filter(
    (p) => p.riskLevel === 'high' || p.riskLevel === 'critical',
  ).length;

  const thirdPartyScripts = scan.scripts.filter((s) => s.isThirdParty).length;

  const trackerDomains = scan.domains.filter((d) => d.isTrackerLike).length;
  const thirdPartyDomains = scan.domains.filter((d) => d.isThirdParty).length;

  const isHttps = scan.url.startsWith('https://');
  const insecureRequests = scan.network.filter((r) => !r.isSecure).length;

  let permissionSeverity: Severity = 'clean';
  if (highPermissions > 0) permissionSeverity = 'risky';
  else if (permissionCount > 0) permissionSeverity = 'review';

  let trackerSeverity: Severity = 'clean';
  if (trackerDomains >= 3) trackerSeverity = 'risky';
  else if (trackerDomains > 0 || thirdPartyDomains >= 8) trackerSeverity = 'review';

  let scriptSeverity: Severity = 'clean';
  if (thirdPartyScripts >= 5) scriptSeverity = 'risky';
  else if (thirdPartyScripts > 0) scriptSeverity = 'review';

  let transportSeverity: Severity = 'clean';
  if (!isHttps || insecureRequests > 0) {
    transportSeverity = isHttps && insecureRequests > 0 ? 'review' : 'risky';
  }

  return [
    {
      label: 'Permissions',
      value:
        permissionCount === 0
          ? 'None'
          : highPermissions > 0
            ? `${permissionCount} (${highPermissions} high-risk)`
            : `${permissionCount}`,
      severity: permissionSeverity,
    },
    {
      label: 'Trackers',
      value:
        trackerDomains === 0 && thirdPartyDomains === 0
          ? 'None flagged'
          : trackerDomains > 0
            ? `${trackerDomains} flagged`
            : `${thirdPartyDomains} third-party`,
      severity: trackerSeverity,
    },
    {
      label: 'Scripts',
      value: thirdPartyScripts === 0 ? 'First-party only' : `${thirdPartyScripts} third-party`,
      severity: scriptSeverity,
    },
    {
      label: 'Transport',
      value:
        insecureRequests > 0
          ? `HTTPS · ${insecureRequests} insecure`
          : isHttps
            ? 'HTTPS'
            : 'Not secure',
      severity: transportSeverity,
    },
  ];
}

export function ResultsSummary({ scan }: ResultsSummaryProps) {
  const items = buildSummaryItems(scan);

  return (
    <section className="key-findings" aria-label="Key findings">
      <h2 className="key-findings-heading">Key findings</h2>
      <div className="finding-grid">
        {items.map((item) => (
          <article key={item.label} className={severityClass(item.severity)}>
            <h3 className="finding-chip-label">{item.label}</h3>
            <p className="finding-chip-value">{item.value}</p>
          </article>
        ))}
      </div>
    </section>
  );
}

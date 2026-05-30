import { getOriginHost } from './domains';
import type { ScanReport, ScanResult } from './types';

/** Build a structured report object from a scan — used for JSON/HTML/Markdown export. */
export function buildScanReport(scan: ScanResult): ScanReport {
  const cookieRisks = scan.risks.filter((r) => r.category === 'cookie');
  const topFindings = [...scan.risks]
    .sort((a, b) => b.scoreImpact - a.scoreImpact)
    .slice(0, 8);

  return {
    scannedUrl: scan.url,
    timestamp: scan.scannedAt,
    overallScore: scan.score.total,
    riskLevel: scan.score.riskLevel,
    topFindings,
    thirdPartyDomains: scan.domains.filter((d) => d.isThirdParty),
    cookieRisks,
    permissionFindings: scan.permissions,
    formFindings: scan.forms,
    storageSummary: scan.storage,
    timelineSummary: scan.timeline,
    scoreBreakdown: scan.score,
  };
}

export function exportReportAsJson(scan: ScanResult): string {
  const report = buildScanReport(scan);
  return JSON.stringify(report, null, 2);
}

export function exportReportAsMarkdown(scan: ScanResult): string {
  const report = buildScanReport(scan);
  const lines: string[] = [
    '# WebGuard — Scan Report',
    '',
    `**URL:** ${report.scannedUrl}`,
    `**Scanned:** ${report.timestamp}`,
    `**Score:** ${report.overallScore}/100 (${report.riskLevel} risk)`,
    '',
    '## Top Findings',
    '',
  ];

  if (report.topFindings.length === 0) {
    lines.push('_No significant findings._');
  } else {
    report.topFindings.forEach((f) => {
      lines.push(`- **${f.title}** (${f.severity}) — ${f.description}`);
      if (f.evidence) lines.push(`  - Evidence: \`${f.evidence}\``);
    });
  }

  lines.push('', '## Third-Party Domains', '');
  report.thirdPartyDomains.forEach((d) => {
    lines.push(`- \`${d.host}\` — ${d.requestCount} request(s)${d.isTrackerLike ? ' _(tracker-like)_' : ''}`);
  });

  lines.push('', '## Cookie Risks', '');
  if (report.cookieRisks.length === 0) {
    lines.push('_No cookie-related risks._');
  } else {
    report.cookieRisks.forEach((r) => lines.push(`- ${r.title}: ${r.evidence ?? r.description}`));
  }

  lines.push('', '## Permissions & APIs', '');
  report.permissionFindings.forEach((p) => {
    lines.push(`- **${p.name}** (${p.state ?? 'unknown'}) — ${p.description}`);
  });

  lines.push('', '## Forms', '');
  report.formFindings.forEach((f) => {
    lines.push(
      `- \`${f.method} ${f.action}\` — fields: ${f.fieldTypes.join(', ') || 'none'}${f.submitsToThirdParty ? ' _(third-party)_' : ''}`,
    );
  });

  lines.push('', '## Storage', '');
  lines.push(`- localStorage keys: ${report.storageSummary.localStorageKeys.length}`);
  lines.push(`- sessionStorage keys: ${report.storageSummary.sessionStorageKeys.length}`);
  if (report.storageSummary.localStorageKeys.length) {
    lines.push(`  - Keys: ${report.storageSummary.localStorageKeys.join(', ')}`);
  }

  lines.push('', '## Timeline', '');
  report.timelineSummary.forEach((e) => {
    lines.push(`- ${new Date(e.timestamp).toISOString()} — **${e.label}**${e.detail ? `: ${e.detail}` : ''}`);
  });

  lines.push('', '## Score Breakdown', '');
  report.scoreBreakdown.items.forEach((item) => {
    lines.push(`- ${item.label}: ${item.points}`);
  });

  lines.push('', '---', '_Generated locally by WebGuard. No data was sent to external servers._');
  return lines.join('\n');
}

export function exportReportAsHtml(scan: ScanResult): string {
  const report = buildScanReport(scan);
  const riskColor = (level: string) =>
    level === 'high' ? '#dc2626' : level === 'medium' ? '#d97706' : '#16a34a';

  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const section = (title: string, body: string) =>
    `<section><h2>${esc(title)}</h2>${body}</section>`;

  const listItems = (items: string[]) =>
    items.length ? `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>` : '<p class="muted">None</p>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Scan Report — ${esc(report.scannedUrl)}</title>
  <style>
    :root { font-family: system-ui, -apple-system, sans-serif; color: #1e293b; background: #f8fafc; }
    body { max-width: 720px; margin: 2rem auto; padding: 0 1.5rem; line-height: 1.5; }
    h1 { font-size: 1.5rem; margin-bottom: 0.25rem; }
    h2 { font-size: 1.1rem; margin-top: 1.75rem; border-bottom: 1px solid #e2e8f0; padding-bottom: 0.35rem; }
    .hero { background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 1.25rem; margin: 1.5rem 0; }
    .score { font-size: 2.5rem; font-weight: 700; }
    .badge { display: inline-block; padding: 0.15rem 0.6rem; border-radius: 999px; font-size: 0.85rem; font-weight: 600; color: #fff; }
    .muted { color: #64748b; font-size: 0.9rem; }
    code { background: #f1f5f9; padding: 0.1rem 0.35rem; border-radius: 4px; font-size: 0.85rem; }
    ul { padding-left: 1.25rem; }
    li { margin: 0.35rem 0; }
    footer { margin-top: 2rem; font-size: 0.8rem; color: #94a3b8; }
  </style>
</head>
<body>
  <h1><strong>Web</strong>Guard</h1>
  <p class="muted">Privacy &amp; security scan report</p>
  <div class="hero">
    <div class="score" style="color: ${riskColor(report.riskLevel)}">${report.overallScore}</div>
    <span class="badge" style="background: ${riskColor(report.riskLevel)}">${esc(report.riskLevel)} risk</span>
    <p><strong>URL:</strong> <code>${esc(report.scannedUrl)}</code></p>
    <p class="muted">Scanned ${esc(report.timestamp)}</p>
  </div>
  ${section(
    'Top Findings',
    listItems(
      report.topFindings.map(
        (f) =>
          `<strong>${esc(f.title)}</strong> (${f.severity}) — ${esc(f.description)}${f.evidence ? `<br/><code>${esc(f.evidence)}</code>` : ''}`,
      ),
    ),
  )}
  ${section(
    'Third-Party Domains',
    listItems(
      report.thirdPartyDomains.map(
        (d) =>
          `<code>${esc(d.host)}</code> — ${d.requestCount} request(s)${d.isTrackerLike ? ' <em>(tracker-like)</em>' : ''}`,
      ),
    ),
  )}
  ${section(
    'Cookie Risks',
    listItems(report.cookieRisks.map((r) => `${esc(r.title)}${r.evidence ? `: <code>${esc(r.evidence)}</code>` : ''}`)),
  )}
  ${section(
    'Permissions &amp; APIs',
    listItems(report.permissionFindings.map((p) => `<strong>${esc(p.name)}</strong> — ${esc(p.description)}`)),
  )}
  ${section(
    'Forms',
    listItems(
      report.formFindings.map(
        (f) =>
          `<code>${esc(f.method)} ${esc(f.action)}</code> — ${esc(f.fieldTypes.join(', '))}${f.submitsToThirdParty ? ' (third-party)' : ''}`,
      ),
    ),
  )}
  ${section(
    'Storage',
    `<p>localStorage: ${report.storageSummary.localStorageKeys.length} key(s)<br/>sessionStorage: ${report.storageSummary.sessionStorageKeys.length} key(s)</p>`,
  )}
  ${section(
    'Timeline',
    listItems(
      report.timelineSummary.map(
        (e) => `${esc(new Date(e.timestamp).toISOString())} — <strong>${esc(e.label)}</strong>${e.detail ? `: ${esc(e.detail)}` : ''}`,
      ),
    ),
  )}
  <footer>Generated locally. No browsing data was transmitted to external servers.</footer>
</body>
</html>`;
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function exportFilename(scan: ScanResult, ext: string): string {
  const host = getOriginHost(scan.url).replace(/\./g, '-') || 'scan';
  const date = scan.scannedAt.slice(0, 10);
  return `wpv-report-${host}-${date}.${ext}`;
}

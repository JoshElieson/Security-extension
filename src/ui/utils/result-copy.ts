import type { RiskLevel, ScanResult } from '../../shared/types';

export function getRiskLabel(level: RiskLevel): string {
  switch (level) {
    case 'low':
      return 'Safe';
    case 'medium':
      return 'Low risk';
    case 'high':
      return 'Needs review';
    case 'critical':
      return 'Risky';
    default:
      return 'Needs review';
  }
}

function formatConcernList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`;
}

export function getResultExplanation(scan: ScanResult): string {
  const level = scan.score.riskLevel;
  const trackers = scan.domains.filter((d) => d.isTrackerLike).length;
  const highPerms = scan.permissions.filter(
    (p) => p.riskLevel === 'high' || p.riskLevel === 'critical',
  ).length;
  const thirdPartyScripts = scan.scripts.filter((s) => s.isThirdParty).length;
  const isHttps = scan.url.startsWith('https://');
  const insecureRequests = scan.network.filter((r) => !r.isSecure).length;

  const concerns: string[] = [];
  if (trackers > 0) {
    concerns.push(`${trackers} tracker-like domain${trackers === 1 ? '' : 's'}`);
  }
  if (highPerms > 0) {
    concerns.push('high-risk permission requests');
  }
  if (thirdPartyScripts >= 3) {
    concerns.push('multiple third-party scripts');
  } else if (thirdPartyScripts > 0) {
    concerns.push('third-party scripts');
  }
  if (!isHttps) {
    concerns.push('no HTTPS');
  } else if (insecureRequests > 0) {
    concerns.push('mixed or insecure content');
  }

  if (level === 'low') {
    if (concerns.length === 0) {
      return 'This page appears low risk. No suspicious trackers or dangerous permission requests were found.';
    }
    return 'Overall score looks good, with only minor signals to be aware of.';
  }

  if (level === 'medium') {
    if (concerns.length === 0) {
      return 'Some minor privacy signals were detected, but nothing critical stands out.';
    }
    return `Some privacy signals detected, including ${formatConcernList(concerns)}. Worth a quick review.`;
  }

  if (level === 'high') {
    if (concerns.length === 0) {
      return 'Several concerns were found on this page. Review the highlights below before sharing sensitive data.';
    }
    return `Several concerns found — notably ${formatConcernList(concerns)}. Review before sharing sensitive data.`;
  }

  if (concerns.length === 0) {
    return 'Multiple high-risk signals detected. Exercise caution before entering personal or sensitive information.';
  }
  return `Multiple high-risk signals detected, including ${formatConcernList(concerns)}. Exercise caution on this page.`;
}

export function riskLevelClass(level: RiskLevel): 'safe' | 'low' | 'review' | 'risky' {
  switch (level) {
    case 'low':
      return 'safe';
    case 'medium':
      return 'low';
    case 'high':
      return 'review';
    case 'critical':
      return 'risky';
    default:
      return 'review';
  }
}

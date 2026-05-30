import { getOriginHost } from '../../shared/domains';
import type { ScanResult } from '../../shared/types';
import { RISK_COPY } from '../../shared/risk-copy';

export type DisplayStatus = 'not-scanned' | 'scanning' | 'complete' | 'error' | 'blocked';

interface StatusCardProps {
  status: DisplayStatus;
  scan?: ScanResult;
  error?: string;
  tabUrl?: string;
}

const CHIP_CLASS: Record<Exclude<DisplayStatus, 'complete'>, string> = {
  'not-scanned': 'status-chip status-chip--neutral',
  scanning: 'status-chip status-chip--info',
  error: 'status-chip status-chip--danger',
  blocked: 'status-chip status-chip--neutral',
};

function chipLabel(status: DisplayStatus, scan?: ScanResult): string {
  if (status === 'not-scanned') return 'Not scanned';
  if (status === 'scanning') return 'Scanning';
  if (status === 'blocked') return 'Blocked';
  if (status === 'error') return 'Scan failed';

  const level = scan?.score.riskLevel ?? 'low';
  if (level === 'low') return 'Safe';
  if (level === 'medium') return 'Low risk';
  if (level === 'high') return 'Needs review';
  return 'Risky';
}

function chipClass(status: DisplayStatus, scan?: ScanResult): string {
  if (status === 'complete') {
    const level = scan?.score.riskLevel ?? 'low';
    if (level === 'low') return 'status-chip status-chip--success';
    if (level === 'medium') return 'status-chip status-chip--warning';
    return 'status-chip status-chip--danger';
  }
  return CHIP_CLASS[status];
}

export function isNoScanYetError(error?: string): boolean {
  if (!error) return false;
  return /no scan for this tab/i.test(error);
}

export function isRestrictedPageError(error?: string): boolean {
  if (!error) return false;
  return /cannot scan this page/i.test(error);
}

function description(status: DisplayStatus, scan?: ScanResult, error?: string, tabUrl?: string): string {
  if (status === 'blocked') {
    return RISK_COPY.blockedDescription;
  }
  if (status === 'scanning') {
    return RISK_COPY.loadingDescription;
  }
  if (status === 'not-scanned') {
    return RISK_COPY.notScannedDescription;
  }
  if (status === 'error') {
    if (isRestrictedPageError(error)) {
      return RISK_COPY.errorRestrictedDescription;
    }
    return error || RISK_COPY.errorGenericDescription;
  }
  if (scan) {
    return 'Expand a section below for full details.';
  }
  if (tabUrl) {
    const host = getOriginHost(tabUrl);
    if (host) return `Ready to scan ${host}.`;
  }
  return RISK_COPY.notScannedDescription;
}

export function StatusCard({ status, scan, error, tabUrl }: StatusCardProps) {
  const desc = description(status, scan, error, tabUrl);
  const compact = status === 'complete' && scan;

  if (compact) {
    return null;
  }

  return (
    <section className="status-card" aria-live="polite">
      <div className="status-card-row">
        <span className={chipClass(status, scan)}>{chipLabel(status, scan)}</span>
      </div>
      {desc ? <p className="status-card-desc">{desc}</p> : null}
    </section>
  );
}


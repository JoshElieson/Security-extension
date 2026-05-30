/** Host normalization and third-party classification. */

import type { DomainSummary, NetworkRequestRecord } from './types';

export type DomainCategory =
  | 'analytics'
  | 'ads'
  | 'cdn'
  | 'social'
  | 'payment'
  | 'api'
  | 'unknown';

export function normalizeHost(input: string): string {
  try {
    const url = input.includes('://') ? new URL(input) : new URL(`https://${input}`);
    return url.hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return input.replace(/^www\./, '').toLowerCase();
  }
}

export function extractHostname(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

export function isScannableUrl(url: string): boolean {
  return (
    (url.startsWith('http://') || url.startsWith('https://')) &&
    !url.startsWith('chrome://') &&
    !url.startsWith('chrome-extension://')
  );
}

export function getOrigin(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return '';
  }
}

export function getOriginHost(originOrUrl: string): string {
  try {
    const url = new URL(originOrUrl);
    return normalizeHost(url.hostname);
  } catch {
    return normalizeHost(originOrUrl);
  }
}

export function isSecureUrl(url: string): boolean {
  try {
    return new URL(url).protocol === 'https:';
  } catch {
    return false;
  }
}

/** Returns true when request host differs from page origin host. */
export function isThirdPartyHost(pageHost: string, requestHost: string): boolean {
  const page = normalizeHost(pageHost);
  const req = normalizeHost(requestHost);
  if (page === req) return false;
  return !(req.endsWith(`.${page}`) || page.endsWith(`.${req}`));
}

/** Returns true when request URL targets a different site than the page URL/origin. */
export function isThirdParty(pageOrigin: string, requestUrl: string): boolean {
  const pageHost = getOriginHost(pageOrigin);
  const requestHost = getOriginHost(requestUrl);
  return isThirdPartyHost(pageHost, requestHost);
}

const CATEGORY_PATTERNS: { category: DomainCategory; patterns: RegExp[] }[] = [
  {
    category: 'analytics',
    patterns: [/google-analytics\.com$/, /googletagmanager\.com$/, /segment\.(io|com)$/],
  },
  {
    category: 'ads',
    patterns: [/doubleclick\.net$/, /googlesyndication\.com$/, /adnxs\.com$/],
  },
  { category: 'cdn', patterns: [/cloudflare\.com$/, /cloudfront\.net$/, /fastly\.net$/] },
  { category: 'social', patterns: [/facebook\.com$/, /twitter\.com$/, /linkedin\.com$/] },
  { category: 'payment', patterns: [/stripe\.com$/, /paypal\.com$/] },
  { category: 'api', patterns: [/\.api\./, /^api\./] },
];

export function classifyDomain(host: string): DomainCategory {
  const normalized = normalizeHost(host);
  for (const rule of CATEGORY_PATTERNS) {
    if (rule.patterns.some((p) => p.test(normalized))) return rule.category;
  }
  return 'unknown';
}

/** Aggregate captured network requests into per-domain summaries. */
export function aggregateDomains(
  requests: NetworkRequestRecord[],
  trackerSet?: Set<string>,
): DomainSummary[] {
  const byHost = new Map<string, DomainSummary>();

  for (const req of requests) {
    const host = normalizeHost(extractHostname(req.url) ?? req.domain ?? '');
    if (!host) continue;

    let summary = byHost.get(host);
    if (!summary) {
      summary = {
        host,
        requestCount: 0,
        isThirdParty: req.isThirdParty,
        resourceTypeCounts: {},
        category: classifyDomain(host),
        isTrackerLike: trackerSet?.has(host),
      };
      byHost.set(host, summary);
    }
    summary.requestCount += 1;
    summary.resourceTypeCounts[req.resourceType] =
      (summary.resourceTypeCounts[req.resourceType] ?? 0) + 1;
  }

  return [...byHost.values()].sort((a, b) => b.requestCount - a.requestCount);
}

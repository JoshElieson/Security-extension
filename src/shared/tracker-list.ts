/** Static tracker-like domain list for MVP classification. */

export const TRACKER_DOMAINS: readonly string[] = [
  'google-analytics.com',
  'googletagmanager.com',
  'doubleclick.net',
  'facebook.net',
  'connect.facebook.net',
  'hotjar.com',
  'segment.io',
  'mixpanel.com',
  'amplitude.com',
  'clarity.ms',
  'adservice.google.com',
  'scorecardresearch.com',
  'quantserve.com',
  'taboola.com',
  'outbrain.com',
  'criteo.com',
  'bing.com',
  'analytics.twitter.com',
];

export function getTrackerHostSet(): Set<string> {
  return new Set(TRACKER_DOMAINS.map((d) => d.toLowerCase()));
}

/** Alias used by scan-manager and architecture docs. */
export const isTrackerLike = isTrackerLikeHost;

export function isTrackerLikeHost(host: string): boolean {
  const normalized = host.toLowerCase();
  return TRACKER_DOMAINS.some(
    (tracker) => normalized === tracker || normalized.endsWith(`.${tracker}`),
  );
}

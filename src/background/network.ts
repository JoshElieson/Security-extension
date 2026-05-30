import type { NetworkRequestRecord, TimelineEvent } from '../shared/types';
import { extractHostname, isThirdParty, isSecureUrl, normalizeHost } from '../shared/domains';
import { createTimelineEvent } from '../shared/types';

const tabRequests = new Map<number, NetworkRequestRecord[]>();
const tabTimeline = new Map<number, TimelineEvent[]>();

const MAX_REQUESTS = 500;

export function clearTabNetwork(tabId: number): void {
  tabRequests.set(tabId, []);
  tabTimeline.set(tabId, []);
}

export function resetTabNetwork(tabId: number, _pageHost: string): void {
  clearTabNetwork(tabId);
}

export function getTabNetwork(tabId: number): NetworkRequestRecord[] {
  return tabRequests.get(tabId) ?? [];
}

export function getTabNetworkTimeline(tabId: number): TimelineEvent[] {
  return tabTimeline.get(tabId) ?? [];
}

/**
 * Network capture via chrome.webRequest (MV3 read-only).
 *
 * Limitations:
 * - Request bodies and response headers are not available.
 * - tabId is -1 for some service-worker-initiated requests (skipped).
 * - initiator may be missing for older subresource types; documentUrl is used as fallback.
 */
export function initNetworkCapture(): void {
  chrome.webRequest.onBeforeRequest.addListener(
    (details) => {
      if (details.tabId < 0) return;

      const list = tabRequests.get(details.tabId) ?? [];
      if (list.length >= MAX_REQUESTS) return;

      const documentUrl = (details as chrome.webRequest.WebRequestBodyDetails & { documentUrl?: string })
        .documentUrl;
      const pageOrigin = details.initiator ?? documentUrl ?? details.url;
      const domain = normalizeHost(extractHostname(details.url) ?? '');
      if (!domain) return;

      const record: NetworkRequestRecord = {
        requestId: String(details.requestId),
        url: details.url,
        domain,
        method: details.method,
        resourceType: details.type ?? 'other',
        initiator: details.initiator,
        isThirdParty: isThirdParty(pageOrigin, details.url),
        isSecure: isSecureUrl(details.url),
        timestamp: details.timeStamp,
      };

      list.push(record);
      tabRequests.set(details.tabId, list);

      const events = tabTimeline.get(details.tabId) ?? [];
      events.push(
        createTimelineEvent(
          'network',
          `${record.isThirdParty ? 'Third-party' : 'First-party'} ${record.resourceType}`,
          domain,
        ),
      );
      tabTimeline.set(details.tabId, events);
    },
    { urls: ['<all_urls>'] },
  );

  chrome.tabs.onRemoved.addListener((tabId) => {
    tabRequests.delete(tabId);
    tabTimeline.delete(tabId);
  });
}

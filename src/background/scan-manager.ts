import type { ContentScanPayload, ScanResult, TimelineEvent } from '../shared/types';
import { createTimelineEvent } from '../shared/types';
import { STORAGE_KEYS } from '../shared/constants';
import { aggregateDomains, getOriginHost } from '../shared/domains';
import { getTrackerHostSet } from '../shared/tracker-list';
import { computeScore, enrichDomainsWithTrackers } from '../shared/scoring';
import { getCookiesForUrl } from './cookies';
import { clearTabNetwork, getTabNetwork, getTabNetworkTimeline } from './network';

export { clearTabNetwork };

const scans = new Map<number, ScanResult>();
const scanningTabs = new Set<number>();

export function isTabScanInProgress(tabId: number): boolean {
  return scanningTabs.has(tabId);
}

export function setTabScanInProgress(tabId: number, inProgress: boolean): void {
  if (inProgress) scanningTabs.add(tabId);
  else scanningTabs.delete(tabId);
}

function scanStorageKey(tabId: number): string {
  return `${STORAGE_KEYS.scanPrefix}${tabId}`;
}

function emptyStorage(): ContentScanPayload['storage'] {
  return {
    localStorageKeyCount: 0,
    sessionStorageKeyCount: 0,
    localStorageKeys: [],
    sessionStorageKeys: [],
  };
}

function buildTimeline(
  url: string,
  networkTimeline: TimelineEvent[],
  cookieTimeline: TimelineEvent[],
  contentTimeline: TimelineEvent[],
): TimelineEvent[] {
  return [
    createTimelineEvent('scan', 'Page scanned', url),
    ...networkTimeline.slice(-40),
    ...cookieTimeline,
    ...contentTimeline,
  ].sort((a, b) => a.timestamp - b.timestamp);
}

export async function persistScan(scan: ScanResult): Promise<void> {
  scans.set(scan.tabId, scan);
  await chrome.storage.session.set({ [scanStorageKey(scan.tabId)]: scan });
}

export function getInMemoryScan(tabId: number): ScanResult | undefined {
  return scans.get(tabId);
}

export async function loadScan(tabId: number): Promise<ScanResult | undefined> {
  const cached = scans.get(tabId);
  if (cached) return cached;
  const stored = await chrome.storage.session.get(scanStorageKey(tabId));
  const scan = stored[scanStorageKey(tabId)] as ScanResult | undefined;
  if (scan) scans.set(tabId, scan);
  return scan;
}

export async function clearScan(tabId: number): Promise<void> {
  scans.delete(tabId);
  await chrome.storage.session.remove(scanStorageKey(tabId));
}

export async function buildScanFromTab(
  tabId: number,
  url: string,
  content?: ContentScanPayload,
): Promise<ScanResult> {
  const origin = (() => {
    try {
      return new URL(url).origin;
    } catch {
      return url;
    }
  })();

  const network = getTabNetwork(tabId);
  const trackerSet = getTrackerHostSet();
  const domains = enrichDomainsWithTrackers(aggregateDomains(network, trackerSet));
  const { cookies, timeline: cookieTimeline } = await getCookiesForUrl(url);
  const networkTimeline = getTabNetworkTimeline(tabId);
  const contentTimeline = content?.timeline ?? [];

  const partial: Omit<ScanResult, 'score' | 'risks'> = {
    id: `scan-${tabId}-${Date.now()}`,
    tabId,
    url,
    origin,
    scannedAt: new Date().toISOString(),
    status: 'ready',
    network,
    domains,
    cookies,
    storage: content?.storage ?? emptyStorage(),
    permissions: content?.permissions ?? [],
    scripts: content?.scripts ?? [],
    forms: content?.forms ?? [],
    timeline: buildTimeline(url, networkTimeline, cookieTimeline, contentTimeline),
  };

  const { score, risks } = computeScore(partial);
  const scan: ScanResult = { ...partial, score, risks };
  await persistScan(scan);
  return scan;
}

export function mergeContentPayload(tabId: number, payload: ContentScanPayload): ScanResult | undefined {
  const existing = scans.get(tabId);
  if (!existing) return undefined;

  const merged: Omit<ScanResult, 'score' | 'risks'> = {
    ...existing,
    storage: payload.storage,
    permissions: payload.permissions,
    scripts: payload.scripts,
    forms: payload.forms,
    timeline: [...existing.timeline, ...(payload.timeline ?? [])],
  };
  const { score, risks } = computeScore(merged);
  const scan: ScanResult = { ...merged, score, risks };
  void persistScan(scan);
  return scan;
}

export function getPageHost(url: string): string {
  return getOriginHost(url);
}

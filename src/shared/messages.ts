import { MESSAGE_TYPES, MSG } from './constants';
import { getOrigin } from './domains';
import { getHostname, normalizeHost } from './domainUtils';
import type {
  ExtensionMessage,
  MessageResponse,
  PageMetadata,
  ScanResult,
  ScanStatus,
  TabScanState,
} from './types';

export { MESSAGE_TYPES, MSG };

function isExtensionMessage(msg: unknown): msg is ExtensionMessage {
  return (
    typeof msg === 'object' &&
    msg !== null &&
    'type' in msg &&
    typeof (msg as { type: unknown }).type === 'string'
  );
}

/** UI or content → background */
export function sendToBackground<T = MessageResponse<ScanResult>>(
  message: ExtensionMessage,
): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage(message, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      resolve(response as T);
    });
  });
}

export function parseMessage(data: unknown): ExtensionMessage | null {
  if (!isExtensionMessage(data)) return null;
  return data;
}

function mapScanStatus(scan: ScanResult | null | undefined): ScanStatus {
  if (!scan) return 'idle';
  if (scan.status === 'scanning') return 'scanning';
  if (scan.status === 'error') return 'error';
  return 'ready';
}

export function scanToTabState(
  tabId: number,
  scan: ScanResult | null | undefined,
  pageMetadata?: PageMetadata,
  lastError?: string,
): TabScanState {
  const url = scan?.url ?? pageMetadata?.url ?? '';
  return {
    tabId,
    url,
    hostname:
      getHostname(url) ||
      (pageMetadata?.hostname ? normalizeHost(pageMetadata.hostname) : ''),
    status: lastError ? 'error' : mapScanStatus(scan),
    lastError,
    pageMetadata,
    scan: scan ?? undefined,
  };
}

function pageMetadataFromTab(tab: chrome.tabs.Tab): PageMetadata | undefined {
  if (!tab.url) return undefined;
  return {
    url: tab.url,
    origin: getOrigin(tab.url),
    hostname: getHostname(tab.url),
    title: tab.title ?? '',
    referrer: '',
    collectedAt: new Date().toISOString(),
  };
}

export async function fetchTabScanState(): Promise<TabScanState> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    return { tabId: -1, url: '', hostname: '', status: 'idle' };
  }

  const pageMetadata = pageMetadataFromTab(tab);

  const res = await sendToBackground<MessageResponse<ScanResult>>({
    type: MESSAGE_TYPES.GET_SCAN,
    tabId: tab.id,
  });

  if (!res.ok) {
    return scanToTabState(tab.id, null, pageMetadata, res.error);
  }

  return scanToTabState(tab.id, res.data, pageMetadata);
}

export async function requestTabScan(): Promise<TabScanState> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    return { tabId: -1, url: '', hostname: '', status: 'error', lastError: 'No active tab' };
  }

  const res = await sendToBackground<MessageResponse<ScanResult>>({
    type: MESSAGE_TYPES.START_SCAN,
    tabId: tab.id,
  });

  if (!res.ok) {
    return scanToTabState(tab.id, null, undefined, res.error);
  }

  return scanToTabState(tab.id, res.data, undefined);
}

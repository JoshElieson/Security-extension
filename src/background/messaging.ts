import { MSG } from '../shared/constants';
import { isScannableUrl } from '../shared/domains';
import type { ContentScanPayload, MessageResponse, ScanResult } from '../shared/types';
import { buildScanFromTab, isTabScanInProgress, loadScan, setTabScanInProgress } from './scan-manager';

export { isScannableUrl };

export const SCAN_IN_PROGRESS_ERROR = 'Scan in progress.';

async function requestContentScan(tabId: number): Promise<ContentScanPayload | undefined> {
  try {
    const result = await chrome.tabs.sendMessage(tabId, { type: MSG.START_SCAN });
    return result as ContentScanPayload | undefined;
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId },
        files: ['src/content/index.ts'],
      });
      const result = await chrome.tabs.sendMessage(tabId, { type: MSG.START_SCAN });
      return result as ContentScanPayload | undefined;
    } catch {
      return undefined;
    }
  }
}

export async function runScanForTab(tabId: number): Promise<MessageResponse<ScanResult>> {
  const tab = await chrome.tabs.get(tabId);
  if (!tab.url || !isScannableUrl(tab.url)) {
    return { ok: false, error: 'Cannot scan this page type. Open a regular http(s) website.' };
  }
  if (isTabScanInProgress(tabId)) {
    return { ok: false, error: SCAN_IN_PROGRESS_ERROR };
  }
  setTabScanInProgress(tabId, true);
  try {
    const content = await requestContentScan(tabId);
    const scan = await buildScanFromTab(tabId, tab.url, content);
    return { ok: true, data: scan };
  } finally {
    setTabScanInProgress(tabId, false);
  }
}

async function scanMatchesTabUrl(tabId: number, scan: ScanResult): Promise<boolean> {
  try {
    const tab = await chrome.tabs.get(tabId);
    return Boolean(tab.url && tab.url === scan.url);
  } catch {
    return false;
  }
}

export async function handleMessage(
  message: { type: string; tabId?: number; payload?: ContentScanPayload },
  sender: chrome.runtime.MessageSender,
): Promise<MessageResponse<ScanResult>> {
  const tabId = message.tabId ?? sender.tab?.id;

  if (message.type === MSG.GET_SCAN) {
    if (tabId === undefined) return { ok: false, error: 'No active tab' };
    if (isTabScanInProgress(tabId)) {
      return { ok: false, error: SCAN_IN_PROGRESS_ERROR };
    }
    const scan = await loadScan(tabId);
    if (!scan) return { ok: false, error: 'No scan for this tab. Run Scan first.' };
    if (!(await scanMatchesTabUrl(tabId, scan))) {
      return { ok: false, error: 'No scan for this tab. Run Scan first.' };
    }
    return { ok: true, data: scan };
  }

  if (message.type === MSG.START_SCAN || message.type === MSG.SCAN_REQUEST) {
    if (tabId === undefined) return { ok: false, error: 'No active tab' };
    return runScanForTab(tabId);
  }

  return { ok: false, error: 'Unknown message type' };
}

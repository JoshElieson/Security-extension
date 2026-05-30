import { useCallback, useEffect, useState } from 'react';
import { STORAGE_KEYS } from '../../shared/constants';
import { isScannableUrl } from '../../shared/domains';
import { fetchTabScanState, requestTabScan } from '../../shared/messages';
import type { TabScanState } from '../../shared/types';
import { getScanCounts } from '../../shared/scan-utils';

const emptyState: TabScanState = {
  tabId: -1,
  url: '',
  hostname: '',
  status: 'idle',
};

const SCAN_IN_PROGRESS_RE = /scan in progress/i;
const POLL_INTERVAL_MS = 400;
const MAX_POLL_ATTEMPTS = 12;

function isScanInProgressError(error?: string): boolean {
  if (!error) return false;
  return SCAN_IN_PROGRESS_RE.test(error);
}

function isNoScanYetError(error?: string): boolean {
  if (!error) return false;
  return /no scan for this tab/i.test(error);
}

async function getActiveTabId(): Promise<number | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab?.id;
}

function scanStorageKeyForTab(tabId: number): string {
  return `${STORAGE_KEYS.scanPrefix}${tabId}`;
}

export function useScan() {
  const [state, setState] = useState<TabScanState>(emptyState);
  const [loading, setLoading] = useState(true);

  const applyTabState = useCallback((next: TabScanState) => {
    setState(next);
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      let tabState = await fetchTabScanState();

      if (
        tabState.tabId > 0 &&
        !tabState.scan &&
        (isNoScanYetError(tabState.lastError) || isScanInProgressError(tabState.lastError))
      ) {
        for (let i = 0; i < MAX_POLL_ATTEMPTS; i++) {
          await new Promise((r) => setTimeout(r, POLL_INTERVAL_MS));
          tabState = await fetchTabScanState();
          if (tabState.scan || (!isNoScanYetError(tabState.lastError) && !isScanInProgressError(tabState.lastError))) {
            break;
          }
        }
      }

      if (
        tabState.tabId > 0 &&
        !tabState.scan &&
        isNoScanYetError(tabState.lastError) &&
        isScannableUrl(tabState.url)
      ) {
        tabState = await requestTabScan();
      }

      if (isScanInProgressError(tabState.lastError) && !tabState.scan) {
        tabState = { ...tabState, status: 'scanning', lastError: undefined };
      }

      applyTabState(tabState);
    } catch {
      applyTabState(emptyState);
    } finally {
      setLoading(false);
    }
  }, [applyTabState]);

  const startScan = useCallback(async () => {
    setLoading(true);
    setState((prev) => ({ ...prev, status: 'scanning', lastError: undefined }));
    try {
      const tabState = await requestTabScan();
      applyTabState(tabState);
    } catch (e) {
      applyTabState({
        ...emptyState,
        status: 'error',
        lastError: e instanceof Error ? e.message : 'Scan failed',
      });
    } finally {
      setLoading(false);
    }
  }, [applyTabState]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const onStorageChanged = (
      changes: { [key: string]: chrome.storage.StorageChange },
      areaName: string,
    ) => {
      if (areaName !== 'session') return;
      const prefix = STORAGE_KEYS.scanPrefix;
      const hasScanChange = Object.keys(changes).some((key) => key.startsWith(prefix));
      if (!hasScanChange) return;
      void getActiveTabId().then((tabId) => {
        if (tabId === undefined) return;
        const key = scanStorageKeyForTab(tabId);
        if (key in changes) void refresh();
      });
    };

    chrome.storage.onChanged.addListener(onStorageChanged);
    return () => chrome.storage.onChanged.removeListener(onStorageChanged);
  }, [refresh]);

  const counts = getScanCounts(state.scan);
  const scanning = state.status === 'scanning' && !state.scan;

  return {
    scan: state.scan,
    loading,
    scanning,
    error: state.lastError,
    tabUrl: state.url,
    state,
    counts,
    refresh,
    startScan,
    score: state.scan?.score.total ?? 100,
  };
}

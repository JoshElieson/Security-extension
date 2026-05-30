import { isScannableUrl } from '../shared/domains';
import { runScanForTab } from './messaging';
import { clearScan } from './scan-manager';

const AUTO_SCAN_DELAY_MS = 1500;
const AUTO_SCAN_ALARM_PREFIX = 'auto-scan:';

function alarmNameForTab(tabId: number): string {
  return `${AUTO_SCAN_ALARM_PREFIX}${tabId}`;
}

export function scheduleAutoScan(tabId: number, url: string): void {
  if (!isScannableUrl(url)) return;

  const name = alarmNameForTab(tabId);
  void chrome.alarms.clear(name).then(() => {
    void chrome.alarms.create(name, { when: Date.now() + AUTO_SCAN_DELAY_MS });
  });
}

export function handleAutoScanAlarm(alarm: chrome.alarms.Alarm): void {
  if (!alarm.name.startsWith(AUTO_SCAN_ALARM_PREFIX)) return;

  const tabId = Number.parseInt(alarm.name.slice(AUTO_SCAN_ALARM_PREFIX.length), 10);
  if (Number.isNaN(tabId)) return;

  void executeAutoScan(tabId);
}

async function executeAutoScan(tabId: number): Promise<void> {
  try {
    const tab = await chrome.tabs.get(tabId);
    if (!tab.url || !isScannableUrl(tab.url)) return;

    await clearScan(tabId);
    await runScanForTab(tabId);
  } catch {
    /* tab closed or scan failed — ignore */
  }
}

export function cancelAutoScan(tabId: number): void {
  void chrome.alarms.clear(alarmNameForTab(tabId));
}

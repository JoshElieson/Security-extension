import { extractHostname } from '../shared/domains';
import { cancelAutoScan, handleAutoScanAlarm, scheduleAutoScan } from './auto-scan';
import { initNetworkCapture, resetTabNetwork } from './network';
import { handleMessage, isScannableUrl } from './messaging';

initNetworkCapture();

chrome.alarms.onAlarm.addListener((alarm) => {
  handleAutoScanAlarm(alarm);
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  void handleMessage(message, sender).then(sendResponse);
  return true;
});

function onTabNavigated(tabId: number, url: string): void {
  if (!isScannableUrl(url)) return;
  const host = extractHostname(url);
  if (host) resetTabNetwork(tabId, host);
  scheduleAutoScan(tabId, url);
}

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  const url = changeInfo.url ?? tab.url;
  if (!url) return;

  if (changeInfo.status === 'complete' && url.startsWith('http')) {
    onTabNavigated(tabId, url);
    return;
  }

  if (changeInfo.url && isScannableUrl(changeInfo.url)) {
    onTabNavigated(tabId, changeInfo.url);
  }
});

chrome.tabs.onRemoved.addListener((tabId) => {
  cancelAutoScan(tabId);
});

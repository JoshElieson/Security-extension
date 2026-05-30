import type { ContentScanPayload } from '../shared/types';
import { MSG } from '../shared/constants';
import { detectActionablePermissions, permissionTimelineEvents } from './api-detector';
import { getPageOrigin, scanForms, scanScripts } from './dom-scanner';
import { probeStorage, storageTimelineEvents } from './storage-probe';

async function runScan(): Promise<ContentScanPayload> {
  const pageOrigin = getPageOrigin();
  const storage = probeStorage();
  const permissions = await detectActionablePermissions();
  const scripts = scanScripts(pageOrigin);
  const { forms, timeline: formTimeline } = scanForms(pageOrigin);

  const timeline = [
    ...storageTimelineEvents(storage),
    ...permissionTimelineEvents(permissions),
    ...formTimeline,
    ...forms.map((f, i) => ({
      id: `form-${i}`,
      timestamp: Date.now(),
      kind: 'dom' as const,
      label: f.hasPasswordField ? 'Sensitive form detected' : 'Form detected',
      detail: f.action,
    })),
  ];

  return { storage, permissions, scripts, forms, timeline };
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === MSG.START_SCAN) {
    void runScan().then(sendResponse);
    return true;
  }
  return false;
});

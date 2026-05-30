/**
 * Rationale for each Chrome permission (manifest source: manifest.config.ts).
 * JSON cannot contain comments — update this file when changing permissions.
 */
export const PERMISSION_DOCS = {
  tabs: 'Resolve the active tab URL and origin so scans and the dashboard stay scoped to the current page.',
  storage: 'Persist tab-scoped scan snapshots in chrome.storage.session (local-only, no remote sync).',
  webRequest: 'Observe request URLs and resource types for network capture (MV3 read-only listener).',
  cookies: 'Read cookie names and security attributes (Secure, HttpOnly, SameSite) for the page origin.',
  scripting: 'Re-inject or execute the content script on demand when tab messaging is unavailable.',
  alarms: 'Schedule reliable auto-scans after navigation when the service worker is idle.',
} as const;

export const HOST_PERMISSION_DOCS = {
  'http://*/*, https://*/*':
    'Run content scripts on web pages and allow cookie/network APIs for page origins.',
} as const;

import { defineManifest } from '@crxjs/vite-plugin';
import packageJson from './package.json';

/**
 * Manifest V3 — permission comments live here (JSON cannot include comments).
 * Keep `src/shared/permissions-docs.ts` in sync when adding permissions.
 */
export default defineManifest({
  manifest_version: 3,
  name: 'WebGuard',
  version: packageJson.version,
  description:
    'Security dashboard showing what a website can access, store, and communicate with.',
  icons: {
    '16': 'public/icons/icon-16.png',
    '48': 'public/icons/icon-48.png',
    '128': 'public/icons/icon-128.png',
  },
  action: {
    default_title: 'Open WebGuard',
    default_popup: 'src/ui/index.html',
  },
  background: {
    service_worker: 'src/background/index.ts',
    type: 'module',
  },
  content_scripts: [
    {
      matches: ['http://*/*', 'https://*/*'],
      js: ['src/content/index.ts'],
      run_at: 'document_idle',
    },
  ],
  // tabs: resolve active tab URL/origin for the dashboard and scan scope
  // storage: persist tab-scoped scan snapshots locally (chrome.storage.session)
  // action.default_popup: host the React security dashboard
  // webRequest: observe request URLs/types for network capture (read-only in MV3)
  // cookies: read cookie security attributes for the page origin
  // scripting: re-run content script on demand when messaging fails
  permissions: ['tabs', 'storage', 'webRequest', 'cookies', 'scripting', 'alarms'],
  // Required for content scripts and cookie/network APIs on normal web pages
  host_permissions: ['http://*/*', 'https://*/*'],
});

/** Message types exchanged between UI, background, and content scripts. */

export const MESSAGE_TYPES = {
  GET_SCAN: 'GET_SCAN',
  START_SCAN: 'START_SCAN',
  CONTENT_SCAN: 'CONTENT_SCAN',
  CONTENT_PAGE_METADATA: 'CONTENT_PAGE_METADATA',
} as const;

/** Legacy alias used by background messaging. */
export const MSG = {
  GET_SCAN: MESSAGE_TYPES.GET_SCAN,
  SCAN_REQUEST: MESSAGE_TYPES.START_SCAN,
  START_SCAN: MESSAGE_TYPES.START_SCAN,
  CONTENT_SCAN: MESSAGE_TYPES.CONTENT_SCAN,
  CONTENT_SCAN_RESULT: 'CONTENT_SCAN_RESULT',
  CONTENT_PAGE_METADATA: MESSAGE_TYPES.CONTENT_PAGE_METADATA,
} as const;

export type MessageTypeName = (typeof MESSAGE_TYPES)[keyof typeof MESSAGE_TYPES];

export const STORAGE_KEYS = {
  scanPrefix: 'scan:',
} as const;

export function scanStorageKey(tabId: number): string {
  return `${STORAGE_KEYS.scanPrefix}${tabId}`;
}

/** Long-lived cookie threshold: 90 days in seconds. */
export const LONG_LIVED_COOKIE_SECONDS = 90 * 24 * 60 * 60;

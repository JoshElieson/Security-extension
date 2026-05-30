import type { StorageSummary, TimelineEvent } from '../shared/types';

/** Probes localStorage/sessionStorage keys — read-only, no values exfiltrated. */
export function probeStorage(): StorageSummary {
  const localStorageKeys: string[] = [];
  const sessionStorageKeys: string[] = [];
  let estimatedLocalStorageBytes = 0;

  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key) {
        localStorageKeys.push(key);
        estimatedLocalStorageBytes += key.length + (localStorage.getItem(key)?.length ?? 0);
      }
    }
  } catch {
    /* storage blocked */
  }

  try {
    for (let i = 0; i < sessionStorage.length; i++) {
      const key = sessionStorage.key(i);
      if (key) sessionStorageKeys.push(key);
    }
  } catch {
    /* storage blocked */
  }

  return {
    localStorageKeyCount: localStorageKeys.length,
    sessionStorageKeyCount: sessionStorageKeys.length,
    localStorageKeys,
    sessionStorageKeys,
    estimatedLocalStorageBytes,
  };
}

export function storageTimelineEvents(summary: StorageSummary): TimelineEvent[] {
  const events: TimelineEvent[] = [];
  if (summary.localStorageKeys.length) {
    events.push({
      id: `storage-local-${Date.now()}`,
      timestamp: Date.now(),
      kind: 'storage',
      label: 'localStorage in use',
      detail: `${summary.localStorageKeys.length} key(s)`,
    });
  }
  if (summary.sessionStorageKeys.length) {
    events.push({
      id: `storage-session-${Date.now()}`,
      timestamp: Date.now(),
      kind: 'storage',
      label: 'sessionStorage in use',
      detail: `${summary.sessionStorageKeys.length} key(s)`,
    });
  }
  return events;
}

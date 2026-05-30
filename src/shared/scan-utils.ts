import type { ScanResult } from './types';

export function getScanCounts(scan: ScanResult | undefined) {
  if (!scan) {
    return { requests: 0, cookies: 0, permissions: 0, forms: 0 };
  }
  return {
    requests: scan.network.length,
    cookies: scan.cookies.length,
    permissions: scan.permissions.length,
    forms: scan.forms.length,
  };
}

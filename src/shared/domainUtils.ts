/**
 * Re-exports from `domains.ts` — preferred import path per architecture.md.
 */
import { getOriginHost } from './domains';

export { normalizeHost, isThirdParty, getOriginHost, getOrigin, isSecureUrl, isThirdPartyHost } from './domains';

export function getHostname(url: string): string {
  return getOriginHost(url);
}

import { LONG_LIVED_COOKIE_SECONDS } from './constants';
import type { CookieRecord, CookieRiskFlags, RiskLevel } from './types';
import { isThirdPartyHost, normalizeHost } from './domains';

export function cookieFlagsToLabels(flags: CookieRiskFlags): string[] {
  const labels: string[] = [];
  if (flags.missingSecure) labels.push('missing Secure');
  if (flags.missingHttpOnly) labels.push('missing HttpOnly');
  if (flags.weakSameSite) labels.push('weak SameSite');
  if (flags.longLived) labels.push('long-lived');
  if (flags.thirdParty) labels.push('third-party');
  return labels;
}

export function buildCookieRiskFlags(
  cookie: Pick<
    CookieRecord,
  'secure' | 'httpOnly' | 'sameSite' | 'session' | 'name' | 'isThirdParty'
  >,
): CookieRiskFlags {
  const now = Date.now() / 1000;
  const isLongLived =
    !cookie.session &&
    'expirationDate' in cookie &&
    typeof cookie.expirationDate === 'number' &&
    cookie.expirationDate - now > LONG_LIVED_COOKIE_SECONDS;

  return {
    missingSecure: !cookie.secure,
    missingHttpOnly:
      !cookie.httpOnly && /sess|auth|token|login|jwt|sid/i.test(cookie.name),
    weakSameSite:
      cookie.sameSite === 'no_restriction' || cookie.sameSite === 'unspecified',
    longLived: Boolean(isLongLived),
    thirdParty: cookie.isThirdParty,
  };
}

export function cookieRiskLevel(flags: CookieRiskFlags, _name?: string): RiskLevel {
  let score = 0;
  if (flags.missingSecure) score += 2;
  if (flags.missingHttpOnly) score += 2;
  if (flags.weakSameSite) score += 1;
  if (flags.thirdParty) score += 1;
  if (flags.longLived) score += 1;
  if (score >= 5) return 'high';
  if (score >= 3) return 'medium';
  return 'low';
}

export function isCookieThirdParty(pageHost: string, cookieDomain: string): boolean {
  const host = cookieDomain.startsWith('.') ? cookieDomain.slice(1) : cookieDomain;
  return isThirdPartyHost(normalizeHost(pageHost), normalizeHost(host));
}

import type { CookieRecord, TimelineEvent } from '../shared/types';
import { createTimelineEvent } from '../shared/types';
import {
  buildCookieRiskFlags,
  cookieRiskLevel,
  isCookieThirdParty,
} from '../shared/cookie-utils';
import { normalizeHost } from '../shared/domains';

/**
 * Cookie inspection via chrome.cookies (background context).
 * Limitations documented in architecture.md — no remote exfiltration; read-only.
 */
export async function getCookiesForUrl(
  url: string,
): Promise<{ cookies: CookieRecord[]; timeline: TimelineEvent[] }> {
  const timeline: TimelineEvent[] = [];
  let pageHost = '';
  try {
    pageHost = normalizeHost(new URL(url).hostname);
  } catch {
    return { cookies: [], timeline };
  }

  try {
    const raw = await chrome.cookies.getAll({ url });
    const cookies = raw.map((c) => {
      const isThirdParty = isCookieThirdParty(pageHost, c.domain);
      const base = {
        name: c.name,
        domain: c.domain,
        path: c.path,
        secure: c.secure,
        httpOnly: c.httpOnly,
        sameSite: (c.sameSite?.toLowerCase() ?? 'unspecified') as CookieRecord['sameSite'],
        session: c.session,
        expirationDate: c.expirationDate,
        isThirdParty,
      };
      const riskFlags = buildCookieRiskFlags(base);
      timeline.push(createTimelineEvent('cookie', `Cookie: ${c.name}`, c.domain));
      return {
        ...base,
        riskFlags,
        riskLevel: cookieRiskLevel(riskFlags, c.name),
      };
    });

    return { cookies, timeline };
  } catch {
    return { cookies: [], timeline };
  }
}

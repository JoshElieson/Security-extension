import type {
  CookieRecord,
  DomainSummary,
  FormFinding,
  NetworkRequestRecord,
  PermissionFinding,
  RiskFinding,
  RiskTypeId,
  ScanResult,
  ScoreCategory,
  ScriptFinding,
  SecurityScoreBreakdown,
  StorageSummary,
} from '../types';
import { isSecureUrl } from '../domains';
import { getRiskExplanation, getRiskTitle } from '../risk-copy';
import { isTrackerLikeHost } from '../tracker-list';
import {
  SCORE_BASE,
  SCORE_CAPS,
  SCORE_WEIGHTS,
  clampScore,
  scoreToRiskLevel,
} from './config';

type ScoreItem = SecurityScoreBreakdown['items'][number];

interface ScoringContext {
  url: string;
  isHttps: boolean;
  caps: Set<number>;
}

const SUB_CATEGORIES: ScoreCategory[] = [
  'network',
  'cookies',
  'storage',
  'permissions',
  'forms',
  'scripts',
];

const TRACKING_COOKIE_PATTERN = /^(_ga|_gid|_fbp|_gcl|_utm|_hj|_pk)/i;

function addCap(ctx: ScoringContext, cap: number): void {
  ctx.caps.add(cap);
}

function applyCaps(score: number, caps: Set<number>): number {
  if (caps.size === 0) return score;
  return Math.min(score, ...caps);
}

function itemCategoryToSubScore(category: string): ScoreCategory {
  switch (category) {
    case 'cookie':
      return 'cookies';
    case 'storage':
      return 'storage';
    case 'permission':
      return 'permissions';
    case 'form':
      return 'forms';
    case 'tracker':
    case 'transport':
    case 'third-party':
      return 'network';
    default:
      return 'network';
  }
}

function buildSubScores(items: ScoreItem[]): SecurityScoreBreakdown['subScores'] {
  const deducted: Record<ScoreCategory, number> = {
    network: 0,
    cookies: 0,
    storage: 0,
    permissions: 0,
    forms: 0,
    scripts: 0,
  };

  for (const item of items) {
    if (item.points >= 0) continue;
    const sub = item.category === 'third-party' && item.label.toLowerCase().includes('script')
      ? 'scripts'
      : itemCategoryToSubScore(item.category);
    deducted[sub] += Math.abs(item.points);
  }

  return SUB_CATEGORIES.map((category) => ({
    category,
    score: clampScore(SCORE_BASE - deducted[category]),
    maxScore: SCORE_BASE,
  }));
}

function makeRisk(
  id: string,
  riskType: RiskTypeId,
  severity: RiskFinding['severity'],
  category: RiskFinding['category'],
  scoreImpact: number,
  evidence?: string,
): RiskFinding {
  return {
    id,
    riskType,
    severity,
    category,
    title: getRiskTitle(riskType),
    description: getRiskExplanation(riskType),
    scoreImpact,
    evidence,
  };
}

function severityFromPoints(points: number): RiskFinding['severity'] {
  const abs = Math.abs(points);
  if (abs >= 30) return 'high';
  if (abs >= 12) return 'medium';
  return 'low';
}

function scoreTransport(
  url: string,
  network: NetworkRequestRecord[],
  forms: FormFinding[],
  ctx: ScoringContext,
): { items: ScoreItem[]; risks: RiskFinding[] } {
  const items: ScoreItem[] = [];
  const risks: RiskFinding[] = [];

  if (!ctx.isHttps) {
    const points = -SCORE_WEIGHTS.transport.httpPage;
    items.push({
      label: 'Page loaded over HTTP (not secure)',
      points,
      category: 'transport',
      detail: 'Data sent to this page can be intercepted or modified in transit.',
    });
    risks.push(makeRisk('transport-http', 'mixed-insecure-content', 'high', 'transport', Math.abs(points)));
    addCap(ctx, SCORE_CAPS.httpPage);
  } else {
    const mixedRequests = network.filter((r) => !r.isSecure);
    if (mixedRequests.length > 0) {
      const points = -SCORE_WEIGHTS.transport.mixedContent;
      items.push({
        label: 'Mixed or insecure subresource requests on HTTPS page',
        points,
        category: 'transport',
        detail: `${mixedRequests.length} request(s) loaded over HTTP on a secure page.`,
      });
      risks.push(makeRisk('transport-mixed', 'mixed-insecure-content', 'high', 'transport', Math.abs(points)));
      addCap(ctx, SCORE_CAPS.mixedContent);
    }
  }

  const insecureForms = forms.filter((f) => !f.isSecureAction);
  if (insecureForms.length > 0) {
    const points = -SCORE_WEIGHTS.transport.formHttpSubmit;
    items.push({
      label: 'Form submits over insecure HTTP',
      points,
      category: 'form',
      detail: `${insecureForms.length} form(s) may send data without encryption.`,
    });
    risks.push(makeRisk('form-insecure', 'third-party-form-action', 'high', 'form', Math.abs(points)));
    addCap(ctx, SCORE_CAPS.formHttpSubmit);
  }

  return { items, risks };
}

function isKnownTrackingCookie(cookie: CookieRecord): boolean {
  return cookie.isThirdParty || TRACKING_COOKIE_PATTERN.test(cookie.name);
}

function scoreCookiesAndStorage(
  cookies: CookieRecord[],
  storage: StorageSummary,
  ctx: ScoringContext,
): { items: ScoreItem[]; risks: RiskFinding[] } {
  const items: ScoreItem[] = [];
  const risks: RiskFinding[] = [];

  const persistentFirstParty = cookies.filter((c) => !c.session && !c.isThirdParty);
  if (persistentFirstParty.length >= SCORE_WEIGHTS.cookies.persistentCookieThreshold) {
    const points = -Math.min(
      persistentFirstParty.length * SCORE_WEIGHTS.cookies.firstPartyPersistent,
      3,
    );
    items.push({
      label: `${persistentFirstParty.length} first-party persistent cookie(s)`,
      points,
      category: 'cookie',
    });
  }

  const thirdPartyCookies = cookies.filter((c) => c.isThirdParty);
  if (thirdPartyCookies.length > 0) {
    items.push({
      label: `${thirdPartyCookies.length} third-party cookie(s) detected`,
      points: -SCORE_WEIGHTS.cookies.thirdParty,
      category: 'cookie',
    });
  }

  const trackingCookie = cookies.find((c) => isKnownTrackingCookie(c));
  if (trackingCookie) {
    const points = -SCORE_WEIGHTS.cookies.knownTracking;
    items.push({
      label: 'Known tracking cookie or domain detected',
      points,
      category: 'cookie',
    });
    risks.push(
      makeRisk('cookie-tracking', 'tracker-like-domain', 'medium', 'cookie', Math.abs(points), trackingCookie.name),
    );
  }

  const missingSecure = cookies.filter((c) => ctx.isHttps && c.riskFlags.missingSecure);
  if (missingSecure.length > 0) {
    const points = -SCORE_WEIGHTS.cookies.missingSecureHttps;
    items.push({
      label: `${missingSecure.length} cookie(s) missing Secure flag on HTTPS`,
      points,
      category: 'cookie',
    });
    risks.push(makeRisk('cookie-secure', 'missing-secure-cookie', 'medium', 'cookie', Math.abs(points)));
  }

  const missingHttpOnly = cookies.filter((c) => c.riskFlags.missingHttpOnly);
  if (missingHttpOnly.length > 0) {
    const points = -SCORE_WEIGHTS.cookies.missingHttpOnlySensitive;
    items.push({
      label: `${missingHttpOnly.length} sensitive cookie(s) missing HttpOnly`,
      points,
      category: 'cookie',
    });
    risks.push(makeRisk('cookie-httponly', 'missing-httponly-cookie', 'medium', 'cookie', Math.abs(points)));
  }

  const weakSameSite = cookies.filter((c) => c.riskFlags.weakSameSite);
  if (weakSameSite.length > 0) {
    items.push({
      label: `${weakSameSite.length} cookie(s) with weak SameSite policy`,
      points: -SCORE_WEIGHTS.cookies.weakSameSite,
      category: 'cookie',
    });
  }

  const storageKeys = storage.localStorageKeyCount + storage.sessionStorageKeyCount;
  if (storageKeys > 0 && SCORE_WEIGHTS.cookies.storageBaseline > 0) {
    items.push({
      label: `Browser storage in use (${storage.localStorageKeyCount} local, ${storage.sessionStorageKeyCount} session keys)`,
      points: -SCORE_WEIGHTS.cookies.storageBaseline,
      category: 'storage',
      detail: 'Client-side storage is common; flagged only as a minor signal.',
    });
  }

  const bytes =
    (storage.estimatedLocalStorageBytes ?? 0) + (storage.estimatedSessionStorageBytes ?? 0);
  if (
    storageKeys >= SCORE_WEIGHTS.cookies.largeStorageKeyThreshold ||
    bytes >= SCORE_WEIGHTS.cookies.largeStorageByteThreshold
  ) {
    const points = -SCORE_WEIGHTS.cookies.largeStorage;
    items.push({
      label: 'Large or unusual browser storage usage',
      points,
      category: 'storage',
    });
    risks.push(makeRisk('storage-large', 'local-storage-usage', 'low', 'storage', Math.abs(points)));
  }

  return { items, risks };
}

function permissionPenalty(perm: PermissionFinding): number {
  const name = perm.name.toLowerCase();
  if (/camera|microphone|mediadevices/.test(name)) return SCORE_WEIGHTS.permissions.cameraMicrophone;
  if (/geolocation|location/.test(name)) return SCORE_WEIGHTS.permissions.location;
  if (/clipboard/.test(name)) return SCORE_WEIGHTS.permissions.clipboard;
  if (/notification/.test(name)) return SCORE_WEIGHTS.permissions.notifications;
  if (/bluetooth/.test(name)) return SCORE_WEIGHTS.permissions.location;
  if (/usb/.test(name)) return SCORE_WEIGHTS.permissions.location;
  if (perm.riskLevel === 'critical') return SCORE_WEIGHTS.permissions.cameraMicrophone;
  if (perm.riskLevel === 'high') return SCORE_WEIGHTS.permissions.location;
  return SCORE_WEIGHTS.permissions.notifications;
}

/** Only page usage or granted permissions affect score — not browser API availability. */
function isScorablePermission(perm: PermissionFinding): boolean {
  if (perm.source === 'extension') return false;
  if (perm.source === 'inferred') return false;
  if (perm.state === 'granted') return true;
  return perm.source === 'page';
}

function isSensitiveGrantedPermission(perm: PermissionFinding): boolean {
  const name = perm.name.toLowerCase();
  return (
    perm.state === 'granted' &&
    (/camera|microphone|mediadevices|geolocation|location/.test(name) ||
      perm.riskLevel === 'critical' ||
      perm.riskLevel === 'high')
  );
}

function scorePermissions(
  permissions: PermissionFinding[],
  ctx: ScoringContext,
): { items: ScoreItem[]; risks: RiskFinding[] } {
  const items: ScoreItem[] = [];
  const risks: RiskFinding[] = [];
  let grantedCapApplied = false;

  const scorable = permissions.filter(isScorablePermission);
  const byName = new Map<string, PermissionFinding>();
  for (const perm of scorable) {
    const existing = byName.get(perm.name);
    if (!existing || (perm.state === 'granted' && existing.state !== 'granted')) {
      byName.set(perm.name, perm);
    }
  }

  let permissionDeduction = 0;

  for (const perm of byName.values()) {
    let penalty = permissionPenalty(perm);
    if (perm.state === 'granted') penalty += SCORE_WEIGHTS.permissions.grantedBonus;

    const appliedPenalty = Math.min(
      penalty,
      SCORE_WEIGHTS.permissions.maxCategoryDeduction - permissionDeduction,
    );
    if (appliedPenalty <= 0) break;

    permissionDeduction += appliedPenalty;

    items.push({
      label: `${perm.name} permission signal (${perm.state ?? 'detected'})`,
      points: -appliedPenalty,
      category: 'permission',
      detail: perm.whyItMatters,
    });
    risks.push(
      makeRisk(
        `perm-${perm.name}`,
        'sensitive-permission-api',
        severityFromPoints(-appliedPenalty),
        'permission',
        appliedPenalty,
        perm.name,
      ),
    );

    if (isSensitiveGrantedPermission(perm) && !grantedCapApplied) {
      grantedCapApplied = true;
      addCap(ctx, SCORE_CAPS.grantedSensitivePermission);
    }
  }

  return { items, risks };
}

function trackerDomainPenalty(domain: DomainSummary): number {
  if (domain.isTrackerLike || isTrackerLikeHost(domain.host)) {
    return SCORE_WEIGHTS.trackers.crossSiteTracker;
  }
  switch (domain.category) {
    case 'ads':
      return SCORE_WEIGHTS.trackers.adNetwork;
    case 'social':
      return SCORE_WEIGHTS.trackers.socialPixel;
    case 'analytics':
      return SCORE_WEIGHTS.trackers.basicAnalytics;
    default:
      return 0;
  }
}

function scoreTrackers(
  domains: DomainSummary[],
  ctx: ScoringContext,
): { items: ScoreItem[]; risks: RiskFinding[] } {
  const items: ScoreItem[] = [];
  const risks: RiskFinding[] = [];

  const thirdParty = domains.filter((d) => d.isThirdParty);
  const trackerLike = thirdParty.filter(
    (d) =>
      d.isTrackerLike ||
      isTrackerLikeHost(d.host) ||
      d.category === 'analytics' ||
      d.category === 'ads' ||
      d.category === 'social',
  );

  let trackerDeduction = 0;
  const penalizedHosts = new Set<string>();

  for (const domain of trackerLike) {
    const penalty = trackerDomainPenalty(domain);
    if (penalty <= 0 || penalizedHosts.has(domain.host)) continue;
    penalizedHosts.add(domain.host);
    trackerDeduction += penalty;

    if (domain.isTrackerLike || isTrackerLikeHost(domain.host)) {
      addCap(ctx, SCORE_CAPS.maliciousOrSuspiciousDomain);
    }
  }

  trackerDeduction = Math.min(trackerDeduction, 30);

  if (trackerDeduction > 0) {
    items.push({
      label: `${penalizedHosts.size} tracker or ad domain(s) detected`,
      points: -trackerDeduction,
      category: 'tracker',
    });
    risks.push(
      makeRisk(
        'trackers-summary',
        'tracker-like-domain',
        severityFromPoints(-trackerDeduction),
        'tracker',
        trackerDeduction,
        `${penalizedHosts.size} domains`,
      ),
    );
  }

  const unrelatedTrackers = trackerLike.filter(
    (d) => d.category !== 'cdn' && d.category !== 'payment',
  );
  if (unrelatedTrackers.length >= SCORE_WEIGHTS.trackers.multipleUnrelatedThreshold) {
    items.push({
      label: `${unrelatedTrackers.length} unrelated tracking or ad domains`,
      points: -SCORE_WEIGHTS.trackers.multipleUnrelatedPenalty,
      category: 'tracker',
    });
  }

  return { items, risks };
}

function scoreScripts(
  scripts: ScriptFinding[],
  forms: FormFinding[],
  domains: DomainSummary[],
  ctx: ScoringContext,
): { items: ScoreItem[]; risks: RiskFinding[] } {
  const items: ScoreItem[] = [];
  const risks: RiskFinding[] = [];

  const domainByHost = new Map(domains.map((d) => [d.host, d]));
  let suspiciousScriptCapApplied = false;
  let genericThirdPartyTotal = 0;
  let cdnTotal = 0;
  let suspiciousTotal = 0;
  let inlineCount = 0;

  for (const script of scripts) {
    if (!script.src) {
      inlineCount += 1;
      continue;
    }

    if (!script.isThirdParty) continue;

    let host = '';
    try {
      host = new URL(script.src).hostname.replace(/^www\./, '').toLowerCase();
    } catch {
      host = '';
    }

    const domain = domainByHost.get(host);

    if (domain?.isTrackerLike || isTrackerLikeHost(host)) {
      suspiciousTotal += SCORE_WEIGHTS.scripts.suspiciousDomain;
      if (!suspiciousScriptCapApplied) {
        suspiciousScriptCapApplied = true;
        addCap(ctx, SCORE_CAPS.maliciousOrSuspiciousDomain);
      }
    } else if (domain?.category === 'cdn') {
      cdnTotal += SCORE_WEIGHTS.scripts.trustedCdn;
    } else {
      genericThirdPartyTotal += SCORE_WEIGHTS.scripts.genericThirdParty;
    }
  }

  if (inlineCount > 0) {
    items.push({
      label: `${inlineCount} inline script(s) on page`,
      points: -Math.min(inlineCount * SCORE_WEIGHTS.scripts.inline, 6),
      category: 'third-party',
    });
  }

  if (cdnTotal > 0) {
    items.push({
      label: 'Third-party scripts loaded from CDN',
      points: -Math.min(cdnTotal, 6),
      category: 'third-party',
    });
  }

  if (genericThirdPartyTotal > 0) {
    const points = -Math.min(genericThirdPartyTotal, 12);
    items.push({
      label: 'Third-party scripts loaded on page',
      points,
      category: 'third-party',
    });
    risks.push(makeRisk('scripts-tp', 'third-party-script', 'medium', 'third-party', Math.abs(points)));
  }

  if (suspiciousTotal > 0) {
    const points = -Math.min(suspiciousTotal, 30);
    items.push({
      label: 'Script(s) from suspicious or tracker domain',
      points,
      category: 'third-party',
    });
    risks.push(makeRisk('scripts-suspicious', 'third-party-script', 'high', 'third-party', Math.abs(points)));
  }

  const sensitiveForm = forms.some(
    (f) => f.hasPasswordField || f.hasPaymentLikeField || f.isLoginLike,
  );
  const riskyThirdPartyScripts = scripts.filter((s) => s.isThirdParty).length;
  if (sensitiveForm && riskyThirdPartyScripts >= 2) {
    const points = -SCORE_WEIGHTS.scripts.sensitiveFormInteraction;
    items.push({
      label: 'Third-party scripts present alongside sensitive form fields',
      points,
      category: 'third-party',
      detail: 'External scripts on pages with login or payment fields increase exposure.',
    });
    addCap(ctx, SCORE_CAPS.sensitiveFormThirdPartyScript);
  }

  return { items, risks };
}

function scoreNetwork(
  network: NetworkRequestRecord[],
  domains: DomainSummary[],
): { items: ScoreItem[]; risks: RiskFinding[] } {
  const items: ScoreItem[] = [];
  const risks: RiskFinding[] = [];

  const thirdPartyDomains = domains.filter((d) => d.isThirdParty);
  if (thirdPartyDomains.length >= SCORE_WEIGHTS.network.veryManyThirdPartyThreshold) {
    items.push({
      label: `${thirdPartyDomains.length} unique third-party domains contacted`,
      points: -SCORE_WEIGHTS.network.veryManyThirdPartyPenalty,
      category: 'third-party',
      detail: 'Many unrelated external domains increase supply-chain and data-sharing risk.',
    });
  } else if (thirdPartyDomains.length >= SCORE_WEIGHTS.network.manyThirdPartyThreshold) {
    items.push({
      label: `${thirdPartyDomains.length} third-party domains contacted`,
      points: -SCORE_WEIGHTS.network.manyThirdPartyPenalty,
      category: 'third-party',
    });
  }

  const apiDomains = new Set<string>();
  for (const req of network) {
    if (!req.isThirdParty) continue;
    if (SCORE_WEIGHTS.benignResourceTypes.has(req.resourceType)) continue;

    const isApiLike = /xhr|fetch|ping|beacon|websocket|eventsource|other|xmlhttprequest/i.test(
      req.resourceType,
    );
    if (isApiLike) apiDomains.add(req.domain);
  }

  if (apiDomains.size > 0) {
    items.push({
      label: `${apiDomains.size} third-party API or beacon endpoint(s)`,
      points: -SCORE_WEIGHTS.network.thirdPartyApiBeacon,
      category: 'third-party',
    });
    risks.push(
      makeRisk(
        'network-api',
        'excessive-third-party',
        'medium',
        'third-party',
        SCORE_WEIGHTS.network.thirdPartyApiBeacon,
        `${apiDomains.size} endpoints`,
      ),
    );
  }

  return { items, risks };
}

function scoreForms(forms: FormFinding[]): { items: ScoreItem[]; risks: RiskFinding[] } {
  const items: ScoreItem[] = [];
  const risks: RiskFinding[] = [];

  for (const form of forms) {
    if (form.submitsToThirdParty) {
      const points = -SCORE_WEIGHTS.forms.thirdPartySubmit;
      items.push({
        label: 'Form submits to a third-party domain',
        points,
        category: 'form',
        detail: form.action,
      });
      risks.push(makeRisk(`form-tp-${form.action}`, 'third-party-form-action', 'high', 'form', Math.abs(points), form.action));
    }
  }

  return { items, risks };
}

function dedupeItems(items: ScoreItem[]): ScoreItem[] {
  const seen = new Set<string>();
  const result: ScoreItem[] = [];

  for (const item of items) {
    const key = `${item.category}|${item.label}|${item.points}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }

  return result;
}

export function computeScore(
  scan: Omit<ScanResult, 'score' | 'risks'>,
): { score: SecurityScoreBreakdown; risks: RiskFinding[] } {
  const ctx: ScoringContext = {
    url: scan.url,
    isHttps: isSecureUrl(scan.url),
    caps: new Set(),
  };

  const transport = scoreTransport(scan.url, scan.network, scan.forms, ctx);
  const cookiesStorage = scoreCookiesAndStorage(scan.cookies, scan.storage, ctx);
  const permissions = scorePermissions(scan.permissions, ctx);
  const trackers = scoreTrackers(scan.domains, ctx);
  const scripts = scoreScripts(scan.scripts, scan.forms, scan.domains, ctx);
  const network = scoreNetwork(scan.network, scan.domains);
  const forms = scoreForms(scan.forms);

  // Avoid stacking full penalties for the same underlying tracker exposure
  // (domain + script + cookie signals often describe one tracker install).
  const trackerSignal = [...trackers.items, ...cookiesStorage.items].some(
    (item) => item.category === 'tracker' || item.label.toLowerCase().includes('tracking'),
  );
  if (trackerSignal) {
    for (const item of scripts.items) {
      if (item.label.toLowerCase().includes('suspicious or tracker')) {
        item.points = Math.max(item.points, -10);
      }
    }
  }

  const parts = [transport, cookiesStorage, permissions, trackers, scripts, network, forms];

  const risks = parts.flatMap((p) => p.risks);
  const rawItems = parts.flatMap((p) => p.items).filter((i) => i.points < 0);
  const items = dedupeItems(rawItems).sort((a, b) => Math.abs(b.points) - Math.abs(a.points));

  const totalDeduction = items.reduce((sum, item) => sum + Math.abs(item.points), 0);
  const uncapped = clampScore(SCORE_BASE - totalDeduction);
  const total = applyCaps(uncapped, ctx.caps);

  const score: SecurityScoreBreakdown = {
    total,
    riskLevel: scoreToRiskLevel(total),
    items,
    subScores: buildSubScores(items),
  };

  const topRisks = items.slice(0, 8).map((item, index) => ({
    id: risks[index]?.id ?? `risk-${index}`,
    riskType: risks[index]?.riskType ?? ('excessive-third-party' as RiskTypeId),
    severity: severityFromPoints(item.points),
    category: item.category,
    title: item.label,
    description: item.detail ?? item.label,
    scoreImpact: Math.abs(item.points),
    evidence: risks[index]?.evidence,
  }));

  return { score, risks: topRisks.length > 0 ? topRisks : risks.slice(0, 8) };
}

export function getTopScoreFactors(
  breakdown: SecurityScoreBreakdown,
  limit = 5,
): SecurityScoreBreakdown['items'] {
  return [...breakdown.items]
    .filter((i) => i.points < 0)
    .sort((a, b) => Math.abs(b.points) - Math.abs(a.points))
    .slice(0, limit);
}

export function placeholderScore(): SecurityScoreBreakdown {
  return {
    total: SCORE_BASE,
    riskLevel: 'low',
    items: [{ label: 'Awaiting full scan', points: 0, category: 'placeholder' }],
    subScores: SUB_CATEGORIES.map((category) => ({
      category,
      score: SCORE_BASE,
      maxScore: SCORE_BASE,
    })),
  };
}

/**
 * Centralized severity weights and score caps for WebGuard.
 *
 * Scoring starts at 100 and subtracts penalties for meaningful risks — not raw
 * counts of cookies, requests, or scripts. Counts only influence the score when
 * they represent compounded exposure (e.g. many unrelated trackers).
 */

export const SCORE_BASE = 100;
export const SCORE_FLOOR = 0;
export const SCORE_CEILING = 100;

/** Hard ceilings applied after deductions when a serious issue is present. */
export const SCORE_CAPS = {
  httpPage: 60,
  mixedContent: 70,
  formHttpSubmit: 45,
  maliciousOrSuspiciousDomain: 50,
  grantedSensitivePermission: 75,
  sensitiveFormThirdPartyScript: 65,
} as const;

/** Severity bands used when mapping point values to risk findings. */
export const SEVERITY_PENALTIES = {
  critical: 42,
  high: 25,
  medium: 12,
  low: 5,
  informational: 0,
} as const;

export const SCORE_WEIGHTS = {
  transport: {
    httpPage: 40,
    mixedContent: 20,
    formHttpSubmit: 35,
  },

  cookies: {
    firstPartyPersistent: 2,
    thirdParty: 5,
    knownTracking: 12,
    missingSecureHttps: 8,
    missingHttpOnlySensitive: 5,
    weakSameSite: 3,
    storageBaseline: 0,
    largeStorage: 6,
    persistentCookieThreshold: 3,
    largeStorageKeyThreshold: 40,
    largeStorageByteThreshold: 100_000,
    maxCategoryDeduction: 25,
  },

  permissions: {
    notifications: 8,
    clipboard: 10,
    location: 15,
    cameraMicrophone: 25,
    grantedBonus: 10,
    suspiciousUnrelated: 10,
    /** Prevent permission stacking from dominating every score. */
    maxCategoryDeduction: 35,
  },

  trackers: {
    basicAnalytics: 5,
    adNetwork: 8,
    socialPixel: 8,
    crossSiteTracker: 12,
    multipleUnrelatedThreshold: 3,
    multipleUnrelatedPenalty: 8,
    manyUnrelatedThreshold: 5,
    manyUnrelatedPenalty: 5,
  },

  scripts: {
    trustedCdn: 2,
    genericThirdParty: 4,
    inline: 3,
    suspiciousDomain: 20,
    sensitiveFormInteraction: 12,
  },

  network: {
    thirdPartyStaticAsset: 2,
    thirdPartyApiBeacon: 5,
    trackerRequest: 10,
    manyThirdPartyThreshold: 5,
    manyThirdPartyPenalty: 5,
    veryManyThirdPartyThreshold: 8,
    veryManyThirdPartyPenalty: 10,
  },

  forms: {
    thirdPartySubmit: 20,
    insecureSubmit: 35,
  },

  /** Static asset resource types that should not reduce the score. */
  benignResourceTypes: new Set([
    'image',
    'imageset',
    'stylesheet',
    'font',
    'media',
    'texttrack',
    'object',
  ]),
} as const;

/** Map total score to existing RiskLevel labels consumed by the UI. */
export function scoreToRiskLevel(total: number): 'low' | 'medium' | 'high' | 'critical' {
  if (total >= 90) return 'low';
  if (total >= 70) return 'medium';
  if (total >= 40) return 'high';
  return 'critical';
}

export function clampScore(value: number): number {
  return Math.max(SCORE_FLOOR, Math.min(SCORE_CEILING, value));
}

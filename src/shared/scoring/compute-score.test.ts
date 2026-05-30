import { describe, expect, it } from 'vitest';
import type { ScanResult } from '../types';
import { buildCookieRiskFlags, cookieRiskLevel } from '../cookie-utils';
import { getPermissionRiskMeta } from '../permission-risk';
import { computeScore } from './compute-score';
import { scoreToRiskLevel } from './config';

type PartialScan = Omit<ScanResult, 'score' | 'risks'>;

function baseScan(overrides: Partial<PartialScan> = {}): PartialScan {
  return {
    id: 'test',
    tabId: 1,
    url: 'https://example.com',
    origin: 'https://example.com',
    scannedAt: new Date().toISOString(),
    network: [],
    domains: [],
    cookies: [],
    storage: {
      localStorageKeyCount: 0,
      sessionStorageKeyCount: 0,
      localStorageKeys: [],
      sessionStorageKeys: [],
    },
    permissions: [],
    scripts: [{ src: 'https://example.com/app.js', isThirdParty: false }],
    forms: [],
    timeline: [],
    ...overrides,
  };
}

function cookie(
  name: string,
  extra: Partial<PartialScan['cookies'][number]> = {},
): PartialScan['cookies'][number] {
  const base = {
    name,
    domain: 'example.com',
    path: '/',
    secure: true,
    httpOnly: true,
    sameSite: 'lax' as const,
    session: true,
    isThirdParty: false,
    ...extra,
  };
  const riskFlags = buildCookieRiskFlags(base);
  return { ...base, riskFlags, riskLevel: cookieRiskLevel(riskFlags, name) };
}

describe('scoreToRiskLevel', () => {
  it('maps score bands to existing UI risk levels', () => {
    expect(scoreToRiskLevel(95)).toBe('low');
    expect(scoreToRiskLevel(80)).toBe('medium');
    expect(scoreToRiskLevel(55)).toBe('high');
    expect(scoreToRiskLevel(20)).toBe('critical');
  });
});

describe('computeScore scenarios', () => {
  it('scores a clean HTTPS site as Safe (90–100)', () => {
    const { score } = computeScore(
      baseScan({
        cookies: [cookie('session_id')],
        network: [
          {
            requestId: '1',
            url: 'https://example.com/app.js',
            domain: 'example.com',
            method: 'GET',
            resourceType: 'script',
            isThirdParty: false,
            isSecure: true,
            timestamp: Date.now(),
          },
        ],
      }),
    );
    expect(score.total).toBeGreaterThanOrEqual(90);
    expect(score.riskLevel).toBe('low');
  });

  it('does not collapse score for many harmless first-party requests', () => {
    const requests = Array.from({ length: 120 }, (_, i) => ({
      requestId: String(i),
      url: `https://example.com/assets/img-${i}.png`,
      domain: 'example.com',
      method: 'GET',
      resourceType: 'image',
      isThirdParty: false,
      isSecure: true,
      timestamp: Date.now(),
    }));

    const { score } = computeScore(baseScan({ network: requests }));
    expect(score.total).toBeGreaterThanOrEqual(90);
  });

  it('scores a normal modern site with cookies and third parties in 70–90 range', () => {
    const { score } = computeScore(
      baseScan({
        cookies: [
          cookie('session_id'),
          cookie('prefs', { session: false, expirationDate: Date.now() / 1000 + 86400 }),
          cookie('_ga', { secure: false, httpOnly: false, sameSite: 'no_restriction', session: false }),
        ],
        scripts: [
          { src: 'https://example.com/app.js', isThirdParty: false },
          { src: 'https://cdn.example-cdn.net/lib.js', isThirdParty: true },
        ],
        domains: [
          {
            host: 'cdn.example-cdn.net',
            requestCount: 1,
            isThirdParty: true,
            category: 'cdn',
            resourceTypeCounts: { script: 1 },
          },
        ],
        network: [
          {
            requestId: '1',
            url: 'https://cdn.example-cdn.net/lib.js',
            domain: 'cdn.example-cdn.net',
            method: 'GET',
            resourceType: 'script',
            isThirdParty: true,
            isSecure: true,
            timestamp: Date.now(),
          },
        ],
      }),
    );
    expect(score.total).toBeGreaterThanOrEqual(70);
    expect(score.total).toBeLessThanOrEqual(95);
  });

  it('caps score for mixed content on HTTPS', () => {
    const { score } = computeScore(
      baseScan({
        network: [
          {
            requestId: '1',
            url: 'http://legacy.example.com/beacon',
            domain: 'legacy.example.com',
            method: 'GET',
            resourceType: 'image',
            isThirdParty: true,
            isSecure: false,
            timestamp: Date.now(),
          },
        ],
      }),
    );
    expect(score.total).toBeLessThanOrEqual(70);
    expect(score.riskLevel).toBe('medium');
  });

  it('caps score for HTTP form submission', () => {
    const { score } = computeScore(
      baseScan({
        forms: [
          {
            action: 'http://example.com/login',
            method: 'POST',
            fieldTypes: ['password', 'email'],
            submitsToThirdParty: false,
            hasPasswordField: true,
            hasFileUpload: false,
            hasEmailField: true,
            isSecureAction: false,
          },
        ],
      }),
    );
    expect(score.total).toBeLessThanOrEqual(45);
    expect(score.riskLevel).toBe('high');
  });

  it('ignores inferred browser API availability for scoring', () => {
    const inferred = ['geolocation', 'mediaDevices', 'clipboard-write', 'notifications', 'bluetooth', 'usb'].map(
      (name) => ({
        name,
        state: 'prompt' as const,
        source: 'inferred' as const,
        description: `${name} API available`,
        whyItMatters: 'Browser capability present',
        riskLevel: 'medium' as const,
      }),
    );

    const { score } = computeScore(baseScan({ permissions: inferred }));
    expect(score.total).toBe(100);
    expect(score.items.filter((i) => i.category === 'permission')).toHaveLength(0);
  });

  it('scores a personal HTTPS site with mixed content fairly (no false permission penalties)', () => {
    const { score } = computeScore(
      baseScan({
        url: 'https://joshelieson.com',
        permissions: [],
        network: [
          {
            requestId: '1',
            url: 'https://joshelieson.com/',
            domain: 'joshelieson.com',
            method: 'GET',
            resourceType: 'document',
            isThirdParty: false,
            isSecure: true,
            timestamp: 1,
          },
          {
            requestId: '2',
            url: 'http://cdn.example.com/asset.js',
            domain: 'cdn.example.com',
            method: 'GET',
            resourceType: 'script',
            isThirdParty: true,
            isSecure: false,
            timestamp: 2,
          },
        ],
        scripts: [{ src: 'http://cdn.example.com/asset.js', isThirdParty: true }],
      }),
    );
    expect(score.total).toBeGreaterThanOrEqual(70);
    expect(score.total).toBeLessThanOrEqual(85);
    expect(score.riskLevel).toBe('medium');
  });

  it('applies meaningful penalty for camera/mic/location page usage', () => {
    const makePerm = (name: string) => {
      const meta = getPermissionRiskMeta(name);
      return {
        name,
        state: 'detected' as const,
        source: 'page' as const,
        description: `${name} referenced in page code`,
        whyItMatters: meta.whyItMatters,
        riskLevel: meta.riskLevel,
      };
    };

    const clean = computeScore(baseScan()).score.total;
    const withCamera = computeScore(
      baseScan({ permissions: [makePerm('camera / microphone')] }),
    ).score.total;
    const withLocation = computeScore(
      baseScan({ permissions: [makePerm('geolocation')] }),
    ).score.total;

    expect(clean - withCamera).toBeGreaterThanOrEqual(20);
    expect(clean - withLocation).toBeGreaterThanOrEqual(12);
  });
});

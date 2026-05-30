import type { ScanResult } from './types';

import { classifyDomain, getOriginHost } from './domains';

import { buildCookieRiskFlags, cookieRiskLevel } from './cookie-utils';

import { getPermissionRiskMeta } from './permission-risk';

import { assessFormRisk } from './scoring/form-risk';

import { computeScore } from './scoring/index';



const DEMO_ORIGIN = 'https://shop.example-retail.com';

const DEMO_URL = `${DEMO_ORIGIN}/checkout`;

const baseTime = Date.now() - 45_000;



function demoCookie(

  c: Omit<import('./types').CookieRecord, 'riskFlags' | 'riskLevel'>,

): import('./types').CookieRecord {

  const riskFlags = buildCookieRiskFlags(c);

  return { ...c, riskFlags, riskLevel: cookieRiskLevel(riskFlags, c.name) };

}



/** Realistic medium-risk demo scan for portfolio screenshots and offline development. */

export function createDemoScan(): ScanResult {

  const network = [

    { requestId: '1', url: `${DEMO_ORIGIN}/assets/app.js`, domain: 'shop.example-retail.com', method: 'GET', resourceType: 'script', isThirdParty: false, isSecure: true, timestamp: baseTime + 100 },

    { requestId: '2', url: `${DEMO_ORIGIN}/api/cart`, domain: 'shop.example-retail.com', method: 'GET', resourceType: 'xhr', isThirdParty: false, isSecure: true, timestamp: baseTime + 500 },

    { requestId: '3', url: 'https://www.googletagmanager.com/gtm.js?id=GTM-XXXX', domain: 'googletagmanager.com', method: 'GET', resourceType: 'script', isThirdParty: true, isSecure: true, timestamp: baseTime + 800 },

    { requestId: '4', url: 'https://www.google-analytics.com/analytics.js', domain: 'google-analytics.com', method: 'GET', resourceType: 'script', isThirdParty: true, isSecure: true, timestamp: baseTime + 900 },

    { requestId: '5', url: 'https://connect.facebook.net/en_US/fbevents.js', domain: 'connect.facebook.net', method: 'GET', resourceType: 'script', isThirdParty: true, isSecure: true, timestamp: baseTime + 950 },

    { requestId: '6', url: 'https://static.hotjar.com/c/hotjar-123.js', domain: 'static.hotjar.com', method: 'GET', resourceType: 'script', isThirdParty: true, isSecure: true, timestamp: baseTime + 1400 },

    { requestId: '7', url: 'http://legacy.example-retail.com/beacon', domain: 'legacy.example-retail.com', method: 'GET', resourceType: 'image', isThirdParty: false, isSecure: false, timestamp: baseTime + 2300 },

    { requestId: '8', url: 'https://payments.stripe.com/v3/', domain: 'payments.stripe.com', method: 'GET', resourceType: 'script', isThirdParty: true, isSecure: true, timestamp: baseTime + 2500 },

  ];



  const domains = [

    { host: 'shop.example-retail.com', requestCount: 2, isThirdParty: false, resourceTypeCounts: { script: 1, xhr: 1 }, category: classifyDomain('shop.example-retail.com') },

    { host: 'googletagmanager.com', requestCount: 1, isThirdParty: true, isTrackerLike: true, resourceTypeCounts: { script: 1 }, category: 'analytics' as const },

    { host: 'google-analytics.com', requestCount: 1, isThirdParty: true, isTrackerLike: true, resourceTypeCounts: { script: 1 }, category: 'analytics' as const },

    { host: 'connect.facebook.net', requestCount: 1, isThirdParty: true, isTrackerLike: true, resourceTypeCounts: { script: 1 }, category: 'social' as const },

    { host: 'static.hotjar.com', requestCount: 1, isThirdParty: true, isTrackerLike: true, resourceTypeCounts: { script: 1 }, category: 'analytics' as const },

    { host: 'payments.stripe.com', requestCount: 1, isThirdParty: true, resourceTypeCounts: { script: 1 }, category: 'payment' as const },

  ];



  const cookies = [

    demoCookie({ name: 'session_id', domain: '.example-retail.com', path: '/', secure: true, httpOnly: true, sameSite: 'lax', session: true }),

    demoCookie({ name: 'cart_token', domain: '.example-retail.com', path: '/', secure: false, httpOnly: false, sameSite: 'unspecified', session: false, expirationDate: baseTime / 1000 + 86400 }),

    demoCookie({ name: '_ga', domain: '.example-retail.com', path: '/', secure: false, httpOnly: false, sameSite: 'no_restriction', session: false, expirationDate: baseTime / 1000 + 63072000 }),

  ];



  const storage = {

    localStorageKeyCount: 5,

    sessionStorageKeyCount: 2,

    localStorageKeys: ['cartItems', 'lastVisit', 'ab_test_variant', 'userTheme', 'recentlyViewed'],

    sessionStorageKeys: ['checkoutStep', 'promoCode'],

    estimatedLocalStorageBytes: 2048,

    estimatedSessionStorageBytes: 512,

  };



  const permissions = ['geolocation', 'notifications', 'clipboard'].map((name) => {

    const meta = getPermissionRiskMeta(name);

    return {

      name,

      state: 'prompt' as const,

      source: 'page' as const,

      description: `Demo signal for ${name} API referenced in page code`,

      whyItMatters: meta.whyItMatters,

      riskLevel: meta.riskLevel,

    };

  });



  const scripts = [

    { src: `${DEMO_ORIGIN}/assets/app.js`, isThirdParty: false, async: true },

    { src: 'https://www.googletagmanager.com/gtm.js?id=GTM-XXXX', isThirdParty: true, async: true },

    { src: null, isThirdParty: false, type: 'inline' },

  ];



  const formBase = {

    action: 'https://payments.stripe.com/checkout',

    method: 'POST',

    fieldTypes: ['email', 'password', 'text'],

    submitsToThirdParty: true,

    hasPasswordField: true,

    hasFileUpload: false,

    hasEmailField: true,

    isSecureAction: true,

    hiddenInputCount: 2,

  };

  const { formType, riskLevel } = assessFormRisk(formBase);

  const forms = [{ ...formBase, formType, riskLevel }];



  const partial = {

    id: 'demo-scan',

    tabId: -1,

    url: DEMO_URL,

    origin: DEMO_ORIGIN,

    scannedAt: new Date().toISOString(),

    status: 'ready' as const,

    network,

    domains,

    cookies,

    storage,

    permissions,

    scripts,

    forms,

    timeline: [] as import('./types').TimelineEvent[],

    isDemo: true,

  };



  const { score, risks } = computeScore(partial);

  const timeline: import('./types').TimelineEvent[] = [

    { id: 't1', timestamp: baseTime, kind: 'scan', label: 'Page scanned', detail: DEMO_URL },

    { id: 't2', timestamp: baseTime + 1, kind: 'network', label: '6 third-party domains contacted', detail: '8 requests' },

    { id: 't3', timestamp: baseTime + 2, kind: 'cookie', label: '3 cookies detected' },

    { id: 't4', timestamp: baseTime + 3, kind: 'storage', label: 'Browser storage in use', detail: '5 local, 2 session keys' },

    { id: 't5', timestamp: baseTime + 4, kind: 'permission', label: 'geolocation API signal' },

    { id: 't6', timestamp: baseTime + 5, kind: 'form', label: `${formType} detected`, detail: formBase.action },

  ];



  return { ...partial, score, risks, timeline };

}


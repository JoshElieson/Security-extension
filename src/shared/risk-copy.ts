import type { RiskTypeId } from './types';



/** Short, technically accurate explanations for each major risk type. */

export const RISK_EXPLANATIONS: Record<RiskTypeId, { title: string; explanation: string }> = {

  'missing-secure-cookie': {

    title: 'Missing Secure flag',

    explanation:

      'This cookie can be sent over unencrypted HTTP connections. Without the Secure flag, it may be exposed on insecure pages or during downgrade attacks.',

  },

  'missing-httponly-cookie': {

    title: 'Missing HttpOnly flag',

    explanation:

      'JavaScript on the page can read this cookie. If the site has an XSS vulnerability, attackers could steal session tokens via document.cookie.',

  },

  'weak-samesite-cookie': {

    title: 'Weak or missing SameSite',

    explanation:

      'SameSite limits when cookies are sent on cross-site requests. Missing or lax settings increase CSRF risk and cross-site tracking surface.',

  },

  'third-party-script': {

    title: 'Third-party script',

    explanation:

      'A script loaded from another domain runs with full page access. Compromise or malicious behavior on that domain can affect this page.',

  },

  'third-party-form-action': {

    title: 'Third-party form action',

    explanation:

      'Form data is submitted to a domain other than the page origin. Sensitive input may leave the site you think you are interacting with.',

  },

  'sensitive-permission-api': {

    title: 'Sensitive permission / API',

    explanation:

      'The page uses or may request access to device capabilities (camera, mic, location, etc.). These APIs can expose personal data if misused.',

  },

  'local-storage-usage': {

    title: 'localStorage usage',

    explanation:

      'Data in localStorage persists across sessions and is readable by any script on the origin. Avoid storing secrets or PII here.',

  },

  'session-storage-usage': {

    title: 'sessionStorage usage',

    explanation:

      'sessionStorage is tab-scoped but still accessible to page scripts. Sensitive values can be read if XSS or malicious extensions are present.',

  },

  'tracker-like-domain': {

    title: 'Tracker-like domain',

    explanation:

      'This domain matches known analytics or advertising patterns. It may collect behavioral data for profiling or ad targeting.',

  },

  'mixed-insecure-content': {

    title: 'Mixed / insecure content',

    explanation:

      'The page loads resources over HTTP on an HTTPS page (or uses plain HTTP). Attackers on the network can tamper with or intercept that content.',

  },

  'excessive-third-party': {

    title: 'High third-party exposure',

    explanation:

      'Many external domains are contacted. Each adds supply-chain risk, latency, and potential data sharing beyond the first-party site.',

  },

  'password-form': {

    title: 'Password field detected',

    explanation:

      'A form collects credentials. Verify the action URL is first-party and served over HTTPS before entering a password.',

  },

  'file-upload-form': {

    title: 'File upload form',

    explanation:

      'The page accepts file uploads. Uploaded files may contain metadata or malware; confirm you trust the destination server.',

  },

};



export const RISK_COPY = {

  subtitle: 'Privacy & security scan',

  emptyTitle: 'No scan yet',

  emptyDescription:
    'Run a scan to see permissions, trackers, scripts, and security signals for this page.',

  emptyCta: 'Scan this page',

  notScannedDescription: 'This tab has not been analyzed yet. Run a scan to get started.',

  blockedDescription: 'Chrome restricts extensions from scanning this type of page.',

  loadingTitle: 'Scanning…',

  loadingDescription:
    'Checking permissions, scripts, network activity, and security signals on this page.',

  errorTitle: "Couldn't scan this tab",

  errorRestrictedDescription:
    'Chrome restricts extensions from scanning this type of page.',

  errorGenericDescription: 'Something went wrong while analyzing this page.',

  errorCta: 'Try another page',

  errorRetryCta: 'Try again',

  storagePrivacyNote:

    'Storage key names and approximate size are shown. Values are never displayed to protect privacy.',

  scoreExplainTitle: 'Why this score?',

  graphTitle: 'Third-party request graph',

  graphEmpty: 'No third-party domains detected for this page.',

  timelineTitle: 'Privacy & security timeline',

} as const;



export const CATEGORY_LABELS: Record<string, string> = {

  network: 'Network',

  cookies: 'Cookies',

  storage: 'Storage',

  permissions: 'Permissions',

  forms: 'Forms',

  scripts: 'Scripts',

};



export const DOMAIN_CATEGORY_LABELS: Record<string, string> = {

  analytics: 'Analytics',

  ads: 'Ads',

  cdn: 'CDN',

  social: 'Social',

  payment: 'Payment',

  api: 'API',

  unknown: 'Unknown',

};



export const RISK_LEVEL_LABELS: Record<string, string> = {

  low: 'Low',

  medium: 'Medium',

  high: 'High',

  critical: 'Critical',

};



export function getRiskExplanation(riskType: RiskTypeId): string {

  return RISK_EXPLANATIONS[riskType]?.explanation ?? 'This behavior may increase privacy or security risk on this page.';

}



export function getRiskTitle(riskType: RiskTypeId): string {

  return RISK_EXPLANATIONS[riskType]?.title ?? 'Security finding';

}



export function getTopScoreFactors(

  breakdown: { items: { label: string; points: number; category: string; detail?: string }[] },

  limit = 5,

) {

  return breakdown.items.filter((i) => i.points < 0).slice(0, limit);

}


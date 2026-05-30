import type { PermissionFinding, RiskLevel, TimelineEvent } from '../shared/types';
import { getPermissionRiskMeta } from '../shared/permission-risk';

interface ApiUsagePattern {
  name: string;
  /** Usage patterns — not mere API availability in the browser. */
  patterns: RegExp[];
  description: string;
}

const PAGE_API_USAGE: ApiUsagePattern[] = [
  {
    name: 'geolocation',
    patterns: [
      /navigator\.geolocation/i,
      /\.getCurrentPosition\s*\(/,
      /\.watchPosition\s*\(/,
      /\.clearWatch\s*\(/,
    ],
    description: 'Geolocation API referenced in page code',
  },
  {
    name: 'camera / microphone',
    patterns: [
      /navigator\.mediaDevices/i,
      /\.getUserMedia\s*\(/,
      /\.getDisplayMedia\s*\(/,
      /enumerateDevices\s*\(/,
    ],
    description: 'Camera or microphone API referenced in page code',
  },
  {
    name: 'clipboard',
    patterns: [/navigator\.clipboard/i, /\.writeText\s*\(/, /\.readText\s*\(/],
    description: 'Clipboard API referenced in page code',
  },
  {
    name: 'notifications',
    patterns: [/Notification\.requestPermission/i, /new Notification\s*\(/, /\.showNotification\s*\(/],
    description: 'Notification API referenced in page code',
  },
  {
    name: 'Web Bluetooth',
    patterns: [/navigator\.bluetooth/i, /requestDevice\s*\(/],
    description: 'Web Bluetooth API referenced in page code',
  },
  {
    name: 'Web USB',
    patterns: [/navigator\.usb/i, /requestDevice\s*\(/],
    description: 'WebUSB API referenced in page code',
  },
];

const GRANTED_PERMISSION_QUERIES: { name: string; permission: PermissionName }[] = [
  { name: 'geolocation', permission: 'geolocation' },
  { name: 'notifications', permission: 'notifications' },
  { name: 'camera / microphone', permission: 'camera' },
  { name: 'camera / microphone', permission: 'microphone' },
];

function riskLevelForPermission(name: string, state: PermissionFinding['state']): RiskLevel {
  const meta = getPermissionRiskMeta(name);
  if (state === 'granted' && (meta.riskLevel === 'high' || meta.riskLevel === 'critical')) {
    return meta.riskLevel;
  }
  return meta.riskLevel;
}

function buildFinding(
  name: string,
  state: PermissionFinding['state'],
  source: PermissionFinding['source'],
  description: string,
): PermissionFinding {
  const meta = getPermissionRiskMeta(name);
  return {
    name,
    state,
    source,
    description,
    whyItMatters: meta.whyItMatters,
    riskLevel: riskLevelForPermission(name, state),
  };
}

/** Detects sensitive APIs actually referenced in page HTML/scripts. */
export function detectPageApiUsage(): PermissionFinding[] {
  const html = document.documentElement.innerHTML;
  const findings: PermissionFinding[] = [];

  for (const { name, patterns, description } of PAGE_API_USAGE) {
    if (patterns.some((pattern) => pattern.test(html))) {
      findings.push(buildFinding(name, 'detected', 'page', description));
    }
  }

  return findings;
}

/** Queries the Permissions API for already-granted sensitive capabilities. */
export async function queryGrantedPermissions(): Promise<PermissionFinding[]> {
  if (!navigator.permissions?.query) return [];

  const findings: PermissionFinding[] = [];
  const seen = new Set<string>();

  for (const { name, permission } of GRANTED_PERMISSION_QUERIES) {
    if (seen.has(name)) continue;
    try {
      const status = await navigator.permissions.query({ name: permission });
      if (status.state !== 'granted') continue;
      seen.add(name);
      findings.push(
        buildFinding(
          name,
          'granted',
          'page',
          `${name} permission already granted for this origin`,
        ),
      );
    } catch {
      // Permission name unsupported in this browser — skip.
    }
  }

  return findings;
}

function mergePermissionFindings(findings: PermissionFinding[]): PermissionFinding[] {
  const byName = new Map<string, PermissionFinding>();
  const priority = (perm: PermissionFinding): number => {
    if (perm.state === 'granted') return 3;
    if (perm.source === 'page') return 2;
    return 1;
  };

  for (const perm of findings) {
    const existing = byName.get(perm.name);
    if (!existing || priority(perm) > priority(existing)) {
      byName.set(perm.name, perm);
    }
  }

  return [...byName.values()];
}

/**
 * Collects permission signals that indicate real page behavior — not browser API
 * availability on every modern tab.
 */
export async function detectActionablePermissions(): Promise<PermissionFinding[]> {
  const [granted, pageUsage] = await Promise.all([
    queryGrantedPermissions(),
    Promise.resolve(detectPageApiUsage()),
  ]);
  return mergePermissionFindings([...granted, ...pageUsage]);
}

/** @deprecated Browser API presence only — do not use for scoring or primary UI counts. */
export function detectSensitiveApis(): PermissionFinding[] {
  return [];
}

/** @deprecated Use detectPageApiUsage instead. */
export function detectInlineApiUsage(): PermissionFinding[] {
  return detectPageApiUsage();
}

export function permissionTimelineEvents(permissions: PermissionFinding[]): TimelineEvent[] {
  return permissions.map((p, i) => ({
    id: `perm-${i}-${Date.now()}`,
    timestamp: Date.now(),
    kind: 'permission' as const,
    label: `${p.name} API signal`,
    detail: p.description,
  }));
}

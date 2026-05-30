/** Core data models — shared between background, content, and UI. */

import type { DomainCategory } from './domains';

export type SameSiteValue = 'no_restriction' | 'lax' | 'strict' | 'unspecified';
export type RiskSeverity = 'low' | 'medium' | 'high';
export type ScanStatus = 'idle' | 'scanning' | 'ready' | 'error';
export type RiskCategory =
  | 'cookie'
  | 'cookies'
  | 'third-party'
  | 'trackers'
  | 'storage'
  | 'permission'
  | 'apis'
  | 'forms'
  | 'form'
  | 'transport'
  | 'network';

export type RiskTypeId =
  | 'missing-secure-cookie'
  | 'missing-httponly-cookie'
  | 'weak-samesite-cookie'
  | 'third-party-script'
  | 'third-party-form-action'
  | 'sensitive-permission-api'
  | 'local-storage-usage'
  | 'session-storage-usage'
  | 'tracker-like-domain'
  | 'mixed-insecure-content'
  | 'excessive-third-party'
  | 'password-form'
  | 'file-upload-form';

export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';

export type ScoreCategory =
  | 'network'
  | 'cookies'
  | 'storage'
  | 'permissions'
  | 'forms'
  | 'scripts';

export interface SubScore {
  category: ScoreCategory;
  score: number;
  maxScore: number;
}

export interface SecurityScoreBreakdown {
  total: number;
  riskLevel: RiskLevel;
  items: {
    label: string;
    points: number;
    category: string;
    detail?: string;
  }[];
  subScores: SubScore[];
}

export interface NetworkRequestRecord {
  requestId: string;
  url: string;
  domain: string;
  method: string;
  resourceType: string;
  initiator?: string;
  isThirdParty: boolean;
  isSecure: boolean;
  timestamp: number;
}

export interface DomainSummary {
  host: string;
  requestCount: number;
  isThirdParty: boolean;
  isTrackerLike?: boolean;
  resourceTypeCounts: Record<string, number>;
  category?: DomainCategory;
}

export interface CookieRiskFlags {
  missingSecure: boolean;
  missingHttpOnly: boolean;
  weakSameSite: boolean;
  longLived: boolean;
  thirdParty: boolean;
}

export interface CookieRecord {
  name: string;
  domain: string;
  path: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite: SameSiteValue;
  session: boolean;
  expirationDate?: number;
  isThirdParty: boolean;
  riskFlags: CookieRiskFlags;
  riskLevel: RiskLevel;
}

export interface StorageSummary {
  localStorageKeyCount: number;
  sessionStorageKeyCount: number;
  localStorageKeys: string[];
  sessionStorageKeys: string[];
  estimatedLocalStorageBytes?: number;
  estimatedSessionStorageBytes?: number;
  indexedDBDatabases?: string[];
}

export interface PermissionFinding {
  name: string;
  state?: 'granted' | 'denied' | 'prompt' | 'detected';
  source: 'page' | 'extension' | 'inferred';
  description: string;
  whyItMatters: string;
  riskLevel: RiskLevel;
}

export interface ScriptFinding {
  src: string | null;
  isThirdParty: boolean;
  async?: boolean;
  type?: string;
}

export interface FormFinding {
  action: string;
  method: string;
  fieldTypes: string[];
  submitsToThirdParty: boolean;
  hasPasswordField: boolean;
  hasFileUpload: boolean;
  hasEmailField?: boolean;
  hasPaymentLikeField?: boolean;
  isSecureAction: boolean;
  hiddenInputCount?: number;
  inIframe?: boolean;
  isLoginLike?: boolean;
  formType?: string;
  riskLevel?: RiskLevel;
}

export type TimelineEventKind =
  | 'scan'
  | 'network'
  | 'cookie'
  | 'storage'
  | 'permission'
  | 'form'
  | 'risk'
  | 'dom';

export interface TimelineEvent {
  id: string;
  timestamp: number;
  kind: TimelineEventKind;
  label: string;
  detail?: string;
}

export interface RiskFinding {
  id: string;
  riskType: RiskTypeId;
  severity: RiskSeverity;
  category: RiskCategory | string;
  title: string;
  description: string;
  scoreImpact: number;
  evidence?: string;
}

export interface ScanResult {
  id: string;
  tabId: number;
  url: string;
  origin: string;
  scannedAt: string;
  status?: ScanStatus;
  errorMessage?: string;
  score: SecurityScoreBreakdown;
  network: NetworkRequestRecord[];
  domains: DomainSummary[];
  cookies: CookieRecord[];
  storage: StorageSummary;
  permissions: PermissionFinding[];
  scripts: ScriptFinding[];
  forms: FormFinding[];
  timeline: TimelineEvent[];
  risks: RiskFinding[];
  isDemo?: boolean;
}

export interface ContentScanPayload {
  storage: StorageSummary;
  permissions: PermissionFinding[];
  scripts: ScriptFinding[];
  forms: FormFinding[];
  timeline?: TimelineEvent[];
}

/** Lightweight page metadata from the content script. */
export interface PageMetadata {
  url: string;
  origin: string;
  hostname: string;
  title: string;
  referrer: string;
  collectedAt: string;
}

/** Dashboard view model derived from ScanResult + active tab. */
export interface TabScanState {
  tabId: number;
  url: string;
  hostname: string;
  status: ScanStatus;
  lastError?: string;
  pageMetadata?: PageMetadata;
  scan?: ScanResult;
}

export interface MessageWithTabId {
  tabId?: number;
}

export interface GetScanMessage extends MessageWithTabId {
  type: 'GET_SCAN';
}

export interface StartScanMessage extends MessageWithTabId {
  type: 'START_SCAN';
}

export interface ContentScanMessage {
  type: 'CONTENT_SCAN';
  tabId?: number;
  payload?: ContentScanPayload;
}

export interface ContentPageMetadataMessage {
  type: 'CONTENT_PAGE_METADATA';
  payload: PageMetadata;
}

export interface ScanRequestMessage extends MessageWithTabId {
  type: 'SCAN_REQUEST';
}

export type ExtensionMessage =
  | GetScanMessage
  | StartScanMessage
  | ScanRequestMessage
  | ContentScanMessage
  | ContentPageMetadataMessage;

export type MessageResponse<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; error: string };

export function createTimelineEvent(
  kind: TimelineEventKind,
  label: string,
  detail?: string,
): TimelineEvent {
  return {
    id: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: Date.now(),
    kind,
    label,
    detail,
  };
}

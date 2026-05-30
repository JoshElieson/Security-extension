# Web Permission Visualizer — Architecture

> **Purpose of this document:** Shared source of truth for all Cursor agents and contributors. Read this file completely before making structural, scoring, permission, or UI changes.

---

## Project identity

| Field | Value |
|-------|--------|
| **Name** | Web Permission Visualizer |
| **Type** | Chrome Extension (Manifest V3) |
| **Pitch** | A browser security dashboard that shows what a website can access, what it stores, who it talks to, and which behaviors may create privacy or security risk. |
| **Primary audience** | Recruiters and technical reviewers evaluating Chrome extension, security, and data-visualization skills. |
| **Tone** | Serious, polished, technical, practical — **not** an AI wrapper. Optional AI explanations may be added later; core identity is extension-based security analysis and visualization. |

### High-level concept

Audit the **current tab’s** website for privacy and security behavior. Surface invisible browser activity: third-party requests, cookies, storage, permissions, scripts, forms, tracker-like behavior, and risky capabilities — in a clean security dashboard.

### Core product goals

1. Make invisible browser behavior visible.
2. Give users a **page-level** privacy/security score.
3. Visualize third-party network activity (graph in future; summary in MVP).
4. Show cookies and storage in clear, inspectable tables.
5. Detect risky browser permissions and sensitive APIs.
6. Detect forms and sensitive input fields.
7. Explain risks in short, understandable language.
8. Keep the UI premium, clean, technical, and recruiter-friendly.

### Portfolio positioning

Eventually replace an AI media translation pipeline on a personal portfolio. Emphasize:

- Chrome extension engineering (MV3, service worker, content scripts)
- Security and privacy analysis
- Browser APIs (`tabs`, `webRequest`, `cookies`, `permissions`, `scripting`, `storage`)
- Data visualization
- TypeScript / React architecture
- Explainable, deterministic scoring
- Polished product design

---

## Design principles (non-negotiable)

| Principle | Requirement |
|-----------|-------------|
| **Minimal permissions** | Request only what is needed; document why each permission exists in `manifest.json` comments or this file. |
| **Local-only analysis** | Do not send user browsing data to external servers. |
| **Non-invasive** | Do not break page functionality; avoid invasive automation. |
| **Explainable risks** | Every risk finding must map to a human-readable explanation and score deduction. |
| **Transparent scoring** | Score is simple, deterministic, and documented (see Risk scoring). |
| **UI clarity** | Calm security-dashboard styling; clarity over visual noise; no hacker/cyberpunk aesthetic. |

---

## Recommended tech stack

| Layer | Technology |
|-------|------------|
| Extension platform | Chrome Extension **Manifest V3** |
| Language | **TypeScript** (strict mode preferred) |
| UI | **React** for popup, side panel, or dedicated dashboard page |
| Background | **Service worker** — network capture, state, messaging |
| Page inspection | **Content scripts** — DOM, forms, scripts, sensitive API hooks |
| Chrome APIs | `tabs`, `webRequest` (or `declarativeNetRequest` where appropriate), `cookies`, `permissions`, `scripting`, `storage` |
| Build | Vite or similar bundler with `@crxjs/vite-plugin` or equivalent MV3 pipeline |
| Graphs (future) | Optional: D3, vis-network, or react-flow for third-party graph |

---

## System architecture

```
┌─────────────────────────────────────────────────────────────────┐
│  User opens extension UI (popup / side panel / full page)       │
│  React dashboard: scorecard, tables, graph, timeline, risks     │
└────────────────────────────┬────────────────────────────────────┘
                             │ chrome.runtime.sendMessage / storage
┌────────────────────────────▼────────────────────────────────────┐
│  Background service worker (background/index.ts)                │
│  - webRequest / request listeners per tab                       │
│  - Aggregate domains, classify first vs third party             │
│  - Merge content-script payloads into ScanResult                │
│  - Persist tab-scoped scan state (chrome.storage.session/local) │
│  - Compute SecurityScoreBreakdown                               │
└──────────────┬──────────────────────────────┬───────────────────┘
               │ messages                     │ tab events
┌──────────────▼──────────────┐   ┌──────────▼────────────────────┐
│  Content script(s)          │   │  chrome.cookies / permissions │
│  - DOM: forms, scripts      │   │  (background or delegated)    │
│  - Sensitive API detection  │   └───────────────────────────────┘
│  - Storage probes           │
│  - Page metadata            │
└─────────────────────────────┘
               │
┌──────────────▼──────────────────────────────────────────────────┐
│  Active tab — target origin only; analysis scoped to scan       │
└─────────────────────────────────────────────────────────────────┘
```

### Component responsibilities

| Component | Path (proposed) | Role |
|-----------|-----------------|------|
| **manifest.config.ts** | Root | MV3 source (TypeScript + comments); built to `dist/manifest.json` via `@crxjs/vite-plugin` |
| **manifest.json** | Root | JSON mirror of permissions/entries for reviewers who cannot read TS |
| **Background service worker** | `src/background/` | Network request capture, domain tracking, cookie reads, scan assembly, scoring, messaging |
| **Content script** | `src/content/` | DOM inspection: forms, inline/external scripts, storage usage signals, sensitive API usage |
| **UI / dashboard** | `src/ui/` | React app: scorecard, network summary, cookies/storage tables, permissions, risks, timeline (future) |
| **Shared** | `src/shared/` | Types, scoring, `domainUtils.ts`, `domains.ts`, `messages.ts`, `constants.ts`, `permissions-docs.ts`, `cookie-utils.ts`, `tracker-list.ts`, `risk-copy.ts` |

### Message flow (MVP — implemented)

| Step | Actor | Action |
|------|--------|--------|
| 1 | UI (`useScan`) | `chrome.runtime.sendMessage({ type: START_SCAN, tabId })` |
| 2 | Background (`messaging.ts`) | Validates URL; `requestContentScan(tabId)` via tab message or `scripting.executeScript` |
| 3 | Content (`index.ts`) | Returns `ContentScanPayload` (storage, permissions, scripts, forms, timeline) |
| 4 | Background (`scan-manager.ts`) | Merges `getTabNetwork`, `getCookiesForUrl`, content payload → `buildScanFromTab` |
| 5 | Background (`scoring.ts`) | `computeScore` → `SecurityScoreBreakdown` + `RiskFinding[]` |
| 6 | Background | `persistScan` → `chrome.storage.session` keyed by tab |
| 7 | UI | `GET_SCAN` or START_SCAN response `{ ok, data: ScanResult }` → minimal dashboard |

Message constants: `src/shared/constants.ts` (`MESSAGE_TYPES` / `MSG`). Typed helpers: `src/shared/messages.ts`.

---

## Permissions strategy

Document each permission in the manifest and here. Prefer narrow host access (`<all_urls>` only if required for audit; consider optional `activeTab` + user gesture for stricter builds).

| Permission | Why |
|------------|-----|
| `tabs` | Resolve active tab URL and origin for scoring context |
| `webRequest` | Observe request URLs and resource types (read-only listener in MV3) |
| `cookies` | Read cookie attributes for security audit |
| `storage` | Persist scan snapshots in `chrome.storage.session` |
| `scripting` | Re-inject content script when tab messaging fails |
| `sidePanel` | Host React dashboard (`src/ui/index.html`) |
| `host_permissions` `http(s)://*/*` | Content scripts + cookie/network APIs on normal pages |

Rationale duplicated in `manifest.config.ts` comments and `src/shared/permissions-docs.ts` (JSON cannot contain comments).

**Never:** exfiltrate scan data to third-party analytics without explicit user opt-in.

---

## Risk scoring

**Model:** Start at **100**. Subtract points for findings. Cap floor at 0. All deductions must appear in `SecurityScoreBreakdown.items` with `reason`, `points`, and `category`.

### Suggested deduction categories

| Category | Examples | Typical severity |
|----------|----------|------------------|
| Third-party exposure | Many third-party domains, third-party scripts | Medium–high |
| Trackers | Known tracker-like domains (static list MVP; classification later) | Medium–high |
| Cookies | Excessive count; missing `Secure`, `HttpOnly`, or `SameSite` where applicable | Low–medium |
| Storage | `localStorage` / `sessionStorage` usage with sensitive keys | Low–medium |
| APIs | Geolocation, camera, mic, clipboard, Web Bluetooth, etc. | Medium–high |
| Permissions | Permission prompts or granted state visible to extension | Medium |
| Transport | Mixed content, insecure (`http`) subresources | High |
| Forms | Submit to third-party origin; password fields; file uploads | Medium–high |

### Implementation notes

- Keep weights in `src/shared/scoring.ts` as constants with comments.
- Same inputs → same score (no ML, no randomness).
- UI shows breakdown list, not only a single number.

---

## Core data models

Define these in `src/shared/types.ts`. All agents must extend these interfaces rather than inventing parallel shapes. The implementation adds `status`, `riskLevel`, `subScores`, `resourceTypeCounts`, and `MessageResponse<T>` for messaging — see the file for the canonical shapes.

### `ScanResult`

Root object for one page scan.

```ts
interface ScanResult {
  id: string;
  tabId: number;
  url: string;
  origin: string;
  scannedAt: string; // ISO 8601
  score: SecurityScoreBreakdown;
  network: NetworkRequestRecord[];
  domains: DomainSummary[];
  cookies: CookieRecord[];
  storage: StorageSummary;
  permissions: PermissionFinding[];
  scripts: ScriptFinding[];
  forms: FormFinding[];
  timeline: TimelineEvent[];      // MVP may be empty or minimal
  risks: RiskFinding[];
}
```

### `NetworkRequestRecord`

```ts
interface NetworkRequestRecord {
  requestId: string;
  url: string;
  method: string;
  resourceType: string;
  initiator?: string;
  isThirdParty: boolean;
  isSecure: boolean;
  timestamp: number;
}
```

### `DomainSummary`

```ts
interface DomainSummary {
  host: string;
  requestCount: number;
  isThirdParty: boolean;
  isTrackerLike?: boolean;  // future: tracker DB
  resourceTypes: string[];
}
```

### `CookieRecord`

```ts
interface CookieRecord {
  name: string;
  domain: string;
  path: string;
  secure: boolean;
  httpOnly: boolean;
  sameSite: 'no_restriction' | 'lax' | 'strict' | 'unspecified';
  session: boolean;
  expirationDate?: number;
}
```

### `StorageSummary`

```ts
interface StorageSummary {
  localStorageKeys: string[];
  sessionStorageKeys: string[];
  estimatedLocalStorageBytes?: number;
  indexedDBDatabases?: string[];  // if detectable
}
```

### `PermissionFinding`

```ts
interface PermissionFinding {
  name: string;           // e.g. geolocation, notifications
  state?: 'granted' | 'denied' | 'prompt';
  source: 'page' | 'extension' | 'inferred';
  description: string;
}
```

### `ScriptFinding`

```ts
interface ScriptFinding {
  src: string | null;     // null for inline
  isThirdParty: boolean;
  async?: boolean;
  type?: string;
}
```

### `FormFinding`

```ts
interface FormFinding {
  action: string;
  method: string;
  fieldTypes: string[];   // e.g. password, file, email
  submitsToThirdParty: boolean;
  hasPasswordField: boolean;
  hasFileUpload: boolean;
}
```

### `TimelineEvent`

```ts
interface TimelineEvent {
  id: string;
  timestamp: number;
  kind: 'network' | 'storage' | 'permission' | 'risk' | 'dom';
  label: string;
  detail?: string;
}
```

### `RiskFinding`

```ts
interface RiskFinding {
  id: string;
  severity: 'low' | 'medium' | 'high';
  category: string;
  title: string;
  description: string;    // short, user-facing
  scoreImpact: number;
  evidence?: string;      // optional technical detail
}
```

### `SecurityScoreBreakdown`

```ts
interface SecurityScoreBreakdown {
  total: number;          // 0–100
  items: {
    label: string;
    points: number;       // negative
    category: string;
  }[];
}
```

---

## MVP feature set

| # | Feature | Acceptance hint |
|---|---------|-----------------|
| 1 | Current page scorecard | Shows total score + top risks for active tab |
| 2 | Network request capture | List requests since scan/navigation start |
| 3 | Third-party domain summary | Group by host; flag third-party |
| 4 | Cookie inspection | Table with security attributes |
| 5 | Permission / sensitive API detection | List findings from content script + APIs |
| 6 | Form detector | Forms with action, method, sensitive fields |
| 7 | Basic scoring system | Deterministic breakdown per rules above |
| 8 | Clean React dashboard | Side panel or popup; readable tables and score |

**Out of scope for MVP:** AI explanations, export PDF, historical DB, compare-two-sites, full interactive graph.

---

## Future feature set

1. Interactive third-party request graph (nodes = domains, edges = requests).
2. Privacy/security event timeline (chronological `TimelineEvent` stream).
3. Tracker classification (blocklist / heuristics / optional remote list with user consent).
4. Exportable report (JSON/HTML).
5. Compare two websites (side-by-side scans).
6. Historical scans (local indexed storage).
7. Optional AI explanation assistant (clearly labeled, opt-in, never required for core value).

---

## UI / UX guidelines

- **Layout:** Score hero → risk summary → network/domains → cookies/storage → permissions → forms → raw details (collapsible).
- **Typography:** System or neutral sans (e.g. Inter, system-ui); monospace only for URLs and technical values.
- **Color:** Muted neutrals; semantic colors for severity (amber/red sparingly).
- **Empty states:** Explain that user should navigate to a page and scan.
- **Loading:** Per-section skeletons; do not block entire panel on one slow probe.
- **Copy:** Short titles + one-sentence descriptions; link to `RiskFinding.description` patterns in `src/shared/risk-copy.ts`.

---

## Proposed file structure

**Codebase status (2026-05-24):** MVP skeleton implemented. Build with `npm run build`; load unpacked from `dist/`. Rich dashboard components exist under `src/ui/components/` for future agents (excluded from strict `tsc` until repaired).

```
Security-extension/
├── architecture.md
├── README.md
├── package.json
├── tsconfig.json              # MVP UI: App + hooks only (components excluded until fixed)
├── vite.config.ts
├── manifest.config.ts         # MV3 source of truth (permission comments)
├── manifest.json              # JSON mirror for reviewers
├── public/icons/              # icon-16.png, icon-48.png, icon-128.png
└── src/
    ├── background/
    │   ├── index.ts           # Service worker entry, onMessage → handleMessage
    │   ├── messaging.ts       # GET_SCAN / START_SCAN orchestration
    │   ├── scan-manager.ts    # buildScanFromTab, loadScan, persistScan
    │   ├── network.ts         # webRequest capture, getTabNetwork
    │   └── cookies.ts         # chrome.cookies + cookie timeline
    ├── content/
    │   ├── index.ts           # START_SCAN → ContentScanPayload
    │   ├── dom-scanner.ts     # forms, scripts
    │   ├── storage-probe.ts   # storage keys (no values)
    │   └── api-detector.ts    # sensitive API signals
    ├── ui/
    │   ├── index.html         # Side panel entry
    │   ├── main.tsx
    │   ├── App.tsx            # Minimal MVP dashboard (placeholders)
    │   ├── styles.css
    │   ├── hooks/useScan.ts
    │   └── components/        # Future full dashboard (WIP, not in tsc include)
    └── shared/
        ├── types.ts
        ├── messages.ts        # sendToBackground, fetchTabScanState, requestTabScan
        ├── constants.ts       # MESSAGE_TYPES, MSG, STORAGE_KEYS
        ├── scoring.ts         # computeScore (deterministic MVP weights)
        ├── domains.ts         # isThirdParty, aggregateDomains, classifyDomain
        ├── domainUtils.ts     # Re-exports for architecture path
        ├── permissions-docs.ts
        ├── cookie-utils.ts
        ├── scan-utils.ts      # getScanCounts for UI
        ├── tracker-list.ts
        └── risk-copy.ts
```

### Build outputs (typical)

- `dist/background.js` — service worker
- `dist/content.js` — content script bundle
- `dist/ui/` — React dashboard assets
- Packaged extension loads from `dist/`

---

## Agent workflow checklist

Before implementing a feature:

1. Read this `architecture.md` end-to-end.
2. Confirm feature is **MVP** or **future**; do not expand scope without user request.
3. Add or extend types in `src/shared/types.ts` first.
4. Implement data collection in background/content; keep UI dumb (presentation + refresh).
5. Wire new findings through `computeScore` and `RiskFinding` generation.
6. Update manifest permissions only with justification noted here.
7. Verify no outbound network calls with scan payloads.
8. Manual test on 2–3 real sites (simple static, heavy third-party, form-heavy).

---

## Testing and quality bar

| Area | Approach |
|------|----------|
| Scoring | Unit tests for `computeScore` with fixture `ScanResult` objects |
| Domain logic | Unit tests for third-party detection |
| Extension | Manual load unpacked; check service worker logs and UI |
| Regression | Changing score weights requires updating tests and this doc |

---

## Resolved technical decisions (MVP scaffold)

1. **UI surface:** **Side panel** (`side_panel.default_path` → `src/ui/index.html`). Minimal `App.tsx` with placeholder score/counts; full components in `src/ui/components/` for later wiring.
2. **webRequest in MV3:** **Read-only** `onBeforeRequest` in `src/background/network.ts` (no blocking). Request bodies not available.
3. **Scan trigger:** **Explicit** “Scan current tab” button; network buffer accumulates since navigation until scan.
4. **Tracker list:** Static list in `src/shared/tracker-list.ts`; `enrichDomainsWithTrackers` in scoring pipeline.
5. **Manifest source:** `manifest.config.ts` (CRXJS) + `manifest.json` mirror.
6. **Domain helpers:** `src/shared/domainUtils.ts` re-exports `src/shared/domains.ts` per agent file-layout convention.

---

## Versioning and changelog

When making architectural changes, append a short **Changelog** section at the bottom of this file with date and summary. Agents should not silently diverge from documented scoring or data shapes.

### Changelog

- **2026-05-24** — Initial architecture document; greenfield project; proposed file structure and data models.
- **2026-05-24** — MVP scaffold: CRXJS + Vite + React side panel; background scan pipeline, content collectors, shared types/messages/scoring; minimal dashboard UI; `permissions-docs.ts`; build outputs to `dist/`.

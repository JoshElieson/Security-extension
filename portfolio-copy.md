# Portfolio Copy — Web Permission Visualizer

## Project title

Web Permission Visualizer

## Short description

Chrome extension that audits website privacy and security behavior, visualizing third-party requests, cookies, storage, browser permissions, form risks, and tracker activity in a clean security dashboard.

## Longer description

Web Permission Visualizer is a Manifest V3 Chrome extension that turns invisible browser behavior into an actionable security dashboard. When you scan a page, the extension captures network requests, inspects cookie flags, enumerates storage usage, detects sensitive forms and APIs, and computes a deterministic privacy/security score with a full breakdown.

The side-panel UI presents findings in recruiter-friendly tables and risk cards, each backed by short, technically accurate explanations. Reports can be exported as JSON, HTML, or Markdown — all generated locally with no data sent to external servers. A built-in demo mode showcases a realistic medium-risk e-commerce checkout scenario for portfolio screenshots and development without live Chrome APIs.

## Technical notes

- **Manifest V3** service worker architecture with content script DOM probes
- **`webRequest`** for per-tab network capture and third-party domain classification
- **`chrome.cookies`** for security attribute inspection (Secure, HttpOnly, SameSite)
- **Deterministic scoring engine** with documented weights and explainable deductions
- **React side panel** with export, demo mode, and collapsible detail sections
- **Local-only privacy model** — session storage only, no outbound scan payloads

## Skills / tags

Chrome Extension, TypeScript, React, Security, Privacy, Data Visualization, Browser APIs

## Highlights

- Built a full MV3 extension pipeline (service worker, content scripts, side panel UI) with TypeScript strict mode and Vite bundling
- Designed explainable, deterministic privacy scoring with human-readable risk microcopy for cookies, third-party scripts, trackers, storage, permissions, and forms
- Shipped exportable scan reports and demo mode for portfolio-ready demos — all analysis runs locally with zero data exfiltration

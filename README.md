# WebGuard

[WebGuard is live on the Chrome Web Store](https://chromewebstore.google.com/detail/webguard/cnfhbbjledgbonmpobkhccddjdfkmken)

WebGuard is a Chrome Extension built with Manifest V3 that helps users understand the privacy and security behavior of the websites they visit. It scans the current tab and presents security-relevant signals such as network activity, cookies, browser storage, permissions, forms, and an overall deterministic security score.

The project was built to make web security more transparent for everyday users while demonstrating practical browser-extension engineering, front-end architecture, and client-side security analysis.

## Key Features

* **Current-tab security scanning** — analyzes the active webpage and summarizes privacy/security-related behavior.
* **Cookie and storage visibility** — surfaces how a site may persist user data.
* **Network activity insights** — reports network-related behavior associated with the page.
* **Permission and form analysis** — identifies page permissions, forms, and user-input surfaces.
* **Deterministic security score** — calculates a consistent score based on observed site behaviors.

## Technical Highlights

WebGuard uses a scan pipeline built around Chrome Extension contexts:

1. The user opens the extension on a webpage.
2. Content scripts inspect page-level signals such as DOM elements, forms, storage, and browser APIs.
3. The background service worker gathers extension-level data such as cookies and network-related activity.
4. Shared TypeScript utilities assemble the data into a structured scan result.
5. The React UI displays the results in a readable dashboard.

## Tech Stack

* TypeScript
* React
* Chrome Extensions / Manifest V3
* Vite
* CSS
* Browser APIs

## Skills Demonstrated

* Browser extension development with Manifest V3
* Type-safe front-end engineering
* Chrome service worker and content script architecture
* Message passing between extension contexts
* Security-focused product design
* Data modeling for scoring and scan results
* Building user-facing dashboards for technical information

## Why I Built This

I built WebGuard to explore how browser extensions can make security and privacy behavior easier to understand. Many websites request permissions, store data, make network requests, and collect input in ways that are not obvious to users. WebGuard turns those hidden signals into a clear, readable dashboard.

## Status

WebGuard is an active personal project focused on browser security, privacy transparency, and Chrome Extension engineering.

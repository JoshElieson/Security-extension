# Web Permission Visualizer

Chrome Extension (Manifest V3) that surfaces privacy and security signals for the **current tab**: network activity, cookies, storage, permissions, forms, and a deterministic security score.

## Quick start

```bash
npm install
npm run dev    # watch build → dist/
# or
npm run build
```

1. Open `chrome://extensions`
2. Enable **Developer mode**
3. **Load unpacked** → select the `dist` folder
4. Open any `https://` page → click the extension icon → use the **side panel**

Click **Scan current tab** to run the background + content pipeline. Counts and score populate from the assembled `ScanResult`.

## Project layout

See [architecture.md](./architecture.md) for data models, permissions, message flow, and agent conventions.

| Path | Role |
|------|------|
| `manifest.config.ts` | MV3 manifest (with permission comments) |
| `src/background/` | Service worker: network, cookies, scan assembly |
| `src/content/` | DOM / storage / API probes |
| `src/shared/` | Types, scoring, messaging, domain utils |
| `src/ui/App.tsx` | Minimal MVP dashboard |
| `src/ui/components/` | Full dashboard widgets (WIP — extend MVP here) |

Permission rationales (JSON cannot hold comments): `src/shared/permissions-docs.ts`.

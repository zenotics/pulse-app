# Pulse — Standalone app

This package keeps the original Pulse React screens, routes, components, styling, and data model, while removing the Grok preview runtime and server-backed data sync.

## Run on Windows

1. Install Node.js 22 LTS from https://nodejs.org/
2. Extract this folder.
3. Double-click `START-PULSE-WINDOWS.bat`.
4. Open http://localhost:8080 in Chrome or Edge.
5. Keep the black Command Prompt window open while using Pulse.

The launcher intentionally stays open and pauses if installation fails, so errors remain visible.

## Install on Windows

When Pulse is running in Chrome or Edge, open the browser's install-app option in the address bar/menu and choose **Install Pulse** (availability depends on browser).

## Data and privacy

- Pulse saves to this browser's local storage on this device.
- No Pulse account or external database is required.
- Use Pulse's built-in backup export/import from its menu to move data or keep a backup.
- Clearing browser site data can erase Pulse's local data. Export a backup regularly.
- Data is not automatically synced between devices in this standalone build.

## iPhone

For iPhone installation, Pulse must be deployed to an HTTPS website. Once hosted, open the website in Safari, tap Share, then **Add to Home Screen**. A PC-only `localhost` address cannot be installed on the iPhone.

## Build

```bash
npm install
npm run build
npm run preview
```

The static production site is written to `dist/` and can be hosted on any static host that supports SPA fallback routing.

## Important

This is a standalone conversion of the uploaded source. The original Grok-specific assets and unused server/auth helper files are retained in the source archive for reference, but the standalone entry point does not mount the Grok preview bridge or call server-side Pulse sync.

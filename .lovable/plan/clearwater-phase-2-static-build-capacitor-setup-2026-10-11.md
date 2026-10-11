# Clearwater — Phase 2: Static build + Capacitor setup

## Findings (verified in the project)

| Item | Installed |
|---|---|
| @tanstack/react-start | 1.168.60 |
| @tanstack/react-router | 1.170.41 |
| vite | 8.1.5 |
| @lovable.dev/vite-tanstack-config | 2.25.3 (prerender needs 2.20.0+ — OK) |
| vite.config.ts | Default: server build for Cloudflare, no prerender |

- No server-only code: there are no server functions or API routes. Everything runs in the browser (Web Audio, microphone, localStorage).
- Settings and history are read only after the page loads, so pre-built HTML is identical for every user. That makes the app safe to prerender.
- `src/server.ts` is only an error wrapper for the web host. It stays, and isn't used inside the iPhone app.
- Offline gap: the fonts load from Google Fonts. Inside the iPhone app with no internet they fall back to system fonts.

## Recommended approach: prerender every screen (no framework change)

This uses TanStack Start's built-in prerendering, which this version supports. At build time each of the 7 screens is written as a static HTML file plus its JS/CSS assets:

```text
index.html                 (Home)
tools/index.html
tools/speaker-test/index.html
tools/tone/index.html
tools/meter/index.html
history/index.html
settings/index.html
assets/...                 (JS, CSS)
```

After the first screen loads, navigation happens on the device. Each screen also has its own HTML file, so reloading on any screen works inside Capacitor.

SPA mode (one shell page) was the alternative. Prerendering was chosen because it keeps the published website working exactly as it does now.

## Changes (smallest safe set)

1. **vite.config.ts**: add the 7 pages plus `prerender: { enabled: true, autoStaticPathsDiscovery: false }`. Nothing else changes.
2. **Bundle the fonts locally** (Sora and Manrope font files) so the app looks right offline. The visual design doesn't change.
3. **capacitor.config.ts** (new):
   - `appId: "com.clearwater.app"`
   - `appName: "Clearwater"`
   - `webDir`: the folder the build writes the static files to. I'll confirm the exact name after the first build.
4. **Packages**: `@capacitor/core` and `@capacitor/cli` (latest stable version at install time, currently 7.x). `@capacitor/ios` is added only when we generate the iOS project.
5. **AGENTS.md**: one note explaining that the app is prerendered for Capacitor.

Not in this phase:
- Native audio settings (silent switch, interruptions).
- The microphone permission text (`NSMicrophoneUsageDescription`).
- App icon and launch screen.
- iOS project generation.

These come in Phase 3 or 5, once there's an iOS project to put them in.

## Verification I will run

- A build exits cleanly and writes all 7 HTML files plus assets. I'll list the output folder.
- Serve that folder as plain static files and open every screen in a test browser:
  - check for console errors
  - check that audio still starts
- Confirm the live preview is unchanged.

## Where commands run

- **Lovable (me):** everything above — editing files, installing packages, building and testing. You don't need to type anything.
- **Your Windows PC:** nothing in this phase.
- **Mac (later):** `npx cap add ios`, `npx cap sync ios` and Xcode. These only happen in Phase 5, on a Mac or a cloud Mac.

## Risk and rollback

- These changes only affect the build setup; no screen or audio code changes.
- If anything breaks, the preview can be restored from History, and GitHub keeps the previous version.

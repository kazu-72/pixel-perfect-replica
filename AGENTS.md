<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Audio logic lives in src/lib/audio/* (no React) so a native iOS/Capacitor bridge can replace it later.
- App data (settings, history) is device-local via src/lib/store.ts; no backend needed for this utility.
- Every screen is prerendered to static HTML (vite.config.ts `pages`); add each new route there so the Capacitor iOS build includes it.
- Fonts are bundled via @fontsource (no network fonts) so the native app works offline.
- Native iOS project lives in ios/ (Capacitor 8, SPM). Audio session (.playback) is set once in AppDelegate.swift; interruptions are handled in the web layer via onAudioInterrupted in src/lib/audio/context.ts.
- CI: codemagic.yaml builds an unsigned Debug iOS app manually (bun.lock install, cap:sync, SPM resolve); the shared App scheme is committed so xcodebuild finds it.

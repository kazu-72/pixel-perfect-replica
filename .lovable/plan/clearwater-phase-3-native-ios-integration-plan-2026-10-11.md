# Clearwater — Phase 3: Native iOS integration plan

## 1. Current setup (verified)

- `capacitor.config.ts`:
  - `appId: com.clearwater.app`
  - `appName: Clearwater`
  - `webDir: dist/client`
  - `ios.contentInset: "never"`
- `package.json`: `@capacitor/core` and `@capacitor/cli` are 8.5.3. `@capacitor/ios` is not installed yet.

## 2. Capacitor 8 iOS compatibility

- `@capacitor/ios` must be the same major version as core and the CLI, so it will be **8.5.3**.
- Requirements:
  - Node 22 or newer
  - **Xcode 26 or newer** (on a Mac)
  - iOS 15 or newer on the iPhone
- New iOS projects use Swift Package Manager by default, so CocoaPods isn't needed.
- The app already fits these requirements: plain static files, no server code, safe-area spacing, and fonts bundled offline.

## 3. Native audio review

| Topic | iOS behaviour inside Capacitor | Plan |
|---|---|---|
| Silent switch | Web Audio in WKWebView uses the "ambient" audio mode by default, so the silent switch **mutes** the tones. | Set the audio mode to "playback" (AVAudioSession `.playback`) in a few lines of Swift in `AppDelegate.swift`. Also set `navigator.audioSession.type = "playback"` in the web code where supported (iOS 17+). Both are needed for reliability. |
| Interruptions (calls, Siri, alarms) | iOS pauses the audio system; WebKit reports the state "interrupted". | Web layer: watch the audio state. If the state changes during a session, pause the session and show "Paused by the system". The user taps Resume, with no automatic restart. |
| Backgrounding / lock screen | Sound stopping on backgrounding is already handled (`visibilitychange` pauses the session). | Keep it: no background audio mode is added. That keeps App Review simpler and avoids silent battery drain. |
| Headphones unplugged | iOS changes the audio output route. | Web layer: watch for audio output changes and pause the session to be safe. |
| Microphone | WKWebView supports `getUserMedia` (iOS 14.3+). Capacitor 8 passes the permission prompt through. Without the permission text in Info.plist, the app **crashes** when the meter starts. | Add `NSMicrophoneUsageDescription` to Info.plist. The current error messages stay. |
| Volume level | Apps can't set the system volume. | Keep the in-app level slider. Copy already says the device buttons control final loudness. |

**Web layer only (in Lovable, no Mac needed):** the interruption and output-change handling, the "playback" mode hint, and the "Paused by the system" message. Changes stay inside `src/lib/audio/*` and the Home screen's existing pause logic.

**Native (Swift, in the generated iOS project):** about 5 lines in `AppDelegate.swift` to set the audio mode to "playback". It's applied once at launch, with no custom plugin. The Info.plist entries are also native.

## 4. Microphone permission text

`NSMicrophoneUsageDescription`:

> "Clearwater uses the microphone only when you start the Sound Meter, to show the current sound level on screen. Audio is processed on your device and is never recorded or shared."

This matches App Review guideline 5.1.1: the purpose is specific and the text says what happens to the audio.

## 5. Implementation steps

**Step A — in Lovable (I do this, no Mac needed)**
1. Install `@capacitor/ios@8.5.3` as a development package. This doesn't change the website.
2. Web audio additions in `src/lib/audio/context.ts`:
   - set the "playback" audio mode hint
   - watch the audio state and output route
   - expose an "interrupted" event
3. Home, Tone Generator and Speaker Test: on that event, stop or pause and show a message.
4. Run the build, then `npx cap add ios` here. With Swift Package Manager it only copies the iOS project files, with no compiling and no CocoaPods. If it fails on Linux, I stop and report, and this moves to step B on the Mac.
5. In the generated `ios/` folder:
   - add the microphone text to `Info.plist`
   - set display name Clearwater and portrait-only
   - add the audio mode setting in `AppDelegate.swift`
6. Add `"cap:sync": "npx cap sync ios"` to `package.json` scripts.
7. Test the website and the static build again in the test browser, and confirm the `ios/` folder is saved to GitHub.

**Step B — on a Mac or cloud Mac (later, Phase 5)**
1. `git clone`, then `npm install` and `npm run build`.
2. `npx cap sync ios`, then `npx cap open ios`.
3. In Xcode: choose a signing team, then run the app on an iPhone.

## 6. Where commands run

| Where | Commands |
|---|---|
| Lovable (me) | Install, build, `npx cap add ios`, file edits. You type nothing. |
| Your Windows PC | Nothing in Phase 3. |
| Mac / cloud Mac | `npx cap sync ios`, `npx cap open ios`, Xcode build and signing (Phase 5 only). |

## 7. Blockers and risks

- **No Mac:** the iOS app can't be compiled, signed or installed until Phase 5. Free options: a friend's Mac. Paid options (only when needed): a rented cloud Mac, or Codemagic, which has a free tier.
- **iPhone testing:** a physical iPhone is needed to check the silent switch, interruptions and microphone. The iPhone simulator can't fully test these.
- **Generating iOS files on Linux** (step A4) may not be possible. There's a fallback (step B).
- **Apple Developer Program** ($99/year): only needed for TestFlight and the App Store, not for running the app on your own iPhone.

## 8. What will not be claimed

Nothing in this phase is built in Xcode or run on an iPhone. All iOS audio and permission behaviour stays marked as "needs device testing".

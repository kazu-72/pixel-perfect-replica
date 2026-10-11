# Clearwater — First unsigned iOS build on Codemagic

## 1. Inspection results (verified in the repository)

| Item | Finding |
|---|---|
| Project file | `ios/App/App.xcodeproj` (there is no `.xcworkspace` at `ios/App/`, only the project's internal one) |
| App target | `App`, which produces `App.app` |
| Shared scheme | **None is saved to the repo** (`xcshareddata/xcschemes` is missing). Xcode creates one automatically on a Mac, but command-line builds can't rely on that. |
| Native dependency manager | **Swift Package Manager.** There's a local `CapApp-SPM` package that uses `capacitor-swift-pm` at exactly 8.5.3. There's no Podfile, so CocoaPods isn't used. |
| iOS minimum / Swift | iOS 15.0 / Swift 5.0 |
| Lockfile | **`bun.lock` only.** There's no `package-lock.json`, so `npm ci` wouldn't work. The project uses Bun 1.3.3. |
| `cap:sync` script | `npm run build && npx cap sync ios` builds the web app into `dist/client`, copies it to `ios/App/App/public`, and updates `CapApp-SPM`. I ran this locally in Phase 3 and it succeeded. |

## 2. One required file change: add the shared scheme

Add `ios/App/App.xcodeproj/xcshareddata/xcschemes/App.xcscheme`. This is the standard scheme Xcode itself would create for the `App` target (ID `504EC3031FED79650016851F`).

Without it, `xcodebuild -scheme App` on a fresh machine can fail with "scheme not found". It doesn't change the app.

## 3. Proposed `codemagic.yaml` (repository root)

```yaml
workflows:
  ios-unsigned-debug:
    name: iOS unsigned Debug build
    instance_type: mac_mini_m2        # Apple silicon M2 machine; covered by the free monthly minutes
    max_build_duration: 45
    environment:
      xcode: 26.0                     # Capacitor 8 requires Xcode 26+
      node: 22                        # Capacitor 8 requires Node 22+
    triggering:
      events: []                      # manual start only, nothing runs automatically
    scripts:
      - name: Install Bun 1.3.3
        script: |
          curl -fsSL https://bun.sh/install | bash -s "bun-v1.3.3"
          echo "PATH=$HOME/.bun/bin:$PATH" >> $CM_ENV
      - name: Install JavaScript dependencies (from bun.lock)
        script: bun install --frozen-lockfile
      - name: Build web app and sync into iOS
        script: npm run cap:sync
      - name: Resolve Swift packages
        script: |
          xcodebuild -resolvePackageDependencies \
            -project ios/App/App.xcodeproj -scheme App
      - name: Build unsigned Debug app
        script: |
          set -o pipefail
          xcodebuild build \
            -project ios/App/App.xcodeproj \
            -scheme App \
            -configuration Debug \
            -destination "generic/platform=iOS" \
            -derivedDataPath build/DerivedData \
            CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" \
            | tee build/xcodebuild.log
    artifacts:
      - build/DerivedData/Build/Products/Debug-iphoneos/App.app
      - build/xcodebuild.log
      - /tmp/xcodebuild_logs/*.log
```

### Line by line
- **`instance_type: mac_mini_m2`**: an individual Apple-silicon Mac, available on Codemagic's free personal plan, which includes 500 build minutes a month.
- **`xcode: 26.0`**: the minimum Capacitor 8 supports. If Codemagic reports that this version isn't available, change it to `latest`. Nothing else changes.
- **`triggering: events: []`**: builds only start when you press **Start new build**, so commits never use minutes on their own.
- **Bun steps**: install exactly the versions recorded in `bun.lock`. `--frozen-lockfile` fails the build if the lockfile is out of date, instead of quietly changing versions.
- **`npm run cap:sync`**: the existing script, unchanged. It runs the same production build as the website, then copies the result into iOS.
- **`-resolvePackageDependencies`**: downloads the Swift packages (Capacitor 8.5.3) on its own, so if something fails, the log shows clearly which step it was.
- **`CODE_SIGNING_ALLOWED=NO`**: no certificate or Apple account is needed. The resulting `App.app` **cannot be installed on an iPhone**. It only proves the project compiles.
- **Artifacts**: the `.app` and the full build log, which you can download from the Codemagic build page.
- **Left out on purpose**: no `publishing:` section, no TestFlight or App Store upload, no `ios_signing`, no App Store Connect keys and no environment secrets.

## 4. What stays the same

Nothing changes in `src/`, `vite.config.ts`, the Cloudflare website build, or the iOS app code. Only two new files are added: `codemagic.yaml` and the shared scheme.

## 5. After approval, your steps (in a web browser on Windows, no terminal)

1. Sign up at codemagic.io with GitHub, using the free personal account. **Don't add a payment method.**
2. Click **Add application**, choose GitHub, then `kazu-72/pixel-perfect-replica`, then **codemagic.yaml**.
3. Click **Start new build**, choose branch `main` and workflow `ios-unsigned-debug`.
4. Send me a screenshot of the result. If any step is red, also send the last 30 lines of its log.

No build result will be claimed until Codemagic has actually run it.

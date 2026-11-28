# hearth_professional_app

Thin Capacitor native shell around the deployed [hearth-ui](../hearth-ui)
professional-facing pages (`professional-portal.html`,
`professional-onboarding.html`, `professional-dashboard.html`), built for
iOS/Android App Store distribution.

## Why Capacitor instead of Flutter

Flutter was the original plan, but it needs a local SDK + Xcode + Android
Studio install, which isn't possible on a locked-down company laptop.
Capacitor's remote-content mode wraps the *already-deployed* hearth-ui site
in a native shell with no local web bundle to build - and all the actual
native compilation (Xcode archive, Gradle bundle) happens in GitHub Actions,
never on this machine. Writing/editing the files in this repo only ever
touches plain text (JSON, TS, YAML, JS) - nothing here requires a local
Capacitor/Xcode/Android toolchain to edit, only to build.

**`npx cap add ios`, `npx cap add android`, `pod install`, and every native
build have never been run locally.** The first real build happens in CI
(`.github/workflows/build-ios.yml` / `build-android.yml`) or on a separate
machine that has the toolchain installed.

This is a thin wrapper, not just a bare WebView pointed at a URL - it adds
real native capability on top (push notifications, biometric unlock, native
splash/icon, deep links) specifically because App Store/Play Store reject
apps that are "just a website" for lacking minimum native functionality.

## Pointing this at a different hearth-ui deployment

The target origin is **not hardcoded** - prod currently has no fixed domain
(it's served off the ALB's own AWS DNS name, and is presently shut down).
Override via the `HEARTH_UI_URL` environment variable before `cap sync`:

```bash
HEARTH_UI_URL=https://hearth-prod-xxxx.us-east-1.elb.amazonaws.com npx cap sync
```

In CI, set this as a GitHub Actions repository variable named
`HEARTH_UI_URL` (Settings → Secrets and variables → Actions → Variables) -
both workflows already read it from `vars.HEARTH_UI_URL`.

## Integration points in hearth-ui (applied)

All three are live in the `hearth-ui` repo as of the commit that wires up
this shell:

1. **Native bridge, served and loaded conditionally.**
   `public/resources/js/native-bridge.js` is hearth-ui's own copy of this
   repo's `www/native-bridge.js` (kept in sync by hand - there's no shared
   package between the two repos). A `<script src="../resources/js/native-bridge.js">`
   tag was added to every customer/professional-facing page, right before
   the existing `layout.js` include. The script itself no-ops immediately
   when `window.Capacitor` is undefined, so this is harmless on plain
   desktop/mobile-web - confirmed via `node --check` and by inspecting every
   call site, since there's no fixed prod domain running right now to test
   against live (see SHUTDOWN.md in hearth-infra).

2. **`public/resources/js/api.js`'s `invoke()`** now attaches
   `X-Client-Type: mobile` and the stored Bearer token whenever
   `window.HearthNative` exists, leaving the cookie-based web path (`src/auth/auth.js`'s
   dual cookie/Bearer-header check, `src/routes/login.js`'s mobile branch
   returning `{..., token, expiresOn}`) completely untouched otherwise.

3. **Token storage wired into the existing login/logout lifecycle** -
   not a new handler. `public/resources/js/script.js`'s `completeLogin(user,
   expiresOn)` (the single function both the signup and login OTP-verify
   success paths already call) now calls `window.HearthNative.storeToken(...)`
   when `user.token` is present (mobile-only field), and `postLogout()` calls
   `window.HearthNative.clearStoredToken()`.

Keeping `native-bridge.js` in sync between this repo's `www/` copy and
hearth-ui's deployed copy is manual - if one changes, mirror it in the
other.

## What's left before store submission

- [ ] Apple Developer Program enrollment ($99/yr) - can reuse the same
      account as the customer app, under a second App ID
      (`com.hearth.professional`)
- [ ] Google Play Developer account ($25 one-time) - same account can
      publish both apps
- [ ] App icons (all required sizes) and store screenshots
- [ ] A hosted privacy policy URL (both stores require one)
- [ ] GitHub Actions secrets for code signing - see the commented-out steps
      in `.github/workflows/build-ios.yml` and `build-android.yml` for the
      exact secret names needed
- [ ] A real backend endpoint to receive push notification device tokens
      (`www/native-bridge.js` has a `TODO` where this gets wired in once it
      exists)
- [ ] The hearth-ui integration points above

## Future work (not built yet)

- Native camera access for document upload during
  `professional-onboarding.html` (ID/certification uploads) - more directly
  useful here than on the customer side; worth prioritizing once the base
  shell is store-approved.
- Background location, if a "professional en route" tracking feature is
  ever wanted - not currently planned, noted only as a possibility.

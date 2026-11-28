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

## Integration points this requires in hearth-ui (not yet applied there)

1. **Load the native bridge conditionally.** Add to hearth-ui's shared
   layout/head include (wherever a single script tag can reach every page -
   check `public/partials` or similar), guarded so it's a no-op outside the
   shell:
   ```html
   <script src="/native-bridge.js" defer></script>
   ```
   (hearth-ui would serve this file itself; copy `www/native-bridge.js`
   from this repo into hearth-ui's static assets, e.g.
   `public/resources/js/native-bridge.js`, so it's actually reachable at
   that URL once hearth-ui is deployed. The script itself already no-ops
   immediately if `window.Capacitor` is undefined, so this is safe to load
   unconditionally on every page, including plain desktop/mobile-web.)

2. **Small patch to `public/resources/js/api.js`'s `invoke()` function** (or
   equivalent shared request helper): when `window.HearthNative` exists,
   attach the stored Bearer token and the `X-Client-Type: mobile` header:
   ```js
   if (window.HearthNative) {
       const token = await window.HearthNative.getStoredToken();
       opts.headers = {
           ...opts.headers,
           'X-Client-Type': 'mobile',
           ...(token ? { Authorization: `Bearer ${token}` } : {})
       };
   }
   ```
   This is additive only - the existing cookie-based path for web is
   untouched (see `src/auth/auth.js`'s dual cookie/Bearer-header check, and
   `src/routes/login.js`'s existing `X-Client-Type: mobile` branch that
   already returns `{..., token, expiresOn}` instead of a cookie).

3. **Store the token on successful login.** In hearth-ui's login success
   handler (client-side JS that calls `POST /login/otp/verify`), once the
   mobile JSON response with `token`/`expiresOn` comes back:
   ```js
   if (window.HearthNative && response.token) {
       await window.HearthNative.storeToken(response.token, response.expiresOn);
   }
   ```

None of the above has been applied to the hearth-ui repo from here -
apply it there directly when ready to wire this shell up for real.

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

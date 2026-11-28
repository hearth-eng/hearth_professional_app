# Generated here by CI, not committed from this machine

This directory is a placeholder. The actual Xcode project (`App.xcworkspace`,
`App.xcodeproj`, `Podfile`, etc.) is created by running:

```
npx cap add ios
```

That command requires Xcode to be installed, which is not available on the
machine this repo was scaffolded on (company-managed laptop, no admin rights
to install developer tooling). It will be run for the first time inside
`.github/workflows/build-ios.yml` on a `macos-14` GitHub Actions runner, or
on any other machine that has Xcode installed.

Do not manually create files here - let `cap add ios` generate them so the
Capacitor-managed plugin registration stays in sync with `package.json`.

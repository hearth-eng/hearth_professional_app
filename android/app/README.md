# Generated here by CI, not committed from this machine

This directory is a placeholder. The actual Android project (`build.gradle`,
`AndroidManifest.xml`, etc.) is created by running:

```
npx cap add android
```

This requires the Android SDK / command-line tools, which are not installed
on the machine this repo was scaffolded on. It will be run for the first
time inside `.github/workflows/build-android.yml` on an `ubuntu-latest`
GitHub Actions runner, or on any other machine that has the Android SDK
installed (Android Studio is convenient but not strictly required - the
command-line tools + Gradle are enough to build and sign a release).

Do not manually create files here - let `cap add android` generate them so
the Capacitor-managed plugin registration stays in sync with `package.json`.

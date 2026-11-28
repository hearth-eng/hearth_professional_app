import type { CapacitorConfig } from '@capacitor/cli';

// The deployed hearth-ui origin this shell points at. Prod currently has no
// fixed domain (ALB DNS name only, and prod is presently shut down) — never
// hardcode this permanently. Override per-build with HEARTH_UI_URL, e.g.:
//   HEARTH_UI_URL=https://hearth-prod-xxxx.us-east-1.elb.amazonaws.com npx cap sync
const serverUrl = process.env.HEARTH_UI_URL || 'https://localhost:8443';

const config: CapacitorConfig = {
  appId: 'com.hearth.professional',
  appName: 'Hearth Pro',
  webDir: 'www',
  server: {
    url: serverUrl,
    cleartext: false
  },
  ios: {
    contentInset: 'automatic'
  }
};

export default config;

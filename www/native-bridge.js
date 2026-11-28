/**
 * Loaded by hearth-ui's own pages (professional-portal.html,
 * professional-dashboard.html, etc.) when running inside this Capacitor
 * shell - NOT part of this shell's own placeholder www/index.html, which is
 * bypassed once server.url takes over.
 *
 * hearth-ui needs one additive change to actually load this: a conditional
 * script include that only fires inside the native shell. See README.md
 * "Integration points" for the exact one-line patch.
 */
(function () {
    if (!window.Capacitor) {
        // Running as plain mobile web, not inside this shell - no-op.
        return;
    }

    const { Preferences } = window.CapacitorPreferences || {};
    const { PushNotifications } = window.CapacitorPushNotifications || {};

    const TOKEN_KEY = 'hearth_auth_token';
    const EXPIRES_KEY = 'hearth_auth_expires_on';

    window.HearthNative = {
        /**
         * Called by hearth-ui's api.js on every request. Returns the stored
         * Bearer token if present and not expired, else null.
         */
        async getStoredToken() {
            if (!Preferences) return null;
            const [{ value: token }, { value: expiresOn }] = await Promise.all([
                Preferences.get({ key: TOKEN_KEY }),
                Preferences.get({ key: EXPIRES_KEY })
            ]);
            if (!token || !expiresOn) return null;
            if (Date.now() >= Number(expiresOn)) {
                await window.HearthNative.clearStoredToken();
                return null;
            }
            return token;
        },

        /**
         * Called by hearth-ui's login.js success handler (the mobile branch
         * of POST /login/otp/verify, which returns {..., token, expiresOn}
         * when X-Client-Type: mobile was sent) instead of relying on the
         * HttpOnly cookie the web flow uses.
         */
        async storeToken(token, expiresOn) {
            if (!Preferences) return;
            await Preferences.set({ key: TOKEN_KEY, value: token });
            await Preferences.set({ key: EXPIRES_KEY, value: String(expiresOn) });
        },

        async clearStoredToken() {
            if (!Preferences) return;
            await Preferences.remove({ key: TOKEN_KEY });
            await Preferences.remove({ key: EXPIRES_KEY });
        },

        /**
         * TODO: backend endpoint to receive push tokens doesn't exist yet.
         * Once hearth-app/hearth-ui expose e.g. POST /devices, call it here
         * with { token, platform } on the 'registration' event below.
         */
        async registerForPush() {
            if (!PushNotifications) return;
            const perm = await PushNotifications.requestPermissions();
            if (perm.receive !== 'granted') return;
            await PushNotifications.register();

            PushNotifications.addListener('registration', (token) => {
                console.log('[HearthNative] push token (not yet sent anywhere):', token.value);
                // TODO: POST to backend once that endpoint exists.
            });

            PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
                // TODO: deep-link into the relevant booking/document-upload
                // screen using action.notification.data once push payload
                // shape is defined.
                console.log('[HearthNative] push tapped:', action);
            });
        }
    };

    window.HearthNative.registerForPush();
})();

import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

// The observers need a real layout engine. Use the installed Chrome instead of
// downloading a browser.
export default defineConfig({
    test: {
        browser: {
            enabled: true,
            headless: true,
            provider: playwright({ launchOptions: { channel: 'chrome' } }),
            instances: [{ browser: 'chromium' }],
        },
    },
});

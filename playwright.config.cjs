const {defineConfig} = require('@playwright/test');

const baseURL = 'http://127.0.0.1:4173';
module.exports = defineConfig({
  testDir: './tests/browser',
  workers: 1,
  use: {
    baseURL,
    browserName: 'chromium',
    launchOptions: {executablePath: process.env.DDB_CHROMIUM_PATH || undefined},
    viewport: {width: 1420, height: 900},
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node tests/browser/serve.cjs',
    url: baseURL + '/editor.html',
    timeout: 10000,
  },
});

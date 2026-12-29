// Browser checks on the three engines teachers and students use: Chrome (Android), Safari (iPhone) and Firefox.
const { defineConfig, devices } = require('@playwright/test');
module.exports = defineConfig({
  testDir: 'tests/browser',
  timeout: 60000,
  retries: 0,          // a check that only passes on a second try hides a real problem
  reporter: [['list'], ['html', { open: 'never' }]],
  use: { baseURL: 'http://127.0.0.1:4173/insinya/' },
  webServer: { command: 'node tests/serve.js', url: 'http://127.0.0.1:4173/insinya/', reuseExistingServer: true },
  projects: [
    { name: 'chrome-computer', use: { ...devices['Desktop Chrome'] } },
    { name: 'chrome-android', use: { ...devices['Pixel 7'] } },
    { name: 'safari-iphone', use: { ...devices['iPhone 13'] } },
    { name: 'safari-mac', use: { ...devices['Desktop Safari'] } },
    { name: 'firefox', use: { ...devices['Desktop Firefox'] } }
  ]
});

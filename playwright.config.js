// @ts-check
const { defineConfig } = require('@playwright/test');

const PORT = Number(process.env.PORT) || 4173;
const isCI = Boolean(process.env.CI);

module.exports = defineConfig({
  testDir: './tests',
  timeout: 30_000,
  expect: { timeout: 6_000 },
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI
    ? [['github'], ['list'], ['html', { open: 'never' }]]
    : [['list'], ['html', { open: 'never' }]],

  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    viewport: { width: 1440, height: 900 },
    locale: 'zh-CN',
    acceptDownloads: true,
    // 本地想复用系统里的 Chrome，可设 PW_CHANNEL=chrome，就不必执行 playwright install。
    // CI 不设该变量，自动使用 npx playwright install 安装的 chromium。
    channel: process.env.PW_CHANNEL || undefined,
    // 仅在 CI 的首次重试时录制 trace（本地不录制：部分 Windows 环境下录制会拖慢浏览器关闭）
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    launchOptions: {
      // 无头环境下让 Web Audio 无需“真实手势”即可启动
      args: ['--autoplay-policy=no-user-gesture-required'],
    },
  },

  webServer: {
    command: 'node tests/static-server.js',
    url: `http://127.0.0.1:${PORT}/`,
    reuseExistingServer: !isCI,
    timeout: 15_000,
  },
});

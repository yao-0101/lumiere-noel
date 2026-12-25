// @ts-check
// 公共测试夹具：统一的打开页面流程、错误收集与常用断言辅助。
const { test: base, expect } = require('@playwright/test');

// 外部字体在离线 / 网络受限环境加载失败时，浏览器会往 console 写一条 error。
// 它不是站点本身的缺陷，收集错误时过滤掉，避免测试受网络波动影响。
const FONT_NOISE = /fonts\.(googleapis|gstatic)\.com|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|Failed to load resource/i;

const test = base.extend({
  page: async ({ page }, use) => {
    /** @type {string[]} */
    const errors = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error' && !FONT_NOISE.test(message.text())) {
        errors.push(`console.error: ${message.text()}`);
      }
    });
    // 把收集到的错误挂到 page 上，用例结束时由断言读取
    page.__errors = errors;

    await page.goto('/', { waitUntil: 'domcontentloaded' });
    // 等字体就绪（最多 4 秒），再留一点时间给入场动画落位
    await page.evaluate(() => Promise.race([
      document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve(),
      new Promise((resolve) => setTimeout(resolve, 4000)),
    ]));
    await use(page);
  },
});

/**
 * 断言页面没有横向溢出。
 * @param {import('@playwright/test').Page} page
 */
async function expectNoHorizontalOverflow(page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(metrics.scrollWidth, `scrollWidth ${metrics.scrollWidth} 不应大于 clientWidth ${metrics.clientWidth}`)
    .toBeLessThanOrEqual(metrics.clientWidth);
}

/**
 * 平滑滚动到某个区块并留出动画时间。
 * @param {import('@playwright/test').Page} page
 * @param {string} selector
 */
async function scrollToSection(page, selector) {
  await page.locator(selector).scrollIntoViewIfNeeded();
  await page.waitForTimeout(450);
}

module.exports = { test, expect, expectNoHorizontalOverflow, scrollToSection };

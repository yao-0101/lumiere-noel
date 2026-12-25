// @ts-check
const { test, expect, scrollToSection } = require('./fixtures');

test.describe('本地记忆 · 刷新不丢心意', () => {
  test('愿望树刷新后保留，重置后一并清空', async ({ page }) => {
    await scrollToSection(page, '#tree');
    await page.locator('.wish-chip[data-wish="peace"]').click();
    await page.locator('.wish-chip[data-wish="luck"]').click();
    await expect(page.locator('#wishCount')).toHaveText('2');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#wishCount')).toHaveText('2');
    await expect(page.locator('#wishOrnaments > g')).toHaveCount(2);
    await expect(page.locator('.wish-chip[data-wish="peace"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.wish-chip[data-wish="luck"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#wishReset')).toBeVisible();
    await expect(page.locator('#toast')).toHaveText('已把上次的愿望接回树上了。');
    // 恢复时不重放庆祝彩纸
    await expect(page.locator('.confetti-bit')).toHaveCount(0);

    await scrollToSection(page, '#tree');
    await page.locator('#wishReset').click();
    await expect(page.locator('#wishCount')).toHaveText('0');

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#wishCount')).toHaveText('0');
    await expect(page.locator('#wishOrnaments > g')).toHaveCount(0);
    await expect(page.locator('#wishReset')).toBeHidden();
  });

  test('贺卡草稿与底色刷新后保留，且不会恢复成已盖章', async ({ page }) => {
    await scrollToSection(page, '#card');
    await page.locator('#toInput').fill('小满');
    await page.locator('#fromInput').fill('阿柚');
    await page.locator('#messageInput').fill('圣诞快乐，记得吃苹果。');
    await page.locator('.theme-option[data-theme="berry"]').click();
    await expect(page.locator('#greetingCard')).toHaveClass(/theme-berry/);
    await page.locator('#sealBtn').click();
    await expect(page.locator('#greetingCard')).toHaveClass(/is-sealed/);

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('#greetingCard')).toHaveClass(/theme-berry/);
    await expect(page.locator('#greetingCard')).not.toHaveClass(/is-sealed/);
    await expect(page.locator('#toInput')).toHaveValue('小满');
    await expect(page.locator('#fromInput')).toHaveValue('阿柚');
    await expect(page.locator('#messageInput')).toHaveValue('圣诞快乐，记得吃苹果。');
    await expect(page.locator('#cardTo')).toHaveText('小满');
    await expect(page.locator('#cardMessage')).toHaveText('圣诞快乐，记得吃苹果。');
    await expect(page.locator('.theme-option[data-theme="berry"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#msgCount')).toHaveText('11 / 64');
    await expect(page.locator('#toast')).not.toHaveClass(/is-visible/);
  });

  test('「换一句」按钮在预设祝福之间循环，并同步预览与字数', async ({ page }) => {
    await scrollToSection(page, '#card');
    const message = page.locator('#messageInput');
    const first = await message.inputValue();

    await page.locator('#presetBtn').click();
    const second = await message.inputValue();
    expect(second).not.toBe(first);
    await expect(page.locator('#cardMessage')).toHaveText(second);
    await expect(page.locator('#msgCount')).toHaveText(`${second.length} / 64`);
    await expect(page.locator('#cardMessage')).not.toHaveClass(/is-empty/);

    // 再点 4 次走完一轮，回到最初那一句
    for (let i = 0; i < 4; i += 1) {
      await page.locator('#presetBtn').click();
    }
    await expect(message).toHaveValue(first);
    await expect(page.locator('#cardMessage')).toHaveText(first);
  });
});

test.describe('分享 · 桌面端', () => {
  test('点击分享：复制当前页面链接并给出提示', async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          writeText: async (text) => {
            window.__copiedText = text;
          },
        },
      });
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await scrollToSection(page, '#about');
    await expect(page.locator('#shareLabel')).toHaveText('复制页面链接');

    await page.locator('#shareBtn').click();
    await expect(page.locator('#toast')).toHaveText('链接已复制，去分享这束微光吧。');
    expect(await page.evaluate(() => window.__copiedText)).toBe(page.url());
  });
});

test.describe('分享 · 移动端', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('触屏设备优先唤起系统分享面板', async ({ page }) => {
    await page.addInitScript(() => {
      window.__sharedPayload = null;
      Object.defineProperty(navigator, 'share', {
        configurable: true,
        value: async (payload) => {
          window.__sharedPayload = payload;
        },
      });
    });
    await page.goto('/', { waitUntil: 'domcontentloaded' });

    await expect(page.locator('#shareLabel')).toHaveText('分享这束微光');
    await page.locator('#shareBtn').scrollIntoViewIfNeeded();
    await page.locator('#shareBtn').tap();

    await expect.poll(() => page.evaluate(() => window.__sharedPayload && window.__sharedPayload.url)).toBe(page.url());
    const payload = await page.evaluate(() => window.__sharedPayload);
    expect(payload.title).toContain('微光圣诞夜');
    await expect(page.locator('#toast')).toHaveText('谢谢你把这一束微光分享出去。');
  });
});

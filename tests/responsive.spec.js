// @ts-check
const { test, expect, expectNoHorizontalOverflow, scrollToSection } = require('./fixtures');

const VIEWPORTS = [
  { name: '小屏手机 · 360 × 780', width: 360, height: 780 },
  { name: '手机 · 390 × 844', width: 390, height: 844 },
  { name: '平板 · 820 × 1180', width: 820, height: 1180 },
  { name: '笔记本 · 1280 × 800', width: 1280, height: 800 },
  { name: '桌面 · 1440 × 900', width: 1440, height: 900 },
  { name: '宽屏 · 1920 × 1080', width: 1920, height: 1080 },
];

test.describe('响应式 · 无横向溢出', () => {
  for (const viewport of VIEWPORTS) {
    test(`${viewport.name}`, async ({ page }) => {
      await page.setViewportSize({ width: viewport.width, height: viewport.height });
      await page.waitForTimeout(350);
      await expectNoHorizontalOverflow(page);

      // 滚动到底部，确认长内容也不会把页面撑宽
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
      await page.waitForTimeout(350);
      await expectNoHorizontalOverflow(page);
    });
  }
});

test.describe('移动端 · 导航与触控', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('汉堡菜单：打开、焦点进入菜单、Esc 关闭并归还焦点', async ({ page }) => {
    const menuBtn = page.locator('#menuBtn');
    const menu = page.locator('#mobileMenu');

    await expect(menuBtn).toBeVisible();
    await expect(menu).toBeHidden();

    await menuBtn.click();
    await expect(menu).toBeVisible();
    await expect(menu).toHaveClass(/is-open/);
    await expect(menuBtn).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => page.evaluate(() => {
      const active = document.activeElement;
      return Boolean(active && active.closest('#mobileMenu'));
    })).toBe(true);

    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(menuBtn).toHaveAttribute('aria-expanded', 'false');
    await expect(menuBtn).toBeFocused();
  });

  test('关闭按钮与菜单内链接都会收起菜单', async ({ page }) => {
    await page.locator('#menuBtn').click();
    await expect(page.locator('#mobileMenu')).toBeVisible();
    await page.locator('#menuClose').click();
    await expect(page.locator('#mobileMenu')).toBeHidden();

    await page.locator('#menuBtn').click();
    await page.locator('#mobileMenu .mobile-link[href="#tree"]').click();
    await expect(page.locator('#mobileMenu')).toBeHidden();
    await expect(page.locator('#tree')).toBeInViewport({ ratio: 0.2 });
  });

  test('触控可以挂上愿望并点亮水晶球', async ({ page }) => {
    await page.locator('#globe').tap();
    await expect(page.locator('#globe')).toHaveClass(/is-lit/);

    await scrollToSection(page, '#tree');
    await page.locator('.wish-chip[data-wish="wealth"]').tap();
    await expect(page.locator('#wishCount')).toHaveText('1');
    await expect(page.locator('.wish-chip[data-wish="wealth"]')).toHaveAttribute('aria-pressed', 'true');
    expect(page.__errors).toEqual([]);
  });
});

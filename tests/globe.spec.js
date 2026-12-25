// @ts-check
const { test, expect } = require('./fixtures');

test.describe('01 · 水晶球点亮', () => {
  test('点击水晶球点亮，再点一次复原', async ({ page }) => {
    const globe = page.locator('#globe');
    const caption = page.locator('#globeCaption');

    await expect(globe).toHaveAttribute('aria-pressed', 'false');
    await expect(caption).toHaveText('轻点水晶球，点亮今晚第一束光');

    await globe.click();
    await expect(globe).toHaveClass(/is-lit/);
    await expect(globe).toHaveAttribute('aria-pressed', 'true');
    await expect(caption).toHaveText('圣诞快乐 · 今晚的星星为你亮着');

    // 等“摇动”动画冷却后再点，灯会熄灭
    await page.waitForTimeout(900);
    await globe.click();
    await expect(globe).not.toHaveClass(/is-lit/, { timeout: 2_000 });
    await expect(globe).toHaveAttribute('aria-pressed', 'false');
    await expect(caption).toHaveText('轻点水晶球，点亮今晚第一束光');
  });

  test('「摇一摇水晶球」按钮与球体联动', async ({ page }) => {
    await page.locator('#heroShakeBtn').click();
    await expect(page.locator('#globe')).toHaveClass(/is-lit/);
    await expect(page.locator('#globeCaption')).toHaveText('圣诞快乐 · 今晚的星星为你亮着');
  });

  test('键盘可操作：聚焦水晶球后按 Enter 即可点亮', async ({ page }) => {
    await page.locator('#globe').focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('#globe')).toHaveClass(/is-lit/);
  });

  test('开启 prefers-reduced-motion 后仍可点亮，且不报错', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#globe').click();
    await expect(page.locator('#globe')).toHaveClass(/is-lit/);
    await expect(page.locator('#globe')).toHaveAttribute('aria-pressed', 'true');
    expect(page.__errors).toEqual([]);
  });
});

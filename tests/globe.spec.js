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

  test('指针移动时水晶球产生轻微视差，移出后回正', async ({ page }) => {
    const stage = page.locator('#globeStage');
    const hero = page.locator('#hero');
    const box = await hero.boundingBox();
    const before = await stage.evaluate((el) => getComputedStyle(el).transform);

    await page.mouse.move(box.x + box.width * 0.85, box.y + box.height * 0.25);
    await expect.poll(() => page.evaluate(() => {
      return parseFloat(document.querySelector('#hero').style.getPropertyValue('--tilt-x') || '0');
    })).toBeGreaterThan(0.3);
    // transform 带 0.5s 过渡，指针触发后需等计算值真正离开初始矩阵，不能立刻读取
    await expect.poll(
      () => stage.evaluate((el) => getComputedStyle(el).transform),
      { timeout: 4_000, message: '水晶球舞台应随指针产生偏转' },
    ).not.toBe(before);

    // 指针移到导航栏（hero 之外），舞台回正
    await page.mouse.move(12, 12);
    await expect.poll(() => page.evaluate(() => {
      return document.querySelector('#hero').style.getPropertyValue('--tilt-x');
    })).toBe('0');
    await expect.poll(() => stage.evaluate((el) => getComputedStyle(el).transform)).toBe(before);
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

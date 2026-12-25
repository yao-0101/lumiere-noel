// @ts-check
const { test, expect, scrollToSection } = require('./fixtures');

test.describe('04 · 壁炉电台', () => {
  test.beforeEach(async ({ page }) => {
    await scrollToSection(page, '#fireside');
  });

  test('初始为安静状态，三层默认全部开启', async ({ page }) => {
    await expect(page.locator('#soundConsole')).not.toHaveClass(/is-playing/);
    await expect(page.locator('#playBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#consoleTitle')).toHaveText('炉火、风雪与八音盒');
    await expect(page.locator('.layer[aria-pressed="true"]')).toHaveCount(3);
    await expect(page.locator('#volumeText')).toHaveText('55%');
  });

  test('播放后逐层关闭：标题随之变化，全部关闭时自动暂停', async ({ page }) => {
    await page.locator('#playBtn').click();

    await expect(page.locator('#soundConsole')).toHaveClass(/is-playing/);
    await expect(page.locator('#hearth')).toHaveClass(/is-playing/);
    await expect(page.locator('#playBtn')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#playBtn')).toHaveAttribute('aria-label', '暂停壁炉的声音');

    await page.locator('.layer[data-layer="fire"]').click();
    await expect(page.locator('.layer[data-layer="fire"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#consoleTitle')).toHaveText('风雪、八音盒');

    await page.locator('.layer[data-layer="wind"]').click();
    await expect(page.locator('#consoleTitle')).toHaveText('八音盒');

    await page.locator('.layer[data-layer="music"]').click();
    await expect(page.locator('#soundConsole')).not.toHaveClass(/is-playing/);
    await expect(page.locator('#hearth')).not.toHaveClass(/is-playing/);
    await expect(page.locator('#playBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#consoleTitle')).toHaveText('一片安静的雪夜');
    await expect(page.locator('#toast')).toHaveText('声音都关掉了，先让今晚安静一会儿。');
  });

  test('三层都关闭后点击播放：不会播放，并温柔提示', async ({ page }) => {
    for (const layer of ['fire', 'wind', 'music']) {
      await page.locator(`.layer[data-layer="${layer}"]`).click();
    }
    await expect(page.locator('#consoleTitle')).toHaveText('一片安静的雪夜');

    await page.locator('#playBtn').click();
    await expect(page.locator('#soundConsole')).not.toHaveClass(/is-playing/);
    await expect(page.locator('#toast')).toHaveText('至少留一种声音陪着今晚吧。');
  });

  test('保留一层即可继续播放，并可随时暂停', async ({ page }) => {
    await page.locator('#playBtn').click();
    await page.locator('.layer[data-layer="fire"]').click();
    await page.locator('.layer[data-layer="wind"]').click();
    await expect(page.locator('#consoleTitle')).toHaveText('八音盒');
    await expect(page.locator('#soundConsole')).toHaveClass(/is-playing/);

    await page.locator('#playBtn').click();
    await expect(page.locator('#soundConsole')).not.toHaveClass(/is-playing/);
    await expect(page.locator('#playBtn')).toHaveAttribute('aria-label', '播放壁炉的声音');
    expect(page.__errors).toEqual([]);
  });

  test('音量滑块同步读数、进度填充与无障碍文本', async ({ page }) => {
    const slider = page.locator('#volumeSlider');
    await slider.fill('35');

    await expect(page.locator('#volumeText')).toHaveText('35%');
    await expect(slider).toHaveAttribute('aria-valuetext', '音量 35%');
    const fill = await slider.evaluate((el) => el.style.getPropertyValue('--fill'));
    expect(fill.trim()).toBe('35%');
  });
});

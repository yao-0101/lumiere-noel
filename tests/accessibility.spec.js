// @ts-check
const { test, expect } = require('./fixtures');

test.describe('无障碍基础', () => {
  test('文档语义：语言、唯一 h1、地标与跳转链接', async ({ page }) => {
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN');
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.getByRole('banner')).toBeVisible();
    await expect(page.getByRole('main')).toBeVisible();
    await expect(page.getByRole('contentinfo')).toBeVisible();
    await expect(page.locator('.skip-link')).toHaveAttribute('href', '#main');
  });

  test('按 Tab 时第一个焦点是「跳到主要内容」', async ({ page }) => {
    await page.keyboard.press('Tab');
    await expect(page.locator('.skip-link')).toBeFocused();
  });

  test('所有按钮与链接都有可访问名称', async ({ page }) => {
    const nameless = await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll('button, a[href]'));
      return nodes
        .filter((el) => !el.closest('[hidden]') && el.getAttribute('aria-hidden') !== 'true')
        .filter((el) => {
          const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
          const label = el.getAttribute('aria-label') || el.getAttribute('title') || '';
          return !text && !label;
        })
        .map((el) => el.outerHTML.slice(0, 100));
    });
    expect(nameless).toEqual([]);
  });

  test('表单控件都能通过标签找到', async ({ page }) => {
    await expect(page.getByLabel('写给谁')).toHaveCount(1);
    await expect(page.getByLabel('署名')).toHaveCount(1);
    await expect(page.getByLabel('写一句祝福')).toHaveCount(1);
    await expect(page.getByLabel('音量')).toHaveCount(1);
  });

  test('切换类控件都带有 aria-pressed 状态', async ({ page }) => {
    await expect(page.locator('#globe')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#sealBtn')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.wish-chip[aria-pressed]')).toHaveCount(5);
    await expect(page.locator('.theme-option[aria-pressed]')).toHaveCount(3);
    await expect(page.locator('.layer[aria-pressed]')).toHaveCount(3);
    await expect(page.locator('#playBtn')).toHaveAttribute('aria-pressed', 'false');
  });

  test('动态状态通过实时区域播报', async ({ page }) => {
    await expect(page.locator('#wishStatus')).toHaveAttribute('aria-live', 'polite');
    await expect(page.locator('#wishProgress')).toHaveAttribute('role', 'progressbar');
    await expect(page.locator('#toast')).toHaveAttribute('role', 'status');
    await expect(page.locator('#toast')).toHaveAttribute('aria-live', 'polite');
  });
});

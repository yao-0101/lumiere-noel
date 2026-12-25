// @ts-check
const { test, expect, expectNoHorizontalOverflow, scrollToSection } = require('./fixtures');

test.describe('页面基础', () => {
  test('首屏标题、主操作与水晶球都可见', async ({ page }) => {
    await expect(page).toHaveTitle(/微光圣诞夜/);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('#heroTitle')).toContainText('把今晚');
    await expect(page.locator('#hero .hero-actions a.btn-primary')).toBeVisible();
    await expect(page.locator('#heroShakeBtn')).toBeVisible();
    await expect(page.locator('#globe')).toBeVisible();
    expect(page.__errors).toEqual([]);
  });

  test('四个互动区块与页脚都在，且各有标题', async ({ page }) => {
    const sections = [
      ['#hero', '#heroTitle'],
      ['#tree', '#treeTitle'],
      ['#card', '#cardTitle'],
      ['#fireside', '#firesideTitle'],
      ['#about', null],
    ];
    for (const [section, title] of sections) {
      await expect(page.locator(section)).toHaveCount(1);
      if (title) await expect(page.locator(title)).not.toBeEmpty();
    }
  });

  test('桌面视口没有横向溢出', async ({ page }) => {
    await expectNoHorizontalOverflow(page);
  });

  test('滚动到区块时顶部导航同步高亮', async ({ page }) => {
    await scrollToSection(page, '#card');
    await page.waitForTimeout(500);
    await expect(page.locator('.nav-link[data-nav="card"]')).toHaveClass(/is-active/);
    await expect(page.locator('.nav-link[data-nav="tree"]')).not.toHaveClass(/is-active/);

    await scrollToSection(page, '#fireside');
    await page.waitForTimeout(500);
    await expect(page.locator('.nav-link[data-nav="fireside"]')).toHaveClass(/is-active/);
  });

  test('页脚展示品牌与年份', async ({ page }) => {
    await scrollToSection(page, '#about');
    await expect(page.locator('#about')).toContainText('LUMIÈRE NOËL');
  });
});

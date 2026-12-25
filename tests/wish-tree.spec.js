// @ts-check
const { test, expect, scrollToSection } = require('./fixtures');

const ALL_WISHES = ['peace', 'health', 'wealth', 'courage', 'luck'];

test.describe('02 · 愿望树', () => {
  test.beforeEach(async ({ page }) => {
    await scrollToSection(page, '#tree');
  });

  test('初始是一棵空树', async ({ page }) => {
    await expect(page.locator('#wishCount')).toHaveText('0');
    await expect(page.locator('#treeStage')).not.toHaveClass(/is-complete/);
    await expect(page.locator('#wishOrnaments > g')).toHaveCount(0);
    await expect(page.locator('#wishStatus')).toHaveText('每挂上一个愿望，树就会亮一点。');
    await expect(page.locator('.wish-chip[aria-pressed="true"]')).toHaveCount(0);
    await expect(page.locator('#wishReset')).toBeHidden();
    await expect(page.locator('#wishAll')).toBeVisible();
  });

  test('五个愿望文案与彩球颜色一一对应且互不重复', async ({ page }) => {
    const chips = page.locator('.wish-chip');
    await expect(chips).toHaveCount(5);
    await expect(chips.locator('span:nth-child(2)')).toHaveText(['平安', '健康', '财富', '勇气', '好运']);

    const dots = await chips.evaluateAll((els) => els.map((el) => getComputedStyle(el.querySelector('.wish-dot')).getPropertyValue('--dot').trim()));
    expect(dots).toEqual(['#D85043', '#4FA878', '#E6B34A', '#4F86C8', '#E68CA6']);
    expect(new Set(dots).size).toBe(5);

    for (const id of ALL_WISHES) {
      await page.locator(`.wish-chip[data-wish="${id}"]`).click();
    }
    const ornaments = await page.locator('#wishOrnaments > g').evaluateAll((els) => els.map((el) => el.querySelector('circle').getAttribute('fill')));
    expect(ornaments.slice().sort()).toEqual(dots.slice().sort());
  });

  test('挂上一个愿望：计数、进度、挂饰与状态文案同步', async ({ page }) => {
    await page.locator('.wish-chip[data-wish="peace"]').click();

    await expect(page.locator('#wishCount')).toHaveText('1');
    await expect(page.locator('#wishProgress')).toHaveAttribute('aria-valuenow', '1');
    await expect(page.locator('.wish-chip[data-wish="peace"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#wishOrnaments > g')).toHaveCount(1);
    await expect(page.locator('#treeStage')).toHaveAttribute('style', /--lit:\s*0\.20/);
    await expect(page.locator('#wishStatus')).toHaveText('已挂上 1 个愿望，再选 4 个，树梢的星星就会亮起来。');
    await expect(page.locator('#wishReset')).toBeVisible();
  });

  test('再点一次已选中的愿望可以取下', async ({ page }) => {
    const peace = page.locator('.wish-chip[data-wish="peace"]');
    await peace.click();
    await expect(page.locator('#wishCount')).toHaveText('1');

    await peace.click();
    await expect(page.locator('#wishCount')).toHaveText('0');
    await expect(peace).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#wishOrnaments > g')).toHaveCount(0);
    await expect(page.locator('#wishReset')).toBeHidden();
  });

  test('逐一点亮五个愿望：星星亮起并撒下彩纸', async ({ page }) => {
    for (const id of ALL_WISHES) {
      await page.locator(`.wish-chip[data-wish="${id}"]`).click();
    }

    await expect(page.locator('#wishCount')).toHaveText('5');
    await expect(page.locator('#wishProgress')).toHaveAttribute('aria-valuenow', '5');
    await expect(page.locator('#treeStage')).toHaveClass(/is-complete/);
    await expect(page.locator('#wishOrnaments > g')).toHaveCount(5);
    await expect(page.locator('#wishStatus')).toHaveText('愿望已满，圣诞快乐，愿你被温柔的微光围绕。');
    await expect(page.locator('#wishAll')).toBeHidden();
    await expect(page.locator('#wishReset')).toBeVisible();
    // 庆祝彩纸
    await expect(page.locator('.confetti-bit').first()).toBeAttached();
    expect(await page.locator('.confetti-bit').count()).toBeGreaterThan(10);
    expect(page.__errors).toEqual([]);
  });

  test('「全部挂上」一键挂满，「重新挂」恢复空树', async ({ page }) => {
    await page.locator('#wishAll').click();
    await expect(page.locator('#wishCount')).toHaveText('5', { timeout: 8_000 });
    await expect(page.locator('#treeStage')).toHaveClass(/is-complete/);

    await page.locator('#wishReset').click();
    await expect(page.locator('#wishCount')).toHaveText('0');
    await expect(page.locator('#treeStage')).not.toHaveClass(/is-complete/);
    await expect(page.locator('#wishOrnaments > g')).toHaveCount(0);
    await expect(page.locator('#wishAll')).toBeVisible();
    await expect(page.locator('#wishReset')).toBeHidden();
    await expect(page.locator('#wishStatus')).toHaveText('每挂上一个愿望，树就会亮一点。');
  });
});

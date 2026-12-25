// @ts-check
const fs = require('fs');
const { test, expect, scrollToSection } = require('./fixtures');

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test.describe('03 · 圣诞贺卡', () => {
  test.beforeEach(async ({ page }) => {
    await scrollToSection(page, '#card');
  });

  test('输入内容实时同步到贺卡预览', async ({ page }) => {
    const message = '愿你的冬天不缺暖阳，平安夜有苹果，圣诞有糖，往后的日子有光。';

    await expect(page.locator('#greetingCard')).toHaveClass(/theme-pine/);
    await page.locator('#toInput').fill('小满');
    await page.locator('#fromInput').fill('阿柚');
    await page.locator('#messageInput').fill(message);

    await expect(page.locator('#cardTo')).toHaveText('小满');
    await expect(page.locator('#cardFrom')).toHaveText('阿柚');
    await expect(page.locator('#cardMessage')).toHaveText(message);
    await expect(page.locator('#cardMessage')).not.toHaveClass(/is-empty/);
    await expect(page.locator('#msgCount')).toHaveText(`${message.length} / 64`);
  });

  test('祝福语清空时预览显示占位文案', async ({ page }) => {
    await page.locator('#messageInput').fill('');
    await expect(page.locator('#cardMessage')).toHaveText('在这里写下你的圣诞祝福…');
    await expect(page.locator('#cardMessage')).toHaveClass(/is-empty/);
    await expect(page.locator('#msgCount')).toHaveText('0 / 64');
  });

  test('三套底色可以切换，且同时只有一套被选中', async ({ page }) => {
    const card = page.locator('#greetingCard');

    await page.locator('.theme-option[data-theme="snow"]').click();
    await expect(card).toHaveClass(/theme-snow/);
    await expect(card).not.toHaveClass(/theme-pine/);
    await expect(page.locator('.theme-option[data-theme="snow"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.theme-option[data-theme="pine"]')).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('.theme-option[aria-pressed="true"]')).toHaveCount(1);

    await page.locator('.theme-option[data-theme="berry"]').click();
    await expect(card).toHaveClass(/theme-berry/);
    await expect(card).not.toHaveClass(/theme-snow/);
    await expect(page.locator('.theme-option[data-theme="berry"]')).toHaveAttribute('aria-pressed', 'true');
  });

  test('没写祝福语时不能盖章：聚焦输入框并弹出提示', async ({ page }) => {
    await page.locator('#messageInput').fill('');
    await page.locator('#sealBtn').click();

    await expect(page.locator('#greetingCard')).not.toHaveClass(/is-sealed/);
    await expect(page.locator('#messageInput')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#messageInput')).toBeFocused();
    await expect(page.locator('#toast')).toHaveClass(/is-visible/);
    await expect(page.locator('#toast')).toHaveText('先写一句祝福吧，哪怕只有四个字。');
  });

  test('盖章封存；再次修改内容会自动解封', async ({ page }) => {
    const card = page.locator('#greetingCard');
    const sealBtn = page.locator('#sealBtn');

    await sealBtn.click();
    await expect(card).toHaveClass(/is-sealed/);
    await expect(sealBtn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#sealBtnLabel')).toHaveText('火漆印已盖好');
    await expect(page.locator('#toast')).toContainText('火漆印已盖好');

    // 改一个字，封蜡揭开
    await page.locator('#toInput').fill('小满同学');
    await expect(card).not.toHaveClass(/is-sealed/);
    await expect(sealBtn).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#sealBtnLabel')).toHaveText('盖上火漆印');

    // 也可以再盖一次
    await sealBtn.click();
    await expect(card).toHaveClass(/is-sealed/);
  });

  test('导出贺卡：文件名带主题与收件人，图片为 1200×900 的 PNG', async ({ page }) => {
    await page.locator('#toInput').fill('小满同学');
    await page.locator('.theme-option[data-theme="berry"]').click();
    await page.waitForTimeout(300);

    const downloadPromise = page.waitForEvent('download', { timeout: 20_000 });
    await page.locator('#saveCardBtn').click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toBe('微光圣诞贺卡-烛光红-给小满同学.png');
    const filePath = await download.path();
    expect(filePath).toBeTruthy();
    const buffer = fs.readFileSync(filePath);

    // PNG 文件签名
    expect(buffer.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true);
    // IHDR 里的宽高：1200 × 900
    expect(buffer.readUInt32BE(16)).toBe(1200);
    expect(buffer.readUInt32BE(20)).toBe(900);
    expect(buffer.length).toBeGreaterThan(50_000);

    await expect(page.locator('#saveCardLabel')).toHaveText('保存这张贺卡');
    await expect(page.locator('#toast')).toContainText('贺卡已保存');
    expect(page.__errors).toEqual([]);
  });
});

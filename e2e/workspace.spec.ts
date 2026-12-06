import { expect, test } from '@playwright/test';

test('a filtered account view survives reload and browser Back', async ({ page }) => {
  await page.goto('/dashboard');
  const search = page.getByRole('searchbox', { name: 'Search my accounts' });
  await search.fill('Maritime');
  await expect(page).toHaveURL(/q=Maritime/);
  const account = page.getByRole('table', { name: 'My accounts' }).getByRole('link', { name: 'Maritime Logistics Corp', exact: true });
  await expect(account).toBeVisible();
  await page.reload();
  await expect(search).toHaveValue('Maritime');
  await account.click();
  await expect(page.getByRole('heading', { name: 'Maritime Logistics Corp', exact: true })).toBeVisible();
  await page.goBack();
  await expect(search).toHaveValue('Maritime');
});

test('viewer role guards a direct editor URL', async ({ page }) => {
  await page.goto('/dashboard');
  const profile = page.getByRole('button', { name: /profile and demo role/i });
  const viewer = page.getByRole('radio', { name: 'Viewer' });
  await profile.click();
  await viewer.check();
  await expect(viewer).toBeChecked();
  await viewer.press('Escape');
  await expect(profile).toBeFocused();
  await page.goto('/accounts/maritime/policies/new');
  await expect(page).toHaveURL(/\/accounts\/maritime$/);
  await expect(page.getByRole('heading', { name: 'Maritime Logistics Corp' })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});

for (const viewport of [{ name: 'desktop', width: 1920, height: 1384 }, { name: 'tablet', width: 820, height: 1180 }, { name: 'phone', width: 390, height: 844 }]) {
  test('reference captures on ' + viewport.name, async ({ page }, testInfo) => {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    const hasPlatformBaseline = process.platform === 'win32' || process.platform === 'linux';
    if (!hasPlatformBaseline) {
      testInfo.annotations.push({ type: 'visual review', description: 'Full-page baselines are available for Windows and Linux.' });
    }
    for (const [screen, path] of [['dashboard', '/dashboard'], ['account', '/accounts/maritime']]) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: screen === 'dashboard' ? 'My accounts' : 'Communication', exact: true })).toBeAttached();
      await expect(page.getByText('Maritime Logistics Corp', { exact: true }).first()).toBeVisible();
      if (screen === 'dashboard') {
        await expect(page.getByRole('table', { name: 'My accounts' }).getByRole('link', { name: 'Maritime Logistics Corp', exact: true })).toBeVisible();
        await expect(page.getByRole('tab', { name: 'Assigned to me (12)', exact: true })).toBeVisible();
      } else {
        await expect(page.getByRole('link', { name: 'Edit Marine Cargo policy' })).toBeVisible();
      }
      await page.evaluate(() => document.fonts.ready);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width);
      const filename = screen + '-' + viewport.name + '.png';
      await page.screenshot({ path: testInfo.outputPath(filename), fullPage: true, animations: 'disabled' });
      if (hasPlatformBaseline) {
        await expect(page).toHaveScreenshot(filename, { fullPage: true, animations: 'disabled' });
      }
    }
  });
}

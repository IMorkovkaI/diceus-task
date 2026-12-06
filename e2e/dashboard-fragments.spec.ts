import { expect, test } from '@playwright/test';

test('mobile navigation reaches Dashboard sections after a delayed overview', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [label, fragment] of [['Goals & Rules', 'portfolio-goals'], ['Submissions', 'work-queue']]) {
    await page.goto('/accounts/maritime');
    await expect(page.getByRole('heading', { name: 'Maritime Logistics Corp', exact: true })).toBeVisible();
    let releaseOverview!: () => void;
    const gate = new Promise<void>(resolve => { releaseOverview = resolve; });
    await page.route('**/api/dashboard', async route => {
      await gate;
      await route.continue();
    }, { times: 1 });
    try {
      await page.getByRole('link', { name: label, exact: true }).click();
      await expect(page).toHaveURL(new RegExp('#' + fragment + '$'));
      await expect(page.getByText('Loading dashboard…')).toBeVisible();
      await page.evaluate(() => new Promise<void>(resolve => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      }));
    } finally { releaseOverview(); }

    const target = page.locator('#' + fragment);
    await expect(target).toBeVisible();
    await expect.poll(() => target.evaluate(el => Math.abs(el.getBoundingClientRect().top))).toBeLessThan(3);
  }
});

import AxeBuilder from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';

async function checkAccessibility(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22a', 'wcag22aa'])
    .analyze();
  const findings = violations.map(({ id, nodes }) => ({
    rule: id,
    elements: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
  }));
  expect(findings).toEqual([]);
}

for (const width of [1920, 390]) {
  test('Dashboard controls and new-account form are accessible at ' + width + ' px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/dashboard');
    await expect(page.getByRole('link', { name: 'Maritime Logistics Corp', exact: true }).last()).toBeVisible();
    await checkAccessibility(page);
    await page.getByRole('button', { name: '+ New', exact: true }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await checkAccessibility(page);
  });

  test('Account information and policy editor are accessible at ' + width + ' px', async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/accounts/maritime');
    await expect(page.getByRole('heading', { name: 'Maritime Logistics Corp' })).toBeVisible();
    await checkAccessibility(page);
    await page.getByRole('link', { name: 'Edit Marine Cargo policy' }).click();
    await expect(page.getByRole('dialog', { name: 'Edit policy' })).toBeVisible();
    await checkAccessibility(page);
  });
}

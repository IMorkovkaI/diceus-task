import { expect, Locator, test } from '@playwright/test';

// Left edges of visible header labels in the supplied 1920 px SVGs.
// Half the 16 px card gutter allows for the difference between glyph outlines
// in the references and the browser's text boxes.
async function checkHeaderPositions(table: Locator, positions: number[]) {
  const headers = table.getByRole('columnheader');
  for (const [index, referenceX] of positions.entries()) {
    const header = headers.nth(index);
    const actualX = await header.evaluate(cell => {
      const text = document.createRange();
      text.selectNodeContents(cell);
      return text.getBoundingClientRect().left;
    });
    expect(Math.abs(actualX - referenceX), await header.innerText()).toBeLessThanOrEqual(8);
  }
}

test('desktop table headers align with the original Dashboard and Account', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1384 });
  await page.goto('/dashboard');
  const accounts = page.getByRole('table', { name: 'My accounts' });
  await expect(accounts.getByRole('link', { name: 'Maritime Logistics Corp', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Assigned to me (12)', exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await checkHeaderPositions(page.getByRole('table', { name: 'Work items in the selected queue' }), [180, 389, 635, 853, 989]);
  await checkHeaderPositions(accounts, [197, 474, 657, 840, 948, 1023, 1139, 1231, 1333, 1460, 1541]);

  await page.goto('/accounts/maritime');
  const policies = page.getByRole('table', { name: 'Account policies and renewal totals' });
  await expect(policies.getByRole('link', { name: 'Edit Marine Cargo policy' })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await checkHeaderPositions(policies, [177, 393, 506, 631, 761, 895, 1040, 1193, 1325, 1469, 1582]);
});

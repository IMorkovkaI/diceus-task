import { expect, test } from '@playwright/test';

test('policy edits and replies survive reload in one reviewer’s browser', async ({ page, browser }) => {
  await page.goto('/accounts/maritime');
  const edit = page.getByRole('link', { name: 'Edit Marine Cargo policy' });
  await edit.click();
  const field = page.getByLabel('Renewal premium ($)', { exact: true });
  const original = await field.inputValue();
  const updated = String(Number(original) + 127);
  await field.fill(updated);
  await page.getByRole('button', { name: 'Save policy' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.reload();
  await edit.click();
  await expect(field).toHaveValue(updated);
  await page.getByRole('button', { name: 'Cancel' }).click();
  const reply = page.getByRole('button', { name: /^Reply to Policy Renewal/i }).first();
  await reply.click();
  await page.getByLabel('Your reply').fill('The updated renewal premium is ready for review.');
  await page.getByRole('button', { name: 'Send reply' }).click();
  await expect(page.getByRole('dialog')).toContainText('The updated renewal premium is ready for review.');
  await page.getByRole('button', { name: 'Close message' }).click();
  await page.reload();
  await page.getByRole('button', { name: /^Policy Renewal/i }).first().click();
  await expect(page.getByRole('dialog')).toContainText('The updated renewal premium is ready for review.');
  const otherReviewer = await browser.newContext();
  try {
    const other = await otherReviewer.newPage();
    await other.goto(new URL('/accounts/maritime', page.url()).href);
    await other.getByRole('link', { name: 'Edit Marine Cargo policy' }).click();
    await expect(other.getByLabel('Renewal premium ($)', { exact: true })).toHaveValue(original);
  } finally { await otherReviewer.close(); }
});

test('a failed save rolls back and Escape restores keyboard focus', async ({ page }) => {
  await page.goto('/accounts/maritime');
  const edit = page.getByRole('link', { name: 'Edit Marine Cargo policy' });
  await edit.focus();
  await page.keyboard.press('Enter');
  const premium = page.getByLabel('Renewal premium ($)', { exact: true });
  const original = await premium.inputValue();
  await page.route('**/api/accounts/maritime/policies/*', route =>
    route.request().method() === 'PATCH' ? route.fulfill({ status: 503, json: { message: 'Save failed' } }) : route.continue());
  await premium.fill(String(Number(original) + 251));
  await page.getByRole('button', { name: 'Save policy' }).click();
  await expect(page.getByRole('dialog')).toContainText('Your changes could not be saved');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(edit).toBeFocused();
  await edit.click();
  await expect(premium).toHaveValue(original);
});

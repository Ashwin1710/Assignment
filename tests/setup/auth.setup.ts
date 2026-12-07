import fs from 'fs';
import path from 'path';
import { test as setup, expect } from '../../fixtures/test';
import { AUTH_STATE_PATH, testConfig } from '../../config/testConfig';

setup('authenticate standard user and persist storageState', async ({ page, loginPage }) => {
  fs.mkdirSync(path.dirname(AUTH_STATE_PATH), { recursive: true });

  await loginPage.open();
  await loginPage.login(testConfig.credentials.standardUser, testConfig.credentials.password);

  await expect(page).toHaveURL(/\/inventory\.html$/);
  await expect(page.locator('[data-test="inventory-list"]')).toBeVisible();

  await page.context().storageState({ path: AUTH_STATE_PATH });
});

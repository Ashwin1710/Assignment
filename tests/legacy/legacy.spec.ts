import { expect, test } from '@playwright/test';
import { testConfig } from '../../config/testConfig';
import { parseToCents } from '../../utils/priceUtils';

async function loginAs(
  page: import('@playwright/test').Page,
  username: string,
  password: string,
): Promise<void> {
  await page.goto('/');
  await page.locator('[data-test="username"]').fill(username);
  await page.locator('[data-test="password"]').fill(password);
  await page.locator('[data-test="login-button"]').click();
  await expect(page).toHaveURL(/\/inventory\.html$/);
}

test.describe('legacy suite (fixed)', () => {
  /*
   * 1. "login works"
   * What was wrong: `page.fill` calls were not awaited (racing against clicking Login),
   * and a hard `waitForTimeout(3000)` + non-retrying `isVisible()` failed on slow connections.
   * Fix: Await all input actions, remove the fixed sleep, and use web-first assertions that auto-wait.
   */
  test('login works', async ({ page }) => {
    await loginAs(page, testConfig.credentials.standardUser, testConfig.credentials.password);
    await expect(page.locator('[data-test="title"]')).toHaveText('Products');
  });

  /*
   * 2. "add item to cart"
   * What was wrong: It mutated a shared module-level `cartCount` variable (causing order-dependent
   * failures when other tests set `cartCount = 2`), used a positional XPath, and read `textContent()`
   * without auto-waiting.
   * Fix: Removed shared state, switched to a stable `data-test` locator, and used `toHaveText('1')`.
   */
  test('add item to cart', async ({ page }) => {
    await loginAs(page, testConfig.credentials.standardUser, testConfig.credentials.password);

    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await expect(page.locator('[data-test="shopping-cart-badge"]')).toHaveText('1');
  });

  /*
   * 3. "cart has two items"
   * What was wrong: It never navigated to `/cart.html` (so `.cart_item` count on the inventory page
   * was 0) and asserted `toBeGreaterThanOrEqual(0)`, which can never fail even for an empty cart.
   * Fix: Removed shared `cartCount`, navigated to the cart page after adding two items, and asserted
   * `toHaveCount(2)` with Playwright's auto-waiting locator assertion.
   */
  test('cart has two items', async ({ page }) => {
    await loginAs(
      page,
      testConfig.credentials.performanceGlitchUser,
      testConfig.credentials.password,
    );

    await page.locator('[data-test="add-to-cart-sauce-labs-backpack"]').click();
    await page.locator('[data-test="add-to-cart-sauce-labs-bike-light"]').click();
    await page.locator('[data-test="shopping-cart-link"]').click();

    await expect(page).toHaveURL(/\/cart\.html$/);
    await expect(page.locator('.cart_item')).toHaveCount(2);
  });

  /*
   * 4. "sort by price low to high"
   * What was wrong: Asserting `prices.length > 0` only verified that products rendered, not that
   * they were sorted ascending, so broken sorting would still pass.
   * Fix: Parsed all displayed prices into integer cents and verified the list equals an ascending sort.
   */
  test('sort by price low to high', async ({ page }) => {
    await loginAs(page, testConfig.credentials.standardUser, testConfig.credentials.password);

    const sortSelect = page.locator('[data-test="product-sort-container"]');
    await sortSelect.selectOption('lohi');
    await expect(sortSelect).toHaveValue('lohi');

    const priceTexts = await page.locator('[data-test="inventory-item-price"]').allInnerTexts();
    const prices = priceTexts.map(parseToCents);

    expect(prices.length).toBeGreaterThan(1);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });
});

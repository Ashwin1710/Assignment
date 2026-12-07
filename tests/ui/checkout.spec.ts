import { expect, test } from '../../fixtures/test';

const BACKPACK = 'Sauce Labs Backpack';
const BIKE_LIGHT = 'Sauce Labs Bike Light';

test.describe('Checkout', () => {
  test('@smoke completes checkout and verifies item total, tax, and order total', async ({
    inventoryPage,
    header,
    cartPage,
    checkoutPage,
  }) => {
    await inventoryPage.open();
    const backpackPrice = await inventoryPage.getProductPriceCents(BACKPACK);
    const bikeLightPrice = await inventoryPage.getProductPriceCents(BIKE_LIGHT);

    await inventoryPage.addProduct(BACKPACK);
    await inventoryPage.addProduct(BIKE_LIGHT);
    await header.openCart();
    await cartPage.proceedToCheckout();

    await checkoutPage.fillInformation({
      firstName: 'Ashwin',
      lastName: 'Tester',
      postalCode: '560001',
    });
    await checkoutPage.continueToOverview();

    await expect(checkoutPage.summaryItems).toHaveCount(2);
    const summary = await checkoutPage.getOrderSummary();

    const expectedItemTotalCents = backpackPrice + bikeLightPrice;
    const expectedTaxCents = Math.round(expectedItemTotalCents * 0.08);
    expect(summary.itemTotalCents).toBe(expectedItemTotalCents);
    expect(summary.taxCents).toBe(expectedTaxCents);
    expect(summary.totalCents).toBe(summary.itemTotalCents + summary.taxCents);

    await checkoutPage.finishOrder();
    await checkoutPage.expectOrderComplete();
    await header.expectCartCount(0);
  });

  test('@regression validates required checkout information fields', async ({
    inventoryPage,
    header,
    cartPage,
    checkoutPage,
  }) => {
    await inventoryPage.open();
    await inventoryPage.addProduct(BACKPACK);
    await header.openCart();
    await cartPage.proceedToCheckout();

    await checkoutPage.submitExpectingError('Error: First Name is required');

    await checkoutPage.firstNameInput.fill('Ashwin');
    await checkoutPage.submitExpectingError('Error: Last Name is required');

    await checkoutPage.lastNameInput.fill('Tester');
    await checkoutPage.submitExpectingError('Error: Postal Code is required');
  });
});

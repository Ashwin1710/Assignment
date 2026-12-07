import { expect, test } from '../../fixtures/test';

const BACKPACK = 'Sauce Labs Backpack';
const BIKE_LIGHT = 'Sauce Labs Bike Light';

test.describe('Shopping cart', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.open();
  });

  test('@smoke adds products and verifies cart count and contents', async ({
    inventoryPage,
    header,
    cartPage,
  }) => {
    const backpackPrice = await inventoryPage.getProductPriceCents(BACKPACK);
    const bikeLightPrice = await inventoryPage.getProductPriceCents(BIKE_LIGHT);

    await inventoryPage.addProduct(BACKPACK);
    await inventoryPage.addProduct(BIKE_LIGHT);
    await header.expectCartCount(2);

    await header.openCart();
    const items = await cartPage.getItems();

    expect(items).toEqual([
      { name: BACKPACK, priceCents: backpackPrice, quantity: 1 },
      { name: BIKE_LIGHT, priceCents: bikeLightPrice, quantity: 1 },
    ]);
  });

  test('@regression removes products from inventory and cart', async ({
    inventoryPage,
    header,
    cartPage,
  }) => {
    await inventoryPage.addProduct(BACKPACK);
    await inventoryPage.addProduct(BIKE_LIGHT);
    await header.expectCartCount(2);

    await inventoryPage.removeProduct(BIKE_LIGHT);
    await header.expectCartCount(1);

    await header.openCart();
    await cartPage.removeItem(BACKPACK);

    await header.expectCartCount(0);
    await expect(cartPage.cartItems).toHaveCount(0);
  });

  test('@regression preserves cart count and contents across page reloads', async ({
    inventoryPage,
    header,
    cartPage,
  }) => {
    await inventoryPage.addProduct(BACKPACK);
    await inventoryPage.addProduct(BIKE_LIGHT);
    await header.expectCartCount(2);

    await inventoryPage.reload();
    await header.expectCartCount(2);

    await header.openCart();
    await cartPage.reload();

    await header.expectCartCount(2);
    const items = await cartPage.getItems();
    expect(items.map((item) => item.name)).toEqual([BACKPACK, BIKE_LIGHT]);
  });
});

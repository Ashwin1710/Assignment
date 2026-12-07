import { expect, test } from '../../fixtures/test';

test.describe('Product sorting', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.open();
  });

  test('@smoke sorts products by price low to high', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('lohi');

    const prices = await inventoryPage.getProductPricesCents();
    const expected = [...prices].sort((a, b) => a - b);

    expect(prices.length).toBeGreaterThan(1);
    expect(prices).toEqual(expected);
    expect(prices[0]).toBeLessThanOrEqual(prices[prices.length - 1]);
  });

  test('@regression sorts products by price high to low', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('hilo');

    const prices = await inventoryPage.getProductPricesCents();
    const expected = [...prices].sort((a, b) => b - a);

    expect(prices.length).toBeGreaterThan(1);
    expect(prices).toEqual(expected);
  });

  test('@regression sorts products alphabetically Z to A and A to Z', async ({ inventoryPage }) => {
    await inventoryPage.sortBy('za');
    const namesDesc = await inventoryPage.getProductNames();
    expect(namesDesc).toEqual([...namesDesc].sort((a, b) => b.localeCompare(a)));

    await inventoryPage.sortBy('az');
    const namesAsc = await inventoryPage.getProductNames();
    expect(namesAsc).toEqual([...namesAsc].sort((a, b) => a.localeCompare(b)));
  });
});

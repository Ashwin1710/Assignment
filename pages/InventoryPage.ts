import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { parseToCents } from '../utils/priceUtils';

export type SortOption = 'az' | 'za' | 'lohi' | 'hilo';

export class InventoryPage extends BasePage {
  readonly inventoryList: Locator;
  readonly inventoryItems: Locator;
  readonly itemNames: Locator;
  readonly itemPrices: Locator;
  readonly sortSelect: Locator;

  constructor(page: Page) {
    super(page);
    this.inventoryList = page.locator('[data-test="inventory-list"]');
    this.inventoryItems = page.locator('[data-test="inventory-item"]');
    this.itemNames = page.locator('[data-test="inventory-item-name"]');
    this.itemPrices = page.locator('[data-test="inventory-item-price"]');
    this.sortSelect = page.locator('[data-test="product-sort-container"]');
  }

  async open(): Promise<void> {
    await this.goto('/inventory.html');
    await expect(this.inventoryList).toBeVisible();
  }

  itemCard(productName: string): Locator {
    return this.inventoryItems.filter({
      has: this.page.locator('[data-test="inventory-item-name"]', { hasText: productName }),
    });
  }

  async addProduct(productName: string): Promise<void> {
    const card = this.itemCard(productName);
    await card.getByRole('button', { name: 'Add to cart' }).click();
    await expect(card.getByRole('button', { name: 'Remove' })).toBeVisible();
  }

  async removeProduct(productName: string): Promise<void> {
    const card = this.itemCard(productName);
    await card.getByRole('button', { name: 'Remove' }).click();
    await expect(card.getByRole('button', { name: 'Add to cart' })).toBeVisible();
  }

  async getProductPriceCents(productName: string): Promise<number> {
    const priceText = await this.itemCard(productName)
      .locator('[data-test="inventory-item-price"]')
      .innerText();
    return parseToCents(priceText);
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.sortSelect.selectOption(option);
    await expect(this.sortSelect).toHaveValue(option);
  }

  async getProductNames(): Promise<string[]> {
    return this.itemNames.allInnerTexts();
  }

  async getProductPricesCents(): Promise<number[]> {
    const texts = await this.itemPrices.allInnerTexts();
    return texts.map(parseToCents);
  }
}

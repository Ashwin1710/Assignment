import { expect, Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
import { parseToCents } from '../utils/priceUtils';

export interface CartItem {
  name: string;
  priceCents: number;
  quantity: number;
}

export class CartPage extends BasePage {
  readonly cartList: Locator;
  readonly cartItems: Locator;
  readonly checkoutButton: Locator;
  readonly continueShoppingButton: Locator;

  constructor(page: Page) {
    super(page);
    this.cartList = page.locator('[data-test="cart-list"]');
    this.cartItems = page.locator('.cart_item');
    this.checkoutButton = page.locator('[data-test="checkout"]');
    this.continueShoppingButton = page.locator('[data-test="continue-shopping"]');
  }

  async open(): Promise<void> {
    await this.goto('/cart.html');
    await expect(this.cartList).toBeVisible();
  }

  itemRow(productName: string): Locator {
    return this.cartItems.filter({
      has: this.page.locator('[data-test="inventory-item-name"]', { hasText: productName }),
    });
  }

  async removeItem(productName: string): Promise<void> {
    const row = this.itemRow(productName);
    await row.getByRole('button', { name: 'Remove' }).click();
    await expect(row).toHaveCount(0);
  }

  async getItems(): Promise<CartItem[]> {
    const count = await this.cartItems.count();
    const items: CartItem[] = [];
    for (let i = 0; i < count; i++) {
      const row = this.cartItems.nth(i);
      const name = await row.locator('[data-test="inventory-item-name"]').innerText();
      const priceText = await row.locator('[data-test="inventory-item-price"]').innerText();
      const qtyText = await row.locator('[data-test="item-quantity"]').innerText();
      items.push({
        name,
        priceCents: parseToCents(priceText),
        quantity: Number(qtyText),
      });
    }
    return items;
  }

  async proceedToCheckout(): Promise<void> {
    await this.checkoutButton.click();
    await expect(this.page).toHaveURL(/\/checkout-step-one\.html$/);
  }
}

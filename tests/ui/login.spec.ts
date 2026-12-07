import { expect, test } from '../../fixtures/test';
import { testConfig } from '../../config/testConfig';

test.describe('Authentication', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test('@smoke standard user can log in and log out', async ({ page, loginPage, header, inventoryPage }) => {
    await loginPage.login(testConfig.credentials.standardUser, testConfig.credentials.password);

    await expect(page).toHaveURL(/\/inventory\.html$/);
    await expect(header.title).toHaveText('Products');
    await expect(inventoryPage.inventoryItems).toHaveCount(6);

    await header.logout();
    await expect(loginPage.loginButton).toBeVisible();
  });

  test('@regression locked out user cannot log in', async ({ page, loginPage }) => {
    await loginPage.login(testConfig.credentials.lockedOutUser, testConfig.credentials.password);

    await expect(page).toHaveURL(/saucedemo\.com\/?$/);
    await loginPage.expectErrorMessage('Sorry, this user has been locked out.');
  });

  test('@regression invalid password shows credentials error', async ({ loginPage }) => {
    await loginPage.login(testConfig.credentials.standardUser, 'wrong_password');

    await loginPage.expectErrorMessage(
      'Username and password do not match any user in this service',
    );
  });

  test('@regression empty credentials trigger required field validation', async ({ loginPage }) => {
    await loginPage.login('', '');
    await loginPage.expectErrorMessage('Username is required');

    await loginPage.login(testConfig.credentials.standardUser, '');
    await loginPage.expectErrorMessage('Password is required');
  });
});

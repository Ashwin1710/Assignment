import { expect, test } from '../../fixtures/test';
import { testConfig } from '../../config/testConfig';

test.describe('Exploratory findings (known defects)', () => {
  test('@regression problem_user cannot complete checkout because Last Name overwrites First Name', async ({
    page,
    loginPage,
    inventoryPage,
    header,
    cartPage,
    checkoutPage,
  }) => {
    // Known defect BUG-001: typing into Last Name overwrites First Name on problem_user,
    // blocking transition to Checkout Step Two. Marked with test.fail() so the suite goes red
    // and alerts us once the defect is fixed.
    test.fail(true, 'BUG-001: Last Name input overwrites First Name for problem_user');

    await loginPage.open();
    await loginPage.login(testConfig.credentials.problemUser, testConfig.credentials.password);
    await expect(page).toHaveURL(/\/inventory\.html$/);

    await inventoryPage.addProduct('Sauce Labs Backpack');
    await header.openCart();
    await cartPage.proceedToCheckout();

    await checkoutPage.fillInformation({
      firstName: 'Ashwin',
      lastName: 'Tester',
      postalCode: '560001',
    });

    await expect(checkoutPage.firstNameInput).toHaveValue('Ashwin');
    await expect(checkoutPage.lastNameInput).toHaveValue('Tester');
    await checkoutPage.continueToOverview();
  });
});

# Exploratory Testing Findings (SauceDemo)

Exploratory testing was conducted on `https://www.saucedemo.com` using both `problem_user` and `performance_glitch_user` (comparing behaviour against `standard_user`).

---

## Finding 1 (BUG-001): `problem_user` — Checkout `Last Name` Input Overwrites `First Name` and Blocks Order Completion

- **Account:** `problem_user`
- **Severity:** **High**
  - **Justification:** Completely prevents affected users from progressing past Checkout Step One (`Your Information`) and placing an order, blocking the core revenue/checkout flow with no UI workaround.
- **Automated Regression Coverage:** [`tests/exploratory/known-defects.spec.ts`](../tests/exploratory/known-defects.spec.ts) (marked with `test.fail()` so the suite alerts when the bug is resolved).

### Reproduction Steps
1. Log in to `https://www.saucedemo.com` as `problem_user` / `secret_sauce`.
2. Add any product (e.g., `Sauce Labs Backpack`) to the cart and open the cart (`/cart.html`).
3. Click **Checkout** to open `/checkout-step-one.html`.
4. Fill **First Name** with `Ashwin`.
5. Fill **Last Name** with `Tester`.
6. Fill **Zip/Postal Code** with `560001` and click **Continue**.

### Expected Behaviour
- **First Name** retains `Ashwin`, **Last Name** stores `Tester`, **Postal Code** stores `560001`, and clicking **Continue** navigates to Checkout Step Two (`/checkout-step-two.html`).

### Actual Behaviour
- Typing into `[data-test="lastName"]` updates `[data-test="firstName"]` instead (`First Name` becomes `Tester`, `Last Name` remains empty).
- Clicking **Continue** fails validation with `Error: Last Name is required`.

### Evidence
![BUG-001 Checkout Last Name overwrites First Name](evidence/bug-001-problem-user-checkout-lastname.png)

---

## Finding 2 (BUG-002): `performance_glitch_user` — ~5-Second Blocking Latency on Login and Product Sorting

- **Account:** `performance_glitch_user`
- **Severity:** **Medium**
  - **Justification:** Core user journeys still succeed eventually, but every login and every catalog sort change introduces a consistent ~5-second UI stall (~35x slower login and ~260x slower sort than `standard_user`), severely degrading UX and breaking automation that relies on short fixed waits.

### Reproduction Steps
1. Open `https://www.saucedemo.com`.
2. Enter `performance_glitch_user` / `secret_sauce` and click **Login**, measuring elapsed time until `/inventory.html` renders `[data-test="inventory-list"]`.
3. Change the product sort dropdown (`[data-test="product-sort-container"]`) from `Name (A to Z)` to `Price (low to high)` (`lohi`), measuring elapsed time until the sorted catalog updates.
4. Repeat the exact same steps with `standard_user` as a baseline.

### Expected Behaviour
- Login navigation and client-side catalog sorting on a 6-item list should complete nearly instantaneously (< 500 ms).

### Actual Behaviour
- Login and sort operations stall for ~5 seconds on `performance_glitch_user`:

| Account | Login Time (`login-button` click to inventory list) | Sort Time (`lohi` selection) |
| --- | --- | --- |
| `standard_user` | 147 ms | 19 ms |
| `performance_glitch_user` | 5,155 ms | 5,014 ms |

### Evidence
Captured at ~5,209 ms immediately upon `/inventory.html` becoming visible for `performance_glitch_user` (note product images had also not yet finished painting):

![BUG-002 performance_glitch_user post-login state](evidence/bug-002-performance-glitch-user.png)

---

## Additional Observations from `problem_user` Exploration
During `problem_user` exploration, the following additional catalog defects were also observed (documented here for completeness):
1. **Broken Product Images:** All six products render the identical placeholder asset (`/assets/sl-404-Cq1a9k9X.jpg`).
2. **Product Sorting Non-Functional:** Selecting `Price (low to high)` (`lohi`) leaves the dropdown on `Name (A to Z)` and keeps items unsorted (`$29.99`, `$9.99`, `$15.99`, `$49.99`, `$7.99`, `$15.99`).
3. **Inventory Remove Button Non-Functional:** Clicking **Remove** on an added item from `/inventory.html` does not remove the item or decrement the cart badge.

![Additional problem_user inventory observations](evidence/problem-user-inventory-observations.png)

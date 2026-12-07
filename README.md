# QA Automation Engineer Take-Home Assignment

Playwright + TypeScript automation framework covering:
- **UI Automation** against [SauceDemo](https://www.saucedemo.com) (Page Object Model, fixtures, `storageState` auth setup, `@smoke` / `@regression` tags)
- **API Automation** against [Restful-Booker](https://restful-booker.herokuapp.com) (reusable client layer, CRUD, negative testing, test-data isolation & cleanup)
- **Legacy Test Stabilization** (`tests/legacy/legacy.spec.ts`)
- **Exploratory Testing & Bug Reports** ([`docs/bug-reports.md`](docs/bug-reports.md) and [`tests/exploratory/known-defects.spec.ts`](tests/exploratory/known-defects.spec.ts))

---

## Project Structure

```text
.github/workflows/playwright.yml   # CI workflow (lint, typecheck, Playwright suite, report upload)
api/
  BookingClient.ts                 # Reusable Restful-Booker API client
  types.ts                         # TypeScript interfaces for booking payloads & responses
config/
  testConfig.ts                    # URLs, credentials, and auth storageState path (env-overridable)
docs/
  bug-reports.md                   # Task 4 exploratory findings, severity, and reproduction steps
  evidence/                        # Screenshots captured during exploratory testing
fixtures/
  test.ts                          # Custom Playwright test fixture injecting Page Objects
pages/
  BasePage.ts                      # Shared navigation helpers
  HeaderComponent.ts               # Shared header, cart badge, and logout actions
  LoginPage.ts                     # Login form and error banner
  InventoryPage.ts                 # Product catalog, sorting, add/remove actions
  CartPage.ts                      # Cart items, removal, checkout navigation
  CheckoutPage.ts                  # Checkout step 1, step 2 totals, completion assertions
tests/
  setup/auth.setup.ts              # Authenticates standard_user once and saves .auth/standard-user.json
  ui/
    login.spec.ts                  # Successful/unsuccessful login & validation (no preloaded auth)
    sorting.spec.ts                # Name (A-Z, Z-A) and Price (low-high, high-low) order checks
    cart.spec.ts                   # Add/remove items, cart count/contents, reload persistence
    checkout.spec.ts               # End-to-end checkout totals/tax + checkout form validation
  api/
    booking.spec.ts                # Restful-Booker create, get, PUT, PATCH, delete, negative tests
  legacy/
    legacy.spec.ts                 # Stabilized versions of the 4 legacy tests with root-cause notes
  exploratory/
    known-defects.spec.ts          # Automated test.fail() regression for confirmed BUG-001
utils/
  bookingData.ts                   # Unique booking payload factory per test
  priceUtils.ts                    # Integer-cent price parsing and formatting
eslint.config.mjs                  # ESLint flat config for TypeScript
playwright.config.ts               # Multi-project Playwright configuration
tsconfig.json                      # Strict TypeScript configuration
```

---

## Prerequisites & Setup

- **Node.js** 18+ (verified on Node.js v22.14.0)
- **npm**

```bash
npm install
npx playwright install chromium
```

---

## Running Tests & Checks

```bash
# Run the full suite (setup, UI, API, legacy, and exploratory tests)
npx playwright test

# Run tagged subsets
npx playwright test --grep "@smoke"
npx playwright test --grep "@regression"

# Run individual project suites
npm run test:ui
npm run test:api
npm run test:exploratory
npm run test:legacy          # Runs: npx playwright test tests/legacy --repeat-each=10 --workers=4

# Code quality checks
npm run lint
npm run typecheck

# View HTML report
npm run report
```

> **Windows PowerShell note:** Quote `@smoke` and `@regression` (`--grep "@smoke"`) because unquoted `@` is treated as a PowerShell splat operator. If `npx.ps1` is blocked by execution policy, invoke `npx.cmd` / `npm.cmd`.

---

## Design Decisions, Assumptions & Known Gaps

### Design Decisions
- **Page Object Model + Fixtures ([`fixtures/test.ts`](fixtures/test.ts)):** Page interactions and selectors live in `pages/`, injected cleanly into specs via `test.extend`.
- **Separated `storageState` Auth Setup ([`tests/setup/auth.setup.ts`](tests/setup/auth.setup.ts)):** `standard_user` logs in once in the `setup` project and saves `.auth/standard-user.json`. Authenticated UI specs (`sorting`, `cart`, `checkout`) reuse that state without repeating login UI steps, while `login.spec.ts` (`ui-auth`), `exploratory`, and `legacy` run with clean, unauthenticated browser contexts so login flows and multi-user scenarios remain completely isolated.
- **Stable Locators & Web-First Assertions:** Uses SauceDemo `data-test` attributes and accessible roles (`getByRole`) paired with auto-waiting assertions (`toHaveText`, `toHaveCount`, `toHaveURL`), with zero fixed sleeps.
- **Integer-Cent Currency Math ([`utils/priceUtils.ts`](utils/priceUtils.ts)):** Parses `$29.99` into `2999` cents to avoid IEEE-754 floating-point drift during item-total, 8% tax, and order-total verification.
- **API Client & Cleanup ([`api/BookingClient.ts`](api/BookingClient.ts)):** Wraps Restful-Booker endpoints in a typed client layer, generates unique booking names per test (`utils/bookingData.ts`), and deletes any created bookings in `afterEach`.

### Assumptions & Known Gaps
- **Chromium Only:** Configured against Desktop Chrome only to keep execution lean and avoid unnecessary traffic against the public demo systems.
- **Tax Calculation Rule:** Checkout verification asserts SauceDemo's observed 8% tax rate (`Math.round(itemTotalCents * 0.08)`).
- **Public Demo State:** Restful-Booker periodically resets its database and runs publicly, so tests never depend on pre-seeded booking IDs (`1`, `2`, etc.)—each test creates and cleans up its own records.

---

## Task 2 Bonus: Unexpected Restful-Booker API Behaviour

During API testing against `https://restful-booker.herokuapp.com`, the following non-standard responses were observed and verified:

| Endpoint & Scenario | Expected Standard HTTP | Observed Response (with Evidence) | Assessment |
| --- | --- | --- | --- |
| `DELETE /booking/:id` (valid token) | `200 OK` or `204 No Content` | **`201 Created`** with body `Created` | Documented quirk in Restful-Booker apidoc; intentional API design rather than a regression, though non-standard REST semantics. |
| `POST /auth` with invalid password | `401 Unauthorized` | **`200 OK`** with `{"reason": "Bad credentials"}` | Unusual: clients checking only `response.ok()` could mistakenly treat failed login as HTTP success if not checking for `token`. |
| `POST /booking` with missing required fields (`{"firstname":"Incomplete"}`) | `400 Bad Request` | **`500 Internal Server Error`** (`Internal Server Error`) | Validation defect: missing schema/input validation causes an unhandled server error instead of a `4xx` client validation error. |
| `PUT /booking/999999999` & `DELETE /booking/999999999` (valid token) | `404 Not Found` | **`405 Method Not Allowed`** (`Method Not Allowed`) | Unusual: missing resource IDs trigger `405` on `PUT`/`DELETE`, whereas `GET /booking/999999999` returns `404 Not Found`. |

---

## Task 3: Debugging Unreliable Legacy Tests

All four legacy tests are located in [`tests/legacy/legacy.spec.ts`](tests/legacy/legacy.spec.ts) with inline explanations.

### Root Causes & Fixes
1. **`login works`**: `page.fill(...)` calls were unawaited (racing against clicking Login), and `waitForTimeout(3000)` + non-retrying `isVisible()` broke on slow connections. **Fix:** Awaited all actions, removed `waitForTimeout`, switched to `[data-test]` selectors, and used web-first `toHaveURL` + `toHaveText`.
2. **`add item to cart`**: Mutated a shared module-level `cartCount` variable (failing whenever test execution order changed) and used a fragile positional XPath + manual `textContent()`. **Fix:** Removed shared state, targeted the explicit item via `[data-test="add-to-cart-sauce-labs-backpack"]`, and asserted `toHaveText('1')`.
3. **`cart has two items`**: Never navigated to `/cart.html` (so `.cart_item` count was `0` on the inventory page) and asserted `toBeGreaterThanOrEqual(0)`, which can never fail. **Fix:** Removed shared `cartCount`, navigated to `/cart.html` after adding two items, and asserted `await expect(page.locator('.cart_item')).toHaveCount(2)` (retaining `performance_glitch_user` to prove auto-waiting handles the ~5s login delay without fixed sleeps).
4. **`sort by price low to high`**: Only asserted `prices.length > 0` without checking order, allowing broken sorting to pass. **Fix:** Parsed prices to cents and asserted `expect(prices).toEqual([...prices].sort((a, b) => a - b))`.

### Repeatability Run Result
Command executed:
```bash
npx playwright test tests/legacy --repeat-each=10 --workers=4
```
Observed output:
```text
Running 40 tests using 4 workers
...
  40 passed (1.1m)
```

### Two Practices to Prevent These Issues
1. **Enforce static checks against flakiness patterns:** Use TypeScript + ESLint rules (such as disallowing unawaited Promises and `waitForTimeout`) and ban mutable module-level state shared across tests so every test remains order-independent.
2. **Pair web-first assertions with meaningful invariants:** Always use Playwright's retrying assertions (`toHaveText`, `toHaveCount`, `toHaveURL`) and verify exact behavioural invariants (such as sorted order or exact counts) rather than weak checks (`>= 0`, `.length > 0`) that pass when features break.

---

## Task 4: Exploratory Testing

Two reproducible findings (covering both `problem_user` and `performance_glitch_user`) are documented with steps, severity justifications, and screenshots in [`docs/bug-reports.md`](docs/bug-reports.md):
1. **BUG-001 (High):** `problem_user` Checkout `Last Name` input overwrites `First Name`, blocking checkout completion — automated in [`tests/exploratory/known-defects.spec.ts`](tests/exploratory/known-defects.spec.ts) using `test.fail()`.
2. **BUG-002 (Medium):** `performance_glitch_user` introduces a ~5-second blocking stall on login (`5,155 ms` vs `147 ms`) and product sorting (`5,014 ms` vs `19 ms`).

---

## AI Assistance Used

AI coding assistance (Antigravity) was used to scaffold the framework structure, draft Page Objects, API client helpers, and documentation, and inspect DOM/API responses. All locators, assertions, API edge-case behaviours, exploratory bug reproductions/screenshots, ESLint/TypeScript checks, and Playwright test runs (including the 40-run legacy stress check) were executed directly against the live applications and verified in full.

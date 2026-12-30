# Playwright Concepts

This guide covers every Playwright concept used in [playwright.config.ts](../playwright.config.ts) and [tests/happy-path.spec.ts](../tests/happy-path.spec.ts).

## 1. Configuration (`playwright.config.ts`)

| Option | Value in Repo | Concept & Why It Matters |
| --- | --- | --- |
| `testDir` | `'./tests'` | Tells Playwright where to discover `*.spec.ts` files. |
| `fullyParallel` | `true` | Runs tests inside the same file concurrently across workers (safe here because each test gets an isolated browser context and `localStorage`). |
| `forbidOnly` | `!!process.env.CI` | Fails the CI run if someone accidentally leaves `test.only(...)` committed. |
| `retries` | `process.env.CI ? 2 : 0` | Retries flaky failures up to 2 times in CI while keeping local feedback fast (0 retries). |
| `workers` | `process.env.CI ? 1 : undefined` | Uses 1 worker on CI for predictable resource usage and defaults to parallel CPU-based workers locally. |
| `baseURL` | `'https://atharva1051.github.io/ecommerce-automation-test/'` | Lets tests call `page.goto('#catalog')` instead of repeating the full origin everywhere. |
| `projects` | `chromium` (`Desktop Chrome`) | Defines browser/viewport combinations. Using `devices['Desktop Chrome']` applies realistic desktop user-agent and viewport settings. |
| `reporter` | `['list']` + `['allure-playwright', ...]` | Multiple reporters run simultaneously: `list` prints readable terminal progress, while `allure-playwright` writes structured data to `allure-results/`. |

### Artifact Capture Settings

| Option | Value | Behavior |
| --- | --- | --- |
| `screenshot` | `'on'` | Automatically captures a screenshot at the end of every test (both passed and failed) and attaches it to the report. |
| `video` | `'retain-on-failure'` | Records video for every test, keeps the `.webm` only when a test fails, and discards it on pass to save disk/artifact space. |
| `trace` | `'on-first-retry'` | Records a full DOM/network/console timeline trace only when a failed test is retried—zero overhead on green runs. |

## 2. Test Isolation & Parallelism

Each `test(...)` callback receives its own fresh `page` fixture inside an isolated **BrowserContext** (separate cookies, cache, and `localStorage`). That is why:
- The happy path test and the invalid-promo failure test run concurrently with 2 workers locally without sharing cart or login state.
- `page.reload()` inside the happy path test keeps `#orders` and `localStorage` intact for *that* test only.

## 3. Locator Strategy & Cleaning Up Codegen

Playwright **codegen** records every raw mouse click, copy/paste, and double-click. Those recordings are noisy and brittle (for example, `page.locator('div').nth(4)`).

In [tests/happy-path.spec.ts](../tests/happy-path.spec.ts), selectors were replaced with **`getByTestId(...)`** (e.g., `login-email`, `filter-audio`, `add-to-cart-aerobuds-pro`, `summary-total`, `order-card-${orderId}`):
- **Stable:** Survives CSS layout, class name, or copy changes.
- **Explicit contract:** Maps directly to `data-testid` attributes in the VoltCraft app.
- **Actionability built in:** Before clicking or filling, Playwright automatically waits for the element to be attached, visible, stable, enabled, and unobstructed.

## 4. Web-First Assertions vs Generic Assertions

Playwright distinguishes between:
- **Web-first async assertions** (auto-retrying until timeout):
  - `await expect(locator).toBeVisible()`
  - `await expect(locator).toHaveText('$494.73')`
  - `await expect(locator).toContainText('Applied SAVE10')`
  - `await expect(locator).toHaveValue(DEMO_USER.email)`
  - `await expect(locator).toBeChecked()`
- **Synchronous value assertions** (evaluated once immediately):
  - `expect(orderIdText).toMatch(/^VC-\d{4}-\d{5}$/)`

Use web-first assertions whenever checking DOM state so tests never need manual `waitForTimeout()` sleeps.

## 5. Testing a Hash-Routed SPA & `localStorage` Persistence

VoltCraft is a single-page app (SPA) that:
- Routes via URL hash fragments (`#catalog`, `#login`, `#cart`, `#checkout`, `#confirmation`, `#orders`).
- Persists user session, cart, promo code, and placed orders in `localStorage`.

Because of how relative URLs resolve:
- `baseURL` ends with `/` (`.../ecommerce-automation-test/`), so `page.goto('#catalog')` navigates to `.../ecommerce-automation-test/#catalog`.
- Calling `await page.reload()` preserves both the `#orders` hash and `localStorage`, verifying that placed orders genuinely persist across browser refreshes rather than living only in memory.

## 6. Hooks & Dynamic Evidence Capture

```ts
test.afterEach(async ({ page }, testInfo) => {
  if (page.isClosed()) return;
  const isSuccess = testInfo.status === testInfo.expectedStatus;
  const label = isSuccess ? 'Success Screenshot' : 'Failure Evidence Screenshot';
  const screenshot = await page.screenshot({ fullPage: true });
  await allure.attachment(label, screenshot, 'image/png');
});
```

Key concepts here:
- **`test.afterEach`** runs after every test in the `describe` block—even when an assertion throws.
- **`testInfo.status === testInfo.expectedStatus`** reliably distinguishes expected outcomes (pass) from failures (timeout, assertion mismatch, crash).
- **`page.isClosed()`** guards against throwing a secondary error if a test crashed or closed the tab.
- **`fullPage: true`** captures the entire scrollable document, not just the visible viewport.
- A separate screenshot (`Order Confirmation`) is captured *mid-test* before navigating away from `#confirmation` to `#orders` and signing out.

## 7. Intentional Failure Test Design

The second test (`Invalid promo code assertion failure (evidence demo)`) intentionally fails an assertion (`toContainText('Applied INVALID20', { timeout: 3000 })`):
- **Assertion failure (`failed`) vs unexpected crash (`broken`):** Using `expect(...)` produces a clean **Failed** status showing Expected vs Received strings.
- **Scoped timeout (`3000ms`):** Fails fast instead of waiting through the default 5s+ timeout.
- **Visual evidence:** The cart remains on screen displaying `INVALID20` and `"Invalid promo code. Try SAVE10 or FREESHIP."`, which is captured in both the screenshot and the retained video.

## 8. Running Tests

```bash
npm test                  # Headless run across configured projects
npm run test:headed       # Visible Chromium window for debugging
npx playwright test --ui  # Interactive time-travel UI mode (optional)
```

# VoltCraft Playwright E2E Automation

End-to-end Playwright test suite for the [VoltCraft demo store](https://atharva1051.github.io/ecommerce-automation-test/#catalog) (based on [test.md](https://github.com/atharva1051/ecommerce-automation-test/blob/main/test.md)), configured with **Allure Report v3**, automatic screenshot/video evidence capture, TypeScript strict checking, and a **GitHub Actions** CI workflow.

## Test Coverage

Defined in [`tests/happy-path.spec.ts`](./tests/happy-path.spec.ts):

| Test | Expected Result | Evidence Attached |
| --- | --- | --- |
| **Happy flow with promo code SAVE10** | Passed | `Order Confirmation` screenshot, Playwright `screenshot`, `Success Screenshot` (full-page), `Order ID` parameter |
| **Invalid promo code assertion failure (evidence demo)** | Failed (intentional) | `Failure Evidence Screenshot` (full-page), Playwright `screenshot`, `video`, `error-context` |

### Happy Flow Steps
1. Sign in with `candidate@voltcraft.demo` / `Volt123!`.
2. Filter by **Audio**, add **AeroBuds Pro Wireless Earbuds**, clear filter to **All**, search `MechKey`, and add **MechKey 75% Mechanical Keyboard**.
3. Open cart, increase AeroBuds Pro quantity from `1` to `2`, apply promo code `SAVE10`, and assert Subtotal `$508.98`, Discount `-$50.90`, Shipping `Free`, Tax (8%) `$36.65`, Total `$494.73`.
4. Checkout with demo card (`4242 4242 4242 4242`, `12/28`, `123`), confirm total `$494.73` and Order ID (`VC-YYYY-NNNNN`).
5. Open Order History and verify the order persists after `page.reload()`.
6. Sign out and verify `Sign In` is visible again.

## Prerequisites

- **Node.js** `>= 22.18.0` (required by Allure Report v3; CI uses Node `24`)
- **npm**

## Quick Start

```bash
git clone https://github.com/atharva1051/ecommerce-automation-test-playwright.git
cd ecommerce-automation-test-playwright

npm ci
npx playwright install chromium

npm run typecheck
npm test
npm run report:generate
npm run report:open
```

> `npm test` exits non-zero because the `Invalid promo code assertion failure (evidence demo)` test fails intentionally to demonstrate failure reporting and screenshot evidence in Allure v3.

## npm Scripts

| Script | Description |
| --- | --- |
| `npm test` | Run Playwright tests headlessly against the live VoltCraft site |
| `npm run test:headed` | Run Playwright tests in a visible Chromium window |
| `npm run typecheck` | Type-check config and tests with `tsc --noEmit` |
| `npm run report:generate` | Build the single-file Allure v3 Awesome report in `./allure-report` |
| `npm run report:open` | Serve and open `./allure-report` in your browser |
| `npm run report:serve` | Generate and serve the report directly from `./allure-results` |

## Project Structure

```text
.
├── .github/workflows/playwright.yml   # CI workflow (tests + Allure artifact)
├── docs/                              # Detailed technical concept guides
│   ├── README.md
│   ├── playwright-concepts.md
│   ├── allure-v3-concepts.md
│   ├── typescript-and-tooling.md
│   └── ci-github-actions.md
├── tests/
│   └── happy-path.spec.ts             # Happy flow + intentional failure demo
├── allurerc.mjs                       # Allure v3 config (Awesome plugin, singleFile, history.jsonl)
├── playwright.config.ts               # Playwright config (Chromium, screenshots, Allure reporter)
├── tsconfig.json                      # TypeScript strict type-checking config
├── package.json
└── package-lock.json
```

## CI / GitHub Actions

The workflow at [`.github/workflows/playwright.yml`](./.github/workflows/playwright.yml) runs on pushes/PRs to `main` and via manual `workflow_dispatch`:
- Installs dependencies via `npm ci` and Chromium via `npx playwright install --with-deps chromium`.
- Runs `npm run typecheck` and `npm test`.
- Generates and uploads the standalone single-file `allure-report` artifact (retained for **30 days**) using `if: ${{ !cancelled() }}`, so the report is always available even when a test fails.

## Documentation

See [`docs/README.md`](./docs/README.md) for in-depth explanations of every Playwright, Allure v3, TypeScript, and GitHub Actions concept used in this project.

# CI/CD with GitHub Actions

This guide explains every concept in [.github/workflows/playwright.yml](../.github/workflows/playwright.yml) and how the repository is managed with Git.

## 1. Workflow Triggers (`on:`)

```yaml
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:
```

- **`push` on `main`**: Runs automatically whenever new commits land on `main`.
- **`pull_request` on `main`**: Validates changes before merging into `main`.
- **`workflow_dispatch`**: Enables manual one-click runs from the GitHub **Actions** tab.

## 2. Runner & Job Guardrails

- **`runs-on: ubuntu-latest`**: Executes on a clean, ephemeral GitHub-hosted Linux VM. Every run starts from scratch—no leftover local caches or stale `localStorage`.
- **`timeout-minutes: 15`**: Prevents hung browsers or network stalls from consuming CI minutes indefinitely.

## 3. Step-by-Step Breakdown

1. **`actions/checkout@v4`** — Clones the repository into the runner workspace.
2. **`actions/setup-node@v4` (`node-version: 24`, `cache: npm`)** — Installs Node.js 24 (satisfying Allure v3's `>=22.18.0` engine requirement) and caches npm downloads keyed on `package-lock.json`.
3. **`npm ci`** — Performs a fast, clean, deterministic install strictly from `package-lock.json`.
4. **`npx playwright install --with-deps chromium`** — Downloads Chromium plus the required Linux shared libraries (`--with-deps`). Installing *only* `chromium` avoids wasting time downloading Firefox and WebKit, which are not configured in `playwright.config.ts`.
5. **`npm run typecheck`** — Runs `tsc --noEmit` to fail fast on TypeScript errors before launching a browser.
6. **`npm test`** — Runs Playwright against the live VoltCraft site. In CI, `process.env.CI` is automatically `true`, which activates:
   - `forbidOnly: true`
   - `retries: 2`
   - `workers: 1`
7. **`npm run report:generate` (`if: ${{ !cancelled() }}`)** — Builds `allure-report/index.html` even if `npm test` exited non-zero.
8. **`actions/upload-artifact@v4` (`if: ${{ !cancelled() }}`)** — Uploads `allure-report` as a downloadable zip artifact retained for 30 days.

## 4. Why `if: ${{ !cancelled() }}` Matters

By default, GitHub Actions skips every subsequent step as soon as an earlier step fails (implicit `if: success()`). Without `if: ${{ !cancelled() }}`, a failing test would prevent the Allure report from ever being generated or uploaded—losing the exact failure screenshot and video evidence you need.

| Condition | Runs on Pass | Runs on Test Failure | Runs When Manually Cancelled |
| --- | :---: | :---: | :---: |
| Default (`success()`) | Yes | No | No |
| `always()` | Yes | Yes | Yes |
| `!cancelled()` | Yes | Yes | No |

`!cancelled()` is the sweet spot: it always produces the report on pass or fail, but respects a manual cancel.

## 5. Why `singleFile: true` Works Well for Artifacts

When you download the `allure-report` artifact from GitHub Actions and unzip it, you get a single self-contained `index.html`. Unlike multi-file HTML reports (which often trigger browser CORS errors when opened via `file://`), the single-file Allure Awesome report opens cleanly with a double-click—no web server required.

## 6. Expected CI Status

Because `Invalid promo code assertion failure (evidence demo)` intentionally fails its assertion, the workflow check is expected to finish **red** while still attaching the `allure-report` artifact containing:
- The green happy-path result with `Order Confirmation` and `Success Screenshot` attachments.
- The red invalid-promo result with `Failure Evidence Screenshot`, Playwright `screenshot`, `video`, and `error-context`.

# Allure Report v3 Concepts

This guide explains how **Allure Report v3** (`allure@3.34.1`) integrates with Playwright (`allure-playwright@3.17.0` and `allure-js-commons@3.17.0`) in this repository.

## 1. Two-Layer Architecture

Allure separates **collecting data** from **rendering the report**:

1. **Producer (`allure-playwright` + `allure-js-commons`)**
   - Runs inside Playwright as a reporter plugin.
   - Emits raw JSON result files (`*-result.json`) and binary attachments (`*-attachment.png`, `.webm`, `.md`) into `allure-results/`.
2. **Generator (`allure` v3 CLI + `allurerc.mjs`)**
   - Reads `allure-results/` and previous run metadata from `history.jsonl`.
   - Uses a report plugin (`@allurereport/plugin-awesome`) to build the interactive HTML dashboard in `allure-report/`.

## 2. What Changed in Allure v3 vs Allure v2

| Area | Allure v2 | Allure v3 (This Repo) |
| --- | --- | --- |
| CLI package | `allure-commandline` (Java wrapper) | `allure` (native Node.js CLI, requires Node `>=22.18.0`) |
| Configuration | CLI flags only | `allurerc.mjs` using `defineConfig` from `"allure"` |
| Default UI | Classic static HTML | Pluggable UI—`@allurereport/plugin-awesome` (modern UI) |
| History tracking | Manually copy `allure-report/history/` into `allure-results/` | Single `historyPath: './history.jsonl'` managed automatically |
| Single-file output | Separate plugin/tools | Built-in `singleFile: true` option on the Awesome plugin |

## 3. Configuration (`allurerc.mjs`)

```js
import { defineConfig } from 'allure';

export default defineConfig({
  name: 'VoltCraft E2E Test Report',
  output: './allure-report',
  historyPath: './history.jsonl',
  plugins: {
    awesome: {
      import: '@allurereport/plugin-awesome',
      options: {
        reportName: 'VoltCraft Happy Path Report',
        singleFile: true,
        reportLanguage: 'en',
        theme: 'auto',
      },
    },
  },
});
```

- **`defineConfig`**: Gives structured config validation and editor autocomplete.
- **`output`**: Directory where generated report files are written.
- **`historyPath`**: Appends run snapshots to `./history.jsonl` so subsequent reports show `hasComparisonHistory: true`, trends, and new vs recurring failures.
- **`@allurereport/plugin-awesome`**: Bundled as a dependency of `allure@3.34.1`, so no separate install is required.
- **`singleFile: true`**: Bundles HTML, JS, CSS, and data into a single portable `allure-report/index.html` (~1.55 MB) that opens directly in a browser without needing a local HTTP server—ideal for CI artifacts.
- **`theme: 'auto'`**: Respects the viewer's OS light/dark preference.

## 4. Playwright Reporter Options (`playwright.config.ts`)

```ts
[
  'allure-playwright',
  {
    resultsDir: 'allure-results',
    detail: true,
    suiteTitle: true,
  },
]
```

- **`resultsDir`**: Where raw result JSON and attachment files are written.
- **`detail`**: Records low-level Playwright actions (`page.goto`, `locator.click`, `expect(...)`) inside each step for deep debugging.
- **`suiteTitle`**: Uses Playwright `test.describe(...)` titles to organize suites in the report.

## 5. Runtime Metadata API (`allure-js-commons`)

Rather than importing the deprecated legacy `allure` object from `allure-playwright`, tests import directly from `allure-js-commons`:

| Function | Purpose | Example in Repo |
| --- | --- | --- |
| `allure.epic()` | Top-level business domain (Behaviors tab) | `'VoltCraft Store'` |
| `allure.feature()` | Feature group within the epic | `'Checkout'`, `'Cart & Promotions'` |
| `allure.story()` | Specific user story or scenario | `'Happy flow with promo code'` |
| `allure.severity()` | Priority (`blocker`, `critical`, `normal`, `minor`, `trivial`) | `'critical'`, `'normal'` |
| `allure.tags(...)` | Filterable labels (plural `tags` accepts multiple args) | `'smoke', 'e2e', 'happy-path'` |
| `allure.description()` | Human-readable test objective | Full flow summary |
| `allure.parameter(k, v)` | Dynamic runtime input/output recorded on the test | `'Order ID', 'VC-2026-27626'` |
| `allure.step(name, fn)` | Collapsible logical step with pass/fail timing | `'Sign in as demo candidate'` |
| `allure.attachment(name, buf, type)` | Attaches screenshots, text, or JSON directly to the current step/hook | `'Order Confirmation'`, `'image/png'` |

> Note: In `allure-js-commons@3.17.0`, `allure.tag()` takes **1** argument while `allure.tags(...values)` takes multiple arguments. TypeScript (`npm run typecheck`) catches this mismatch at compile time.

## 6. Generated Files & CLI Commands

After running `npm run report:generate` (`allure generate ./allure-results --clean`):
- **`allure-report/index.html`** — Standalone interactive Allure Awesome report.
- **`allure-report/summary.json`** — Machine-readable summary (`stats`, `status`, `hasComparisonHistory`, `duration`).
- **`allure-report/test-results.json`** — Compact index of test IDs, names, durations, and statuses.
- **`history.jsonl`** — Persistent JSON Lines history file updated across runs.

Why `--clean`? Without `--clean`, Allure warns that leftover files in `allure-report/` could conflict with a newly generated layout.

```bash
npm run report:generate   # Generate ./allure-report cleanly
npm run report:open       # Serve & open ./allure-report in browser
npm run report:serve      # Generate into a temp dir and serve immediately
```

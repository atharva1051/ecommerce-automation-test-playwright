# VoltCraft Playwright Automation — Technical Concepts Guide

This `docs/` folder explains every technical concept, tool, and configuration choice used in this repository.

## End-to-End Architecture

```mermaid
flowchart LR
  A["tests/happy-path.spec.ts\n(Playwright + allure-js-commons)"] --> B["playwright.config.ts\n(Chromium, retries, screenshots)"]
  B --> C["Live App Under Test\n(VoltCraft SPA on GitHub Pages)"]
  B --> D["allure-playwright Reporter"]
  D --> E["allure-results/\n(JSON results + PNG/WebM/MD)"]
  E --> F["Allure v3 CLI\n+ allurerc.mjs (Awesome Plugin)"]
  G["history.jsonl"] <--> F
  F --> H["allure-report/index.html\n(Single-file HTML report)"]
  H --> I["GitHub Actions Artifact\n(allure-report, 30 days)"]
```

## Guides

| Guide | What It Covers |
| --- | --- |
| [playwright-concepts.md](./playwright-concepts.md) | Playwright config, test isolation, `data-testid` locators, web-first assertions, SPA hash routing & `localStorage`, hooks, screenshots/video/trace, and codegen cleanup |
| [allure-v3-concepts.md](./allure-v3-concepts.md) | Allure Report v3 architecture, `allurerc.mjs`, Awesome plugin (`singleFile`), `history.jsonl`, `allure-js-commons` metadata/steps/attachments, CLI commands, and v2 → v3 differences |
| [typescript-and-tooling.md](./typescript-and-tooling.md) | TypeScript 7 `tsconfig.json` options, `package.json` scripts, `package-lock.json`, CJS vs `.mjs` ESM coexistence, and `.gitignore` hygiene |
| [ci-github-actions.md](./ci-github-actions.md) | GitHub Actions triggers, Node 24 & npm cache, `npm ci`, Playwright OS dependencies, `if: ${{ !cancelled() }}`, artifact uploads, and Git workflow |

## Repository Map

| Path | Role |
| --- | --- |
| `tests/happy-path.spec.ts` | Two E2E tests: full happy path with promo code `SAVE10`, plus an intentional invalid-promo failure demo for screenshot evidence |
| `playwright.config.ts` | Playwright Test runner, Chromium project, `baseURL`, artifact capture, and `allure-playwright` reporter |
| `allurerc.mjs` | Allure Report v3 configuration (Awesome plugin, single-file output, JSONL history) |
| `package.json` / `package-lock.json` | Dependencies and reproducible install/script commands |
| `tsconfig.json` | Strict type-checking configuration (no emit) |
| `.github/workflows/playwright.yml` | CI pipeline running typecheck, Playwright tests, Allure report generation, and artifact upload |
| `.gitignore` | Keeps generated artifacts (`allure-results/`, `allure-report/`, `test-results/`, `history.jsonl`, `node_modules/`) out of Git |

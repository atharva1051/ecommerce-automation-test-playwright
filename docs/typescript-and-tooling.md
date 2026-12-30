# TypeScript, Node.js, and Project Tooling

This guide explains the configuration and tooling decisions in [package.json](../package.json), [tsconfig.json](../tsconfig.json), and [.gitignore](../.gitignore).

## 1. Module Systems: CommonJS vs ESM (`.mjs`)

This repository mixes two JavaScript module systems intentionally:
- **`package.json` has `"type": "commonjs"`**: `.js` files default to CommonJS (`require` / `module.exports`). Playwright's Node runtime loads `.ts` test files and `playwright.config.ts` cleanly under this setup.
- **`allurerc.mjs` uses the `.mjs` extension**: Forces Node.js to treat the file as an **ES Module** regardless of `package.json`, which allows native `import { defineConfig } from 'allure'` and `export default ...`.

## 2. TypeScript Configuration (`tsconfig.json`)

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["playwright.config.ts", "tests/**/*.ts"]
}
```

| Option | Why It's Set |
| --- | --- |
| `target: "ES2022"` | Targets modern Node.js features without downleveling `async/await` or private fields. |
| `module: "ESNext"` + `moduleResolution: "bundler"` | TypeScript 7 (`7.1.2`) removed the legacy `moduleResolution: "node"` (`node10`). `bundler` resolves modern package `"exports"` maps (used by `allure`, `allure-playwright`, and `@playwright/test`) cleanly. |
| `strict: true` | Enables strict null checks and implicit-any checks so bugs like wrong argument counts (`allure.tag` vs `allure.tags`) fail early. |
| `esModuleInterop: true` | Smooths interop between default imports and CommonJS packages. |
| `skipLibCheck: true` | Skips type-checking third-party `.d.ts` files inside `node_modules/` for faster, noise-free checks. |
| `noEmit: true` | Playwright transpiles TypeScript on the fly; `tsc` is only used for static checking (`npm run typecheck`). |
| `types: ["node"]` | Exposes Node globals such as `process.env.CI`. |

## 3. Dependencies & Reproducibility

All packages live under `devDependencies` because this is a test automation suite rather than a published library:

| Package | Version | Role |
| --- | --- | --- |
| `@playwright/test` | `^1.66.1` | Test runner, assertions, and browser automation |
| `allure` | `^3.34.1` | Allure Report v3 CLI and bundled Awesome plugin (requires Node `>=22.18.0`) |
| `allure-playwright` | `^3.17.0` | Playwright reporter writing `allure-results/` (requires `@playwright/test >= 1.62.0`) |
| `allure-js-commons` | `^3.17.0` | Runtime API for metadata, steps, parameters, and attachments (declared explicitly rather than relying on transitive resolution) |
| `typescript` | `^7.1.2` | Static type checking via `tsc --noEmit` |
| `@types/node` | `^26.6.12` | Type definitions for Node.js APIs |

### `npm install` vs `npm ci`
- **`npm install`**: Used locally when adding/updating packages; updates `package-lock.json`.
- **`npm ci`**: Used in GitHub Actions; deletes `node_modules/` and installs the **exact** dependency tree locked in `package-lock.json` for deterministic builds.

## 4. npm Scripts

| Script | Command | Purpose |
| --- | --- | --- |
| `npm test` | `playwright test` | Runs all tests headlessly |
| `npm run test:headed` | `playwright test --headed` | Runs tests in a visible browser window |
| `npm run typecheck` | `tsc --noEmit` | Verifies TypeScript types with zero output files |
| `npm run report:generate` | `allure generate ./allure-results --clean` | Builds the standalone Allure v3 report |
| `npm run report:open` | `allure open ./allure-report` | Opens the built report in a browser |
| `npm run report:serve` | `allure serve ./allure-results` | Generates and serves live directly from raw results |

## 5. `.gitignore` Hygiene

Generated and environment-specific outputs are excluded from Git:
- `node_modules/` — Reconstructed from `package-lock.json`.
- `test-results/`, `playwright-report/`, `blob-report/` — Ephemeral Playwright run outputs.
- `allure-results/`, `allure-report/`, `history.jsonl` — Generated test result data and reports (in CI, `allure-report/` is published as a workflow artifact instead of committed to the repo).

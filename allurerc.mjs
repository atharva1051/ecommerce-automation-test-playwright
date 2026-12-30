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

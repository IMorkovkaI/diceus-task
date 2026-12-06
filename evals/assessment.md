# Assignment self-assessment

**99/100**, up from 96/100. This is a self-assessment using the assignment’s original category weights. The remaining point reflects differences in typography and wrapping compared with the source artwork. [Assignment rubric](../AGENTS.md)

| Category | Score | Evidence |
| --- | ---: | --- |
| Architecture & Modularity | 20/20 | Both features load lazily. Dashboard owns its query state. Account owns its data service, store, resolver, and editor guard. The shell shares session, notification, and revision signals. [Routes](../src/app/app.routes.ts) · [Account providers](../src/app/features/account/account.routes.ts) |
| Data Layer & RxJS | 20/20 | Changing Dashboard queries cancels superseded requests. The data services share reads, invalidate after writes, and allow retry. API tests cover separate reviewer sessions, restart persistence, and concurrent Blob updates. [Dashboard service tests](../src/app/features/dashboard/dashboard.spec.ts) · [API tests](../mock/api.test.mjs) |
| Forms & Validation | 15/15 | The policy editor checks premiums, date order, and policy numbers. Its asynchronous duplicate check excludes the current policy on edit. Unit and browser tests verify rollback after a failed save and preservation of the draft. [Account tests](../src/app/features/account/account.spec.ts) · [Browser tests](../e2e/policies-and-replies.spec.ts) |
| UI/UX & A11y | 14/15 | White button labels reach 4.64:1 on the primary blue. Axe found no violations in the tested Dashboard, Account and editor states at 390 and 1920 px. Keyboard tests cover queue tabs and focus after dismissing an editor. The font approximation still affects wrapping. [Design notes](../docs/design.md) · [Accessibility checks](../e2e/accessibility.spec.ts) |
| Code Quality | 15/15 | ESLint now checks the serverless function, mock API and JavaScript tests alongside the Angular app and browser tests. The production build passes the original strict compiler settings and bundle budgets. [Compiler settings](../tsconfig.json) · [Lint configuration](../eslint.config.mjs) |
| Testing | 10/10 | The suite has 18 Angular tests, six API tests and 13 Playwright tests. It checks full-page images at three viewport widths and measures 27 desktop column labels against the original SVGs. Other cases exercise delayed navigation, error recovery, and edit persistence. [Screenshot checks](../e2e/workspace.spec.ts) · [Reference coordinates](../e2e/reference-layout.spec.ts) · [Delayed mobile navigation](../e2e/dashboard-fragments.spec.ts) |
| CI/DevEx/Polish | 5/5 | The repository has a lockfile, a reproducible seed, documented startup commands, a public application link, and an Ubuntu workflow that runs lint, tests, build, and Playwright on pushes and pull requests. The workflow retains screenshot artifacts. [README](../README.md) · [Workflow](../.github/workflows/checks.yml) |

## Production verification

The public demo passed a browser test that edits a policy, reloads the account, posts a reply, and verifies that the reply survives another reload. A second browser context saw the original policy premium. The same workflow on GitHub Actions also checks linting, compilation, the mock API, and browser behavior. [Live demo](https://diceus-task.vercel.app/dashboard) · [CI runs](https://github.com/IMorkovkaI/diceus-task/actions/workflows/checks.yml)

## Visual review

The links below open the reviewed Windows baselines. Playwright waits for the seeded table, queue and web fonts, then checks the page width and full-page image. Ubuntu has its own baselines because font rasterization and native control sizes vary across platforms. The 390 px Dashboard, for example, is three pixels taller on Ubuntu. CI compares with the committed images on every run. [Ubuntu baselines](screenshots/linux/) · [Workflow that captured the Ubuntu images](https://github.com/IMorkovkaI/diceus-task/actions/runs/47639072921)

| Viewport | Dashboard | Maritime account |
| --- | --- | --- |
| Desktop · 1920 × 1384 | [1920 × 1384](screenshots/dashboard-desktop.png) | [1920 × 3859](screenshots/account-desktop.png) |
| Tablet · 820 × 1180 | [820 × 1661](screenshots/dashboard-tablet.png) | [820 × 3736](screenshots/account-tablet.png) |
| Phone · 390 × 844 | [390 × 2114](screenshots/dashboard-phone.png) | [390 × 5495](screenshots/account-phone.png) |

At 1920 px, the Dashboard matches the reference page height and card arrangement. The Account capture is four pixels taller than its reference. Its policy strip, status row, Winnability panel, message columns, and bottom table follow the original order. Pagination and the policy creation control account for some differences in the table toolbars. [Dashboard reference](../public/DASHBOARD.svg) · [Account reference](../public/ACCOUNT.svg)

On phones, sections stack in reading order. Tables and the policy strip scroll horizontally inside their own regions. The desktop references contain outlined text, and Manrope produces slightly different wrapping in dense tables and message previews.

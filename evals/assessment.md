# Assignment self-assessment

**96/100** against the seven categories in the [assignment rubric](../AGENTS.md). The repository supplied the category weights and acceptance criteria. The scores below are a reviewer judgment based on the implementation, local checks, and screenshot comparison.

| Category | Score | Evidence |
| --- | ---: | --- |
| Architecture & Modularity | 20/20 | Both features load lazily. Dashboard owns its query state. Account owns its data service, store, resolver, and editor guard. The shell shares session, notification, and revision signals. [Routes](../src/app/app.routes.ts) · [Account providers](../src/app/features/account/account.routes.ts) |
| Data Layer & RxJS | 20/20 | Changing Dashboard queries cancels superseded requests. The data services share reads, invalidate after writes, and allow retry. API tests cover separate reviewer sessions, restart persistence, and concurrent Blob updates. [Dashboard service tests](../src/app/features/dashboard/dashboard.spec.ts) · [API tests](../mock/api.test.mjs) |
| Forms & Validation | 15/15 | The policy editor checks premiums, date order, and policy numbers. Its asynchronous duplicate check excludes the current policy on edit. Unit and browser tests verify rollback after a failed save and preservation of the draft. [Account tests](../src/app/features/account/account.spec.ts) · [Browser tests](../e2e/policies-and-replies.spec.ts) |
| UI/UX & A11y | 13/15 | All six captures fit their viewport widths. Tests cover arrow-key queue selection, focus restoration, direct editor links, and filter restoration. Native controls are usable by keyboard. Small white labels on the reference blue have a calculated contrast of 3.68 to 1. Font metrics and some table column widths visibly differ from the originals. [Design notes](../docs/design.md) |
| Code Quality | 14/15 | The Angular app builds with strict compiler settings and the original bundle budgets. ESLint passes for the app and browser tests. The JavaScript mock API has runtime checks and tests, but sits outside the lint target. [Compiler settings](../tsconfig.json) · [Lint configuration](../eslint.config.mjs) |
| Testing | 9/10 | All 18 Angular tests, six mock API tests, and eight Playwright tests passed locally. The browser suite runs in Chromium. Screenshot comparison is manual, so CI can catch layout overflow without catching every discrepancy in color or spacing. [Browser coverage](../e2e/workspace.spec.ts) · [Delayed mobile navigation](../e2e/dashboard-fragments.spec.ts) |
| CI/DevEx/Polish | 5/5 | The repository has a lockfile, a reproducible seed, documented startup commands, a public application link, and an Ubuntu workflow that runs lint, tests, build, and Playwright on pushes and pull requests. The workflow retains screenshot artifacts. [README](../README.md) · [Workflow](../.github/workflows/checks.yml) |

## Production verification

The public demo passed a browser test that edits a policy, reloads the account, posts a reply, and verifies that the reply survives another reload. A second browser context saw the original policy premium. The same workflow on GitHub Actions also checks linting, compilation, the mock API, and browser behavior. [Live demo](https://diceus-task.vercel.app/dashboard) · [CI runs](https://github.com/IMorkovkaI/diceus-task/actions/workflows/checks.yml)

## Visual review

Each link opens a full-page PNG. Playwright used a fresh browser context, waited for the seeded Maritime account and web fonts, and checked that the document width fit the viewport.

| Viewport | Dashboard | Maritime account |
| --- | --- | --- |
| Desktop · 1920 × 1384 | [1920 × 1384](screenshots/dashboard-desktop.png) | [1920 × 3859](screenshots/account-desktop.png) |
| Tablet · 820 × 1180 | [820 × 1661](screenshots/dashboard-tablet.png) | [820 × 3736](screenshots/account-tablet.png) |
| Phone · 390 × 844 | [390 × 2134](screenshots/dashboard-phone.png) | [390 × 5495](screenshots/account-phone.png) |

At 1920 px, the Dashboard matches the reference page height and card arrangement. The Account capture is four pixels taller than its reference. Its policy strip, status row, Winnability panel, message columns, and bottom table follow the original order. Pagination and the policy creation control account for some differences in the table toolbars. [Dashboard reference](../public/DASHBOARD.svg) · [Account reference](../public/ACCOUNT.svg)

On phones, sections stack in reading order. Tables and the policy strip scroll horizontally inside their own regions. The desktop references contain outlined text, and Manrope produces slightly different wrapping in dense tables and message previews.

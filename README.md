# Underwriting workspace

This Angular demo follows a commercial insurance underwriter from the morning work queue to a policy renewal. Arthur starts on the Dashboard with 12 assigned tasks. He can check the portfolio’s loss ratio against its target or look up an account by name, broker, or line of business.

Open **Maritime Logistics Corp** to see what’s due before renewal. The account flags an outstanding marine survey and lists expiring and renewal premiums side by side. Edit the Marine Cargo premium or reply to a broker’s message, then reload to see your changes.

[Live Dashboard](https://diceus-task.vercel.app/dashboard) · [Maritime Logistics account](https://diceus-task.vercel.app/accounts/maritime) · [GitHub repository](https://github.com/IMorkovkaI/diceus-task)

## Run it locally

Use Node.js 22.12 or newer in the 22.x line. The lockfile pins Angular and Angular CLI to 21.2.8.

```sh
npm ci
npm run start:api
```

Leave the API running. In a second terminal, start Angular.

```sh
npm start
```

Open [the local Dashboard](http://localhost:4200/dashboard). The development server proxies `/api` to the mock server on port 3001. A fresh browser session starts from `mock/seed.json`. Edits survive a page reload and a server restart. A separate browser profile gets its own copy. The local server keeps changes in the ignored `.angular/mock-api` directory.

## Walk through a renewal

1. Search for **Maritime** in My accounts. Change the status or sort order and reload. The URL keeps the same view. The browser’s Back button takes you back to it after opening the account.
2. Open **Maritime Logistics Corp**. In the bottom Policies table, use the action at the end of the Marine Cargo row to edit its renewal premium. The editor checks the policy number for duplicates and the expiration date against the effective date. Saving updates the summary card and table total.
3. In Communication, open an attachment or reply to a renewal message. Reopen the thread after reloading to see the reply.
4. Open **AR** in the top-right corner and switch to **Viewer**. You can still read the account. Editing requires the underwriter role, including when you open an editor URL directly.

## Where the state lives

The two feature routes load independently. A resolver fetches account details before the Account page opens. Angular Signals suit local state such as the open dialog, selected message, and derived policy totals. Dashboard filters, sorting, queue tabs, grouping, and pagination live in the URL so someone can bookmark a particular view.

Typed data-access services own the HTTP calls. RxJS `switchMap` cancels superseded queries. `shareReplay` shares reads, and writes invalidate the affected records. A mock authorization interceptor attaches the chosen role and turns request errors into visible feedback. A failed policy save restores the previous values and leaves the draft in the dialog for another attempt.

The local API uses `json-server`. The Vercel function uses the same seed and request handlers with a private Blob store. An HTTP-only cookie identifies each reviewer’s dataset. Conditional writes preserve edits made in different tabs. The role switch is a demonstration of routing and permissions, suitable for fictional account data.

## Run the checks

From the repository root, install the locked dependencies and the Chromium version Playwright uses.

```sh
npm ci
npx playwright install chromium
```

Run these in one terminal. Playwright starts Angular on port 4200 and the API on port 3001, or reuses them if you already have the app open.

```sh
npm run lint
npm test
npm run build
npm run e2e
```

`npm test` runs the Angular component, service and pipe tests, followed by the Node API tests. To watch a browser test step by step, run `npx playwright test --ui` and choose a test. To run just the accessibility checks on both pages and their editor dialogs, use `npx playwright test e2e/accessibility.spec.ts`.

The browser suite saves full-page captures of both screens at 1920, 820 and 390 px in `test-results/`. A failed browser test leaves a trace there. Open it with `npx playwright show-trace <path-to-trace.zip>`.

On Windows and on the Ubuntu CI runner, Playwright compares all six captures with the reviewed images in `evals/screenshots/`. A mismatch leaves an expected image, an actual image and a diff in the test output. On macOS, the suite captures the same pages and checks the desktop table positions against the original SVGs. [Visual assessment](evals/assessment.md)

## Design choices and remaining work

The two reference SVGs determine the desktop layout. Manrope supplies the typeface because the references contain outlined lettering. The small-screen layout stacks panels and gives wide tables their own scroll region. Account totals are calculated from the records, so editing a policy changes the displayed figures. [Design notes](docs/design.md) · [Rubric and screenshots](evals/assessment.md)

Quick actions create work items or attach a document for review. The Broker, Organization, and Admin destinations are disabled because their screens fall outside the assignment. A production rollout would need authenticated users and a real policy system in place of the demo role and seeded API.

OpenAI Codex helped interpret the assignment brief and reference screens, implement the Angular components and API, write tests, and draft this README. Playwright and Chromium supplied the browser checks and screenshot captures.

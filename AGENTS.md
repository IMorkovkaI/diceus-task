# Description

This assignment recreates two screens used by a commercial insurance underwriter. The Dashboard helps the underwriter triage work across accounts. The Account page brings one customer’s policies, compliance checks and broker correspondence together for a renewal review.

Build both screens with standalone Angular components, dependency injection and SCSS. Use the seeded mock API for account records so a reviewer can change a policy premium, reload the page and see the updated total. The supplied SVGs set the desktop layout. [Dashboard reference](public/DASHBOARD.svg) · [Account reference](public/ACCOUNT.svg)

## Stack
- Angular 21.2.8
- Strict Typescript
- Standalone components
- SCSS and CSS custom properties
- Reactive Forms
- Angular Testing Library
- Playwright

# Requirements
## Component-wise:
1. Dashboard (main screen)
• Navigation bar (active tab Dashboard)
• Work Queue with tabs + table
• Portfolio Goals with progress indicators
• Quick Actions with buttons
• Market Intelligence with news items
• My Accounts table with filters, triage, statuses, and colors
2. Account page (account screen)
• Header with account name + general info
• Blocks:
- Performance Metrics
- Policies
- Account Status & Compliance
- Winnability (graphs + recommendations)
- Communication (messages, attachments, replies)
- Policies Table (bottom section)
## Features (Angular)
- organize code into core, shared and feature-specific folders;
- lazy-load Dashboard and Account feature routes;
- scope state to the owning feature;
- use Signals for synchronous and derived state;
- use RxJS for asynchronous request orchestration;
- use URL query parameters as the canonical Dashboard filter state;
- keep HTTP access inside data-access services;
- implement cancellation, error recovery and cache invalidation;
- start from mobile version first;
- standalone components;
- project should be available for keyboard navigation;
- testing: unit tests for components, services, pipes; Angular Testing Library - optimal case; e2e with Playwright;
- use Mock API (json-server) with providing a seed.

## Design system
Analyze screenshots, establish design system, extract following into docs/design.md with following categories
• layout
• spacing
• typography
• colors
• components
• shape
• responsiveness
• interaction
- Match the original screenshots
- Use shared design tokens
- Do not introduce unrequested visual elements

# Limitations
- Do not weaken TypeScript + ESLint settings;
- Do not modify tests or evaluation thresholds to conceal defects;
- Report incomplete requirements explicitly;
- The project should be strictly structured (/core, /shared, /features);
- All code, documentation must be in English;

# Evaluation
Use evaluation from /evals to calculate the quality of the solution based on:
- functionality
- Angular practices
- quality
- rubric(point-system, 100pts):
    • Architecture & Modularity — 20
    • Data Layer & RxJS — 20
    • Forms & Validation — 15
    • UI/UX & A11y — 15
    • Code Quality (TS, lint, structure) — 15
    • Testing (unit + e2e) — 10
    • CI/DevEx/Polish — 5
Use Playwright with screenshot capture for visual assesement of the components

# Example of solution
Example of UI displayed in /public (ACCOUNT.svg + DASHBOARD.svg). Guide through evaluation(/evals) to match the screenshots of Dashboard and Account.
A task is complete only when its acceptance criteria are satisfied, relevant tests pass and no known regressions have been introduced.
The solution itself should be deployed to Github and after to Vercel as diceus-task.

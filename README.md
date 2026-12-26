# Persian Sort Contract

An offline React + TypeScript lab showing why a frontend table's displayed record count is not enough to validate offset pagination. It compares a code-unit string comparator with an explicit Persian locale comparator, then changes the sort policy **between requests** to expose lost and duplicated record IDs.

This is a fictional 16-record dataset, not a benchmark of Iranian software or a bug reproduction for any upstream project. The mock API is an in-memory deterministic function; no real backend, database, network call, or customer data is involved.

## Run locally

Requires Node.js 24+ with Persian ICU data. On Windows, use `npm.cmd` if PowerShell blocks the script wrapper.

```sh
npm ci
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

`npm run dev` starts the Vite development server. `npm run build` creates a standard production build and an independent file `dist/persian-sort-contract.html`, which can be opened in an offline browser with no server. Dependencies are not fetched at runtime. To use an already installed Chromium, set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to an executable path before running the browser tests.

## Contract

- A record is identified by its immutable ID, not its visible label.
- The example's intended comparator is `Intl.Collator('fa-IR', { usage: 'sort', sensitivity: 'base' })`, followed by ascending ID using a deterministic code-unit comparator. The runtime locale is displayed; lack of support invalidates a pass.
- Each simulated API request orders the full fixed dataset before applying offset + page size. Baseline uses the same policy for all requests.
- Code-unit-only sorts every request consistently, so coverage is complete but the expected Persian sequence differs.
- Locale drift uses Persian for page 1 and code units for remaining pages.
- Tie drift uses ascending ID for page 1 and descending ID on equal names on remaining pages. Duplicate label values are legitimate distinct records.

With page size 4, the expected negative controls are:

| Mode | Rows | Unique IDs | Duplicated | Missing | Coverage | Order |
| --- | ---: | ---: | --- | --- | --- | --- |
| Stable Persian + ID | 16 | 16 | — | — | pass | pass |
| Code-unit only | 16 | 16 | — | — | pass | fail |
| Locale drift | 16 | 15 | C04 | C11 | fail | fail |
| Tie drift | 16 | 15 | C04 | C07 | fail | fail |

The audit compares full expected/actual sequences, duplicate/missing/unexpected IDs and per-position mismatches. It does not assert that a locale-unaware but stable comparator always drops data. Duplicates and missing rows in this simulation occur because the policy changes between page requests.

Production offset pagination additionally requires a stable data snapshot and consistent filters, collation, sort and unique tie-breaker. The expected contract must match the application's domain rules and actual API or database. Different ICU/CLDR versions or custom collations can differ. This example does not validate a real database, cursor pagination, synchronization with concurrent inserts/deletes, screen-reader behavior, or every Persian sorting requirement.

## Source and verification

- `src/contract.ts`: deterministic sorting, mock pages, independent ID audit.
- `src/main.tsx`: Persian RTL dashboard, scenario and page controls, side-by-side pages, long trace.
- `tests/contract.test.ts`: fixed expected sequence, positive and negative controls, input edge cases.
- `tests/browser.spec.ts`: offline built file at 1440, 390 and 320 CSS pixels, keyboard interaction, navigation, no horizontal overflow.
- `scripts/standalone.mjs`: inlines Vite bundle for file delivery.

Sources motivating this exercise (historic reported issues, not claims that current releases are broken):

- [AngularJS #14455 – Persian orderBy](https://github.com/angular/angular.js/issues/14455)
- [Elasticsearch #32977 – Persian sorting](https://github.com/elastic/elasticsearch/issues/32977)
- [ICU collation concepts](https://unicode-org.github.io/icu/userguide/collation/concepts.html)

AI assisted with implementation, test design, test execution and documentation. No production data was used.

### Verified local run (2026-12-26)

- Node.js 24.24.0, React 19.3.1, TypeScript 5.9.3, Vite 8.4.6.
- Node tests: 14/14 passed.
- Type checking and production build: passed.
- Playwright 1.66.1, Linux Chromium 158.0.8127.0: 15/15 passed (five scenarios each at 1440, 390 and 320 CSS pixels).
- Separate offline visual checks at all three widths recorded no HTTP requests, JavaScript/console errors or horizontal overflow in the tie-drift trace with details expanded.

Firefox, WebKit, Windows, physical mobile devices and assistive technology were not tested.

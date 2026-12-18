# Budgee Frontend: Changes & Roadmap

Last updated: 2026-12-02 (see "Latest pass" at the end; sections 2-8 are historical notes and mention axios, Recharts and react-icons, which are gone). Scope: `frontend/` (React 19, Vite 8, Tailwind 4, React Router 7).
Status: lint, format check, unit tests and production build pass in CI.

## 1. Structure

```
frontend/src/
  main.jsx
  app/                 App.jsx (routes, guards, dev auto-login) and shell/ (AppShell top bar, floating dock, QuickAddDialog, ShellContext)
  features/
    auth/              AuthModal, AuthForm, ProfilePhotoSelector, UserContext, useUserAuth
    dashboard/         Home page, Breakdown, utils (dailyTotals, topBreakdown), useDashboard
    income/  expense/  page, add/edit form wrapper, thin data hook over shared/hooks/useTransactions
    landing/           Landing page, mockups, FAQ
    theme/             ThemeProvider (modes, accents, dark style, view-transition reveal), ThemeControls
  shared/
    ui/                Button, Input, Modal, DeleteAlert, EmptyState, PageHeader, StatCard, TransactionForm/List/View, primitives/ (shadcn)
    charts/            TrendBars, Sparkline
    hooks/             useTransactions (shared income/expense data layer)
    lib/ utils/        cn(); axiosInstance, apiPaths, helper (INR formatting), downloadUtils, uploadImage
frontend/dev/          mock-server.mjs + run-mock.mjs (npm run dev:mock)
```

Layering: `shared/` never imports `features/`; `app/` wires features together.

## 2. Done so far

### Auth and session (pairs with backend short-lived tokens)

- `shared/utils/axiosInstance.js`: `withCredentials: true` so the httpOnly refresh cookie is sent. On a 401 it calls `POST /auth/refresh` once (one shared in-flight promise for concurrent requests), stores the new access token, and retries the original request. Logs out only if the refresh fails. Login, register, refresh and logout are excluded from the retry.
- `shared/utils/apiPaths.js`: `AUTH.REFRESH`, `AUTH.LOGOUT`, `INCOME.INCOME_OVERVIEW`, `EXPENSE.EXPENSE_OVERVIEW`.
- `app/shell/AppShell.jsx` (profile menu): logout also calls `POST /auth/logout` (fire-and-forget) to clear the cookie.
- Signup registers first, then uploads the profile photo with the new token (the upload endpoint requires auth). A failed upload shows a toast but doesn't block signup.
- Email fields in the login and signup forms are `type="text"` (the browser's built-in email validation was blocking login). The app's own `validateEmail` still runs, and the email is trimmed before validation and sending.
- `useUserAuth`: only a 401 logs out and redirects. Network or server errors keep the session and show a toast. Previously they redirected to `/login`, where the public-route guard sent the user straight back, producing a redirect loop.

### UI redesign (branch `redesign/ui-revamp`)
- Tokens in `src/index.css`: warm paper / warm ink palette, 16-32px radii, soft shadows; the dashboard hero is always a dark "ink" card (`--dashboard-hero-*`).
- Type: Bricolage Grotesque (`font-display`, `type-*` utilities, money figures) + Inter for text and the rupee sign.
- Shell: floating sidebar panel (desktop), floating pill dock with a round add button (phones), ink-filled active states.
- Icons: Lucide through `shared/utils/icons.jsx` (names unchanged); spinner and GitHub stay as raw paths.
- Charts: round-capped donut, pill bars, dashed grid, ink tooltip.

### Money and INR

- `shared/utils/helper.js`: `formatINR` (`Intl` en-IN, ₹, always 2 decimals, lakh/crore grouping) replaces `addThousandSeparator`. `formatINRCompact` gives axis labels (₹1.5K, ₹2.3L, ₹1.2Cr).
- Applied to dashboard cards, transaction cards, all chart tooltips and Y-axes.
- Amount inputs use `step="0.01"`, `min="0.01"`, and labels read "(₹)". Whole-rupee amounts now show as ₹1,000.00.

### Data flow fixes (audit items 1-8)

- **Validation failures** in `useIncome` and `useExpense` return `false` (they used to return the toast id, a truthy value, which closed the modal and discarded input).
- **Add** no longer refetches the list inside the hook. The Income and Expense pages refetch page 1 and the overview; the dashboard quick-add doesn't fetch lists it never shows.
- **Skeleton only on first load** (`loading && data.length === 0`), so lists and charts stay mounted across refetches and the export range isn't reset.
- **Overview charts use all data** in the window via `GET /income/overview` and `GET /expense/overview` (daily totals), not the current page of 20. Built with `prepareOverviewData`. The pages refetch the overview after every add, edit and delete.
- **Stale responses ignored**: list and overview requests are tagged, and only the latest one updates state or loading.
- **Dashboard** `loading` starts as `true`, so there is no ₹0.00 flash on first render.
- **Add/edit forms** are real `<form>`s: Enter submits, a double-submit guard shows "Saving...", and the date defaults to today in local time. (The old emoji picker is gone: icons are automatic, see the last section.)

### Export date range

- `shared/ui/ExportRange.jsx` (optional From/To dates, inclusive). `IncomeList` and `ExpenseList` keep the range and pass it to `onDownload`.
- `useIncome`, `useExpense` and `downloadUtils` send `from` and `to` as query params (omitted when empty).

### Housekeeping (done)

- Folder structure reorganised by feature (section 1). Filename typos fixed (`ExpenseTransactions.jsx`, `IncomeTransactions.jsx`). `CustomAutBarChart.jsx` and the GitHub star button are gone.
- Theme applied by an inline script in `index.html` before first paint (no light flash), plus `theme-color`.
- `lint_output*.txt` no longer tracked.

## 3. Pending manual steps

- [ ] `cd frontend && npm i && npm run lint`, then fix anything reported.
- [ ] Browser smoke test: signup with and without a photo, login, let the access token expire (or delete it from localStorage) and confirm a request refreshes silently, logout, add/edit/delete income and expense (check the overview chart updates), export with and without a date range, INR formatting on cards, tooltips and axes.
- [ ] Verify the exported Excel file shows ₹ with lakh/crore grouping.
- [ ] Untrack `frontend/.env` (`git rm --cached frontend/.env`) and confirm it holds no secrets. It is still tracked.
- [ ] Deploy frontend and backend together (an old frontend cannot refresh tokens, so users would be logged out after 15 minutes).

## 4. Known gaps

- **Third-party cookies (fixed):** the API is now called same-origin through a Vercel rewrite (`/api/:path*`), so the refresh cookie is first-party. Requires deleting `VITE_BACKEND_URL` in Vercel and setting `TRUST_PROXY_HOPS=2` on Render (see README, "Same-origin API").
- **Frontend CSP** is now set in `vercel.json` (allows the API origin, Google Fonts and `https:` images). Update the `connect-src` origin if the API URL changes.
- Access token is still in `localStorage` (15-minute XSS exposure window). Route guards check only that a token exists.
- `AppShell` renders only the top bar until the user loads, so a reload shows a blank page. User data isn't kept between reloads.
- `Modal`: no focus trap, doesn't restore focus on close, doesn't lock body scroll, closes on overlay click (discarding form input).
- `Input`: labels aren't linked to inputs (no `htmlFor`/`id`), and it can't pass `inputMode` or `autoComplete`.
- Historical: the old `EmojiPickerPopup` stored a third-party CDN image URL; it has been removed.
- `ProfilePhotoSelector`: unlabeled icon buttons, no client-side 2MB size check.
- Download is disabled when the visible page has no rows, so a date range with no matches on the current page can't be exported.
- Page changes don't scroll back to the top. The list shows old rows during a page change with no loading indicator.
- `axiosInstance` timeout is 10s, shorter than a Render cold start (users may see "Request timeout" on the first request).
- `BASE_URL` fails silently if `VITE_BACKEND_URL` is unset.
- Income and expense hooks, pages, forms and lists are near-duplicates.
- A date stored as `00:00Z` shows a day early for users west of UTC (fine for India).
- `NotFound` and the loading fallback in `App.jsx` use hard-coded light-theme colours.
- `index.css` is one large file. No automated tests.

## 5. Roadmap (suggested order)

1. **Accessibility pass:** modal focus trap and focus restore, labelled inputs, keyboard support for the emoji picker and profile menu, `aria-live` for toasts, chart data-table fallback.
2. **Loading and error UX:** blank-page fix in `AppShell` (skeleton while the user loads), a longer timeout or "waking the server" message for cold starts, retry buttons, per-route error boundary, subtle loading state during page changes.
3. **Cookie-safe deployment and frontend CSP:** same domain or Vercel `/api` rewrite, then a `vercel.json` CSP. Then consider keeping the access token in memory only (first load calls `/auth/refresh`).
4. **Dedupe income/expense:** one generic transactions hook, list, form and page parameterised by type.
5. **Cursor pagination:** `(date, _id)` cursor and "Load more" in the data hooks (pairs with the backend roadmap).
6. **Server-state library:** TanStack Query for caching, request dedupe and refetch-on-focus, replacing the hand-written hooks and manual refetches.
7. **Shared form validation:** amount at most 2 decimals, max lengths matching the backend (label 100, icon 200, name 100, password 8-72).
8. **Tests:** Vitest and Testing Library for `formatINR`, `formatINRCompact`, `prepareOverviewData`, the axios refresh interceptor and the forms. Playwright for the auth and CRUD flow.
9. **Performance:** list virtualisation for long lists, memoised chart data, bundle analysis.
10. **Currency settings:** `formatINR` is the single formatting point. If multi-currency is added, read `currency` from API responses (already returned) and pass it to `Intl.NumberFormat`.

## 6. Key files

| Area                       | File                                                                                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| HTTP client, token refresh | `frontend/src/shared/utils/axiosInstance.js`                                                                                         |
| API route constants        | `frontend/src/shared/utils/apiPaths.js`                                                                                              |
| INR formatting, dates      | `frontend/src/shared/utils/helper.js`                                                                                                |
| Excel download             | `frontend/src/shared/utils/downloadUtils.js`                                                                                         |
| Export popover             | `frontend/src/shared/ui/TransactionsView.jsx`                                                                                        |
| Data hooks                 | `frontend/src/shared/hooks/useTransactions.js`, `features/{income,expense,dashboard}/hooks/*`, `features/auth/hooks/useUserAuth.jsx` |
| Routing, guards, app shell | `frontend/src/app/App.jsx`, `frontend/src/app/shell/*`                                                                               |
| Auth forms                 | `frontend/src/features/auth/components/*`                                                                                            |
| Charts                     | `frontend/src/shared/charts/*`                                                                                                       |

## 7. Environment variables

`VITE_BACKEND_URL` (API base URL; the only one used).

See also: [backend-changes-and-roadmap.md](backend-changes-and-roadmap.md).

## Latest pass (design and tooling)

- New app shell: slim top bar, floating dock with an Add button, single quick-add dialog (expense / income switch), page transitions.
- New pages: Overview (balance hero, sparklines, 30-day spend with week-over-week badge, top categories, income sources, recent activity), shared Income/Expense screen (stats, trend chart, list, export popover, pagination).
- shadcn/ui primitives (button, input, label, dialog, tabs, accordion, card, dropdown, popover, skeleton, badge) on Radix.
- `useIncome`/`useExpense` now wrap one `useTransactions` hook (about 300 fewer duplicated lines).
- Emoji picker is lazy-loaded (about 330 kB off the first load).
- Security: dependency audit clean on the frontend; CSP and other headers in `vercel.json`; theme bootstrap moved to `public/theme-init.js` so inline scripts can be forbidden.
- Tooling: root scripts, `.nvmrc`, `.editorconfig`, `.env.example` files, Prettier ignore files, unit tests (`npm test`), GitHub Actions CI.
- Local dev: `npm run dev:mock` (mock API, auto-login) and a loopback-only `dev-login` route on the backend.

## 8. Open items

- Search/filter on Income and Expense needs a backend query parameter (lists are server-paginated).

## Audit pass (data, shell, accessibility, resilience)

- **Dashboard data:** `GET /dashboard` now returns whole-window aggregates (`daily` per calendar day in the caller's `?tz=` zone, and `breakdown` per category/source) next to the 10-row display list. Charts, top categories and trend lines no longer under-count; `dev/mock-server.mjs` returns the same shape.
- **Shell:** `AppShell` is a layout route with `<Outlet />`, so the top bar, dock (animated indicator) and quick-add dialog persist across tab changes.
- **Accessibility:** axe reports no violations on the landing page, auth modal, dashboard, income, expense and add dialog in light and dark. Fixes: contrast-safe accent/text tokens and avatar colours, a screen-reader copy for animated numbers, heading order, visible-text-in-name on the profile button.
- **Resilience:** route-aware `ErrorBoundary` with a reload/go-home screen; a stale tab after a deploy reloads once to pick up the new chunks.
- **Session storage:** the access token is now memory-only (`shared/utils/tokenStore.js`); `localStorage` keeps just a non-secret `budgee-session` hint so signed-out visitors skip the refresh call. On load, `bootstrapSession()` restores the session from the httpOnly refresh cookie. Consequence: a page reload now needs the refresh cookie immediately, so browsers that block third-party cookies (Safari/ITP, some Chrome settings) will sign users out on every reload while the frontend (Vercel) and API (Render) are on different sites. Fix: serve both under one registrable domain, or proxy `/api` through Vercel rewrites. Other tabs keep their in-memory token until it expires (15 min) after a logout elsewhere.
- **Performance pass:** Recharts removed; `shared/charts/TrendBars.jsx` is a dependency-free responsive SVG chart (hover/touch tooltip, nice axis ticks, privacy-aware labels, reduced-motion safe). Fonts are self-hosted (DM Sans + Inter, latin and latin-ext only, via `@fontsource-variable`), so there are no Google Fonts requests and the CSP no longer allows them. The emoji picker is excluded from the service-worker precache and cached on first use. Precache dropped from about 2.1 MB to 1.6 MB; the JS needed for the dashboard went from about 275 kB to about 193 kB gzipped.
- **Tooling pass:** backend unit tests (`npm --prefix backend test`: money conversion, timezone guard, NoSQL sanitiser) run in CI; one of them caught a real rounding bug in `toCents` (1.005 became 100 paise instead of 101), now fixed. `docker-compose.yml` provides a local MongoDB (`npm run db:up`); `.github/dependabot.yml` groups weekly minor/patch updates for both packages and monthly Actions updates.
- **Same-origin API:** `BASE_URL` defaults to `''`; `vercel.json` rewrites `/api/:path*` to the backend; `vite.config.js` proxies `/api` in dev and preview (`VITE_DEV_API_TARGET`, default `http://localhost:8000`; the mock runner sets it). The backend reads `TRUST_PROXY_HOPS` for the real client IP. This removes the Safari/ITP sign-out-on-reload problem introduced by the memory-only token, and drops CORS preflights.
- **Features:** `useTransactions` keeps a merged filter set (`applyFilters` / `clearFilters`, `summary`); `TransactionsView` has a debounced search box, sort, amount popover and "clear filters" with a result count and total. New `features/budget/` (hook, card, form) renders monthly budgets on the dashboard. The mock server implements the same filters and budget endpoints.
- **Bug fixed along the way:** the trend chart stayed blank when its data arrived after the first render (Expense page); the resize observer now attaches whenever the chart element appears.
- **Recurring page** (`features/recurring/`): a fourth dock tab at `/recurring`. Create / edit / pause / delete rules, monthly-equivalent income and expense totals, and a toast when the API added scheduled transactions on load. The mock server lists and edits rules but doesn't create transactions when they come due.
- **Automatic icons:** nobody picks an emoji any more. `shared/utils/emoji.js` maps what a transaction is called to an emoji with whole-word rules (Groceries -> 🛒, Rent -> 🏠, Salary -> 💼, Netflix -> 📺, plus Hinglish like Kirana and Bijli), and `shared/ui/ItemIcon.jsx` renders it for transactions, recurring rules, budgets and the dashboard breakdowns. Order of precedence: an old picked icon (image URL) if the row has one, then the derived emoji, then the name's first letter on a coloured tile. `emoji-picker-react` (about 330 kB) and its service-worker special-casing are removed, and the add/edit forms no longer have an icon field. The API now leaves `icon` untouched when a client doesn't send it, so editing never wipes an icon saved earlier.

## Latest pass (Material 3, layout, PWA)

- **Design system:** Material 3 tokens in `index.css` (tonal surfaces `--surface-low/--surface/--surface-muted/--surface-raised`, accent-tinted neutrals, `--radius-card`, emphasized easing, state-layer utility, type-scale classes). Primitives restyled: pill buttons, floating-label text fields, filter chips with a check, switch with a check thumb, segmented control, tonal cards, dialogs and menus.
- **Icons:** `react-icons` is removed. `shared/utils/icons.jsx` holds Material-style SVG paths as `IconX` components, used for every icon including landing and charts.
- **Adaptive layout:** `DeviceProvider` picks `tabs` (under 768px), `rail` (768 to 1023px) or `sidebar` (1024px and up) and exposes `isPwa`, `isMobileWeb`, `isDesktop`, `isTouch`. `app/layout/` has `TabBar`, `Rail`, `Sidebar`, `TopBar`. The logo link is disabled on mobile and in the installed app, and a tab change scrolls to the top.
- **Pages:** Settings (appearance, hide amounts, change password, app lock, haptics, categories, Excel export), Categories (create, rename, recolour, merge, delete; no emoji picker, colour chips instead), Recurring with search and sort on one row. Income and Expense put search, category and sort on one row; focusing search expands it to full width and shows a clear button. Profile can be edited (`EditProfileDialog`) and the password changed (`ChangePasswordDialog`).
- **Charts:** `shared/charts/{chartConfig,ChartEmpty,TrendBars,Donut}`; one height (`CHART_HEIGHT`), one empty state, trend charts fixed to the last 30 days.
- **Loading:** skeletons in `shared/ui/skeletons.jsx` reuse the real cards, paddings and row heights so nothing shifts when data arrives (checked at phone, tablet and desktop widths). List data is cached in memory by `useLoader`.
- **API client:** `shared/utils/apiClient.js` (+ `apiClientCore.js`, tested) replaces axios: `fetch`, one shared token refresh on 401, plain-language errors through `errorMessage.js`.
- **PWA:** `beforeinstallprompt` is captured at import time (`usePwaInstall.js`); `InstallFab` is a floating bottom-right button with a 14-day dismiss cooldown, hidden once installed; the profile menu and landing page also have install buttons. The app icon is one fixed black tile with the mascot (no theme-dependent icons); the launch screen is black with the mascot and spinner, and iOS uses matching black startup images.
- **App lock:** `features/lock/` (PIN pad, lock screen, settings) restyled to Material 3.
- **Landing:** Material 3 landing page with feature rows, a highlights grid (budgets, recurring, install and offline, app lock), steps, FAQ, tonal CTA and a flush footer; the sticky mobile button hides at the footer. Mockups in `features/landing/components/Mocks.jsx` mirror the live app.

## Latest pass (import, onboarding, polish)

- **Import dialog** (`features/settings/components/ImportDialog.jsx`, Settings → Data): choose a file, review the editable preview (category, income/expense flip, untick rows, "Maybe repeat" badges), column picker when headers aren't recognised, plain-language notices (date format used, sign rule, guessed types, rows left out), template and "rows that can't be read" CSV downloads (`importFiles.js`).
- **Background save** (`importJob.js`): lives outside the dialog, so closing it or changing page doesn't stop the import. One toast reports importing then synced, with a 15-second Undo; open pages refresh on completion. A `beforeunload` prompt guards against closing mid-way; closing the app anyway stops it (rows already saved are skipped on retry). The fetch-based client has no upload progress, so the toast shows no percentage.
- **Home:** "Coming up" card for recurring expenses due within three days; photo prompt moved from sign-up to onboarding (a step, plus a dismissible banner).
- **Profile and notes:** edit name and photo (email fixed), change password; optional note on transactions, shown under the name.
- **Google button:** a placeholder holds the space until Google's own button settles, so it no longer changes shape after load.
- **Shape scale:** `--radius-tile` joins control/card/sheet; dialogs share one width; no one-off radii.

## Polish pass (sign-in, account, recurring, errors)

- **Google button** (`features/auth/components/GoogleButton.jsx`): Google's own button under the login and signup forms, hidden without `VITE_GOOGLE_CLIENT_ID`. `vercel.json` allows Google's script, frame and styles and uses `Cross-Origin-Opener-Policy: same-origin-allow-popups` so the popup can talk to the page.
- **Close account** (`CloseAccountDialog`): Settings, "Close account". Step one picks Deactivate (reversible) or Delete permanently; step two confirms with the password (or Google for linked accounts), and permanent deletion also asks for the word DELETE.
- **Make recurring:** the edit dialog of any transaction has a "Make recurring" button that opens the Recurring form prefilled; the entry counts as the first occurrence, so its date is locked and the rule starts at the next one.
- **Backdated recurring:** a past start date shows an "Add the entries since then" switch (on: all missed occurrences are created; off: it starts from the next one).
- **Amount messages:** `shared/utils/validation.js` (`amountProblem`) mirrors the server's wording, used by the transaction, budget and recurring forms, so "Amount can't be more than ₹100 crore" appears before any request is sent.
- **Session restore:** `bootstrapSession` retries transient failures (cold server) up to three more times and only signs out on a 401.

## TanStack Query pass (server state, pagination, insights)

- **Server state** lives in one `QueryClient` (`shared/query/`): `keys` (one place for query keys), global error/toast handling (a failed first load shows `ErrorState`; a failed refresh keeps the data and toasts; writes toast `meta.success` / `meta.failure`), `useAction` (writes through the mutation cache, never throws), `patchCache` / `patchLists` (optimistic edits with rollback) and `invalidateTransactionData` (dashboard, groups, budgets and transactions after any change). Login and logout call `resetClientData()`. Nothing is persisted to disk.
- **Replaced:** `useLoader`, `dashboardCache`, the category and group stores' own state, `prefetch` (now `features/transactions/prefetch.js`), `refreshKey` plumbing and the `pending`/`failed` tx events. Pull-to-refresh, reconnect and "back after a while" call `invalidateAll()`.
- **Transactions screen:** `useInfiniteQuery` per filter set with a server keyset cursor (`nextCursor`; `cursor` replaces `page`), "Load more" plus scroll auto-load. Add (`useAddTransaction`, still offline-queued), edit and delete update every loaded page at once and roll back on failure.
- **Add form:** one-tap recent amounts for the chosen category (`useRecentAmounts`, read from the cached list).
- **Home:** "Your week" (`weekRecap`: spend vs last week, no-spend days, biggest day, logging streak) and "What stands out" (`monthInsights`: month-end forecast, unusually big day, dominant category), both pure functions in `features/dashboard/insights.js` with tests. The insights card is hidden while amounts are hidden.
- **Sessions and uptime:** refresh cookie lasts 30 days, sliding. `.github/workflows/keep-warm.yml` pings `/health` every 10 min; the boot screen says so when the server is slow to wake.
- **Lockfile:** `package-lock.json` must only reference `registry.npmjs.org` (CI checks this); installing through an internal mirror rewrites the URLs, so re-check before committing.
- **Savings goals** (`features/goals/`): `useGoals` (query `['goals']`, optimistic add/take-out and delete), `GoalsCard` on Home under Budgets, `progress.js` (`goalProgress`: ratio, what's left, monthly amount to hit the date; tested). The mock server implements the same endpoints.
- **Bulk select** on Transactions: a "Select" button turns rows into checkboxes (max 100, ends when filters change); `BulkBar` offers "Change category" and "Delete" (confirmed, no Undo). `useTransactions.bulk` calls `POST /transaction/bulk` and invalidates the cached lists. Mock server implements it.
- **Error reporting:** the query client reports 5xx failures to `shared/utils/telemetry.js` (only when `VITE_TELEMETRY_URL` is set) tagged with the server's request id.
- **Saved filters** (`features/transactions/savedFilters.js`, `SavedFilters.jsx`): up to 8 per account in localStorage (`budgee-saved-filters-<userId>`), made from type/search/category/trip/amount/sort (dates excluded), auto-named, tolerant of corrupted storage (tested).
- **Get started checklist** (`features/dashboard/components/GetStarted.jsx`): four steps ticked from data already loaded (budgets, recurring rules, goals; the card only shows once there are transactions). Dismissal is stored per account (`budgee-get-started-<userId>`); it disappears once all steps are done.
- **Component tests (not yet added):** Vitest + Testing Library need new dev dependencies. Installing them through the internal npm mirror failed (404), so add them from a network that can reach `registry.npmjs.org`, then re-check the lockfile for non-public URLs before committing.
- **Accounts / net worth** (`features/accounts`): `useAccounts` (query `['accounts']`) feeds `AccountsCard` on Home under Goals: net worth, owned vs owed, and a list with add/edit/remove. Credit and loan balances show as negative.
- **Faster adding:** `frequent.js` turns the cached first page into up to 4 usual (name, amount) pairs (seen 2+ times) shown as chips in a new entry's form. `prefill.js` validates `name`/`amount`/`note` from `?add=` links and the PWA `share_target` (`title`/`text` -> note, first `Rs/₹/INR` amount -> amount); only the first open is pre-filled. Share target works in installed Chromium/Android apps only.
- **Transaction filters:** `ActiveFilters` shows what is narrowing the list (search, category, trip/group, amount) as chips you tap to remove, plus an Amount filter (min/max, validated: non-negative, min <= max). The API already supported `min`/`max`; amounts also count towards the "matching" summary. Saved filters already included them. The Excel download now uses the same filters as the list (search, category, trip, amount, dates).
- **Reminders** (Settings → Reminders): `usePush` (query `['push']`) reads `/push/config` and this device's subscription, `enable` asks notification permission, subscribes with the server's VAPID key and registers it; `update`/`disable` change or remove it. `public/push-sw.js` (pulled into the generated service worker with `workbox.importScripts`) shows the notification and opens an in-app path when tapped (paths only, never external URLs). Logging out calls `forgetThisDevice()` so a shared device stops getting the previous account's reminders. Status text covers unsupported browsers (iPhone needs the app on the Home Screen), a server without keys, and blocked permission.
- **Budget alerts switch** in Settings → Reminders (third option; the device is unsubscribed only when daily, weekly and alerts are all off). The notification opens `/dashboard#budgets`.
- **Net-worth trend:** `useAccounts` also loads `/account/history` (query `['accounts','history']`, refreshed with accounts); `AccountsCard` draws it with `TrendArea` once there are 2+ points. The chart is hidden if net worth was ever negative (the area chart has no negative axis).

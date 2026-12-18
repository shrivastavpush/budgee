# Budgee Backend: Changes & Roadmap

Last updated: 2026-11-22. Scope: `backend/` (Express 5, Mongoose 9, JWT, ImageKit).
Status: restructured and smoke-tested on Node 22 **without a database** (see section 6). Not yet verified against a live MongoDB. Local default Node (v16) cannot run the dependencies; use Node 22 (`nvm use 22`).

## 1. Structure and conventions

```
backend/
  server.js                      entrypoint: validate env, connect, listen, graceful shutdown
  scripts/                       migrate-amount-to-cents.js, check-nosql-sanitize.js
  uploads/                       legacy avatar files (served at /uploads)
  src/
    app.js                       createApp(): middleware + routes + error handling (no listen)
    routes/index.js              mounts module routers under /api/v1
    config/                      env.js (only place that reads process.env), db, redis, origins, imagekit
    middleware/                  auth (protect, requireTrustedOrigin), rateLimiter, sanitize, upload, errorHandler
    modules/
      auth/                      auth + upload controllers, routes, user.model
      income/  expense/          controller, routes, model (thin wrappers over the factory)
      transactions/              controller.factory (CRUD, export, overview), routes.factory, query helpers
      dashboard/                 controller, routes
    utils/                       money (cents/INR), amountSchema (zod money field), objectId (safe id parsing), tokens (JWT + refresh cookie), userResponse
    jobs/keepAlive.js            Render keep-alive ping
```

- Config comes from `env` only. `app.js` has no side effects. Each feature owns its model, controller and routes.
- Env is validated at boot (`validateEnv()` in `server.js`), not on import, so modules stay importable by scripts and tests.

## 2. Done so far

### Performance

- `protect` middleware: stateless JWT check (HS256), no DB lookup per request.
- Dashboard: 6 aggregations reduced to 2 (one `$facet` per collection).
- `.lean()` on list, update, delete and getUser queries. Stable sort `{date:-1,_id:-1}`.
- Indexes `{userId, date:-1, amountCents:1}` on Income and Expense, so dashboard totals and windows are served from the index.
- Login: plain `$eq` lookup uses the unique email index. A second, collation-based lookup runs only when the first finds nothing (older accounts whose email was stored with different casing).

### Reliability

- Duplicate-email race returns 400 (Mongo code 11000).
- No `error.message` leaked to clients (register, login, getUser, upload).
- Malformed or oversized bodies and Multer errors return 400, via the central `errorHandler`.
- Graceful shutdown (SIGTERM, SIGINT) closes HTTP, Mongo and Redis. Keep-alive timeouts 65s/66s, request timeout 30s.
- `unhandledRejection` is logged, `uncaughtException` exits so the process manager restarts.
- `/health` checks the Mongo connection (503 when down).
- Keep-alive ping drains responses and supports `http://` and `https://`.

### Security

- **Auth tokens:** 15-min access token (response body) plus 30-day sliding refresh token in an httpOnly cookie (`SameSite=None; Secure` in production). `POST /auth/refresh` rotates the cookie and checks the user still exists. `POST /auth/logout` clears it. Refresh and logout reject untrusted `Origin` (CSRF defence). Optional env `JWT_REFRESH_SECRET`.
- **NoSQL injection:** `mongo-sanitize` middleware on body, params and query. Auth queries use `{ $eq }` for email. IDs from JWT claims go through `toObjectId()` (plain valid ID strings only). `protect` rejects non-string or invalid ObjectId claims and refresh tokens used as access tokens.
- **Login hardening:** dummy bcrypt compare when the email doesn't exist (timing), non-string email or password rejected, name 100, email 254, password 8-72 characters.
- **CSP and headers:** Helmet with an explicit Content-Security-Policy for the JSON API (`default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`). `x-powered-by` disabled. JSON body limit 10kb.
- **CORS:** allowlist (`CLIENT_URL`, Vercel URL, localhost only outside production). The blanket preflight handler that allowed any origin was removed.
- **Secrets:** `JWT_SECRET` must be at least 32 characters or the server refuses to start.
- **Rate limits:** auth 20 failed attempts per 15 min per IP (successes don't count), API 600 per 15 min, upload 10 per hour. Redis store when `REDIS_URL` is set (shared across instances), otherwise in-memory.
- **Uploads:** `/auth/upload-image` requires auth, validates magic bytes (PNG/JPEG), 2MB limit, names files by user id, saves `profileImageUrl` on the user. Register ignores a client-supplied `profileImageUrl`. Uses the new `@imagekit/nodejs` SDK, created lazily so boot doesn't need ImageKit env vars.
- **Excel export:** capped at 50k rows, formula-injection escaping.
- **Input limits:** transaction label max 100 chars, icon max 200, amount max 1e12 rupees, date must be a string or number.

### Money and INR

- Amounts are stored as integer paise in `amountCents`. The API still accepts and returns decimal `amount`, plus `currency: 'INR'` (see `utils/money.js`).
- Dashboard sums run in cents and divide at the end.
- Excel export: column "Amount (INR)" with an Indian-grouping number format (lakh/crore).
- **Run `node backend/scripts/migrate-amount-to-cents.js` before deploying.** It is idempotent and leaves the legacy `amount` field in place for rollback.

### Endpoints added or changed

| Endpoint                                                        | Notes                                                                                                                                    |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /auth/refresh`, `POST /auth/logout`                       | Refresh-cookie session                                                                                                                   |
| `GET /income/overview?days=60`, `GET /expense/overview?days=30` | Daily totals (`[{date, amount}]`, bucketed in IST, max 365 days) for the overview charts, so charts cover the whole window, not one page |
| `GET /income/downloadexcel`, `GET /expense/downloadexcel`       | Optional `?from=YYYY-MM-DD&to=YYYY-MM-DD`, both inclusive. Invalid or reversed range returns 400                                         |
| `POST /auth/upload-image`                                       | Now authenticated                                                                                                                        |
| `GET /health`                                                   | DB-aware health check                                                                                                                    |

### Cleanup

- Duplicated income and expense controllers and routes replaced by `transaction.controller.factory.js` and `transaction.routes.factory.js`.
- One shared `toObjectId` (`utils/objectId.js`) and `amountSchema` (`utils/amountSchema.js`) instead of per-module copies.
- Unused `utils/pagination.js` and `utils/transactionValidation.js` deleted (staged).
- Restructured into `src/` feature modules (section 1).

## 3. Pending manual steps

- [ ] Remove the now-empty old folders `backend/{config,controllers,middleware,models,routes}` (`rmdir`).
- [ ] Set `"engines": { "node": ">=20" }` in `backend/package.json` and make the host use Node 22.
- [ ] Smoke-test against a real MongoDB: register, login, refresh, upload avatar (new ImageKit SDK), CRUD, dashboard, overview, export with and without range.
- [ ] Run the cents migration script before deploying, and verify document counts.
- [ ] Check index build time on large collections (new `amountCents` index).
- [ ] Set `NODE_ENV=production` and `CLIENT_URL` on the API host, otherwise the refresh cookie won't be `SameSite=None; Secure` and CORS rejects the frontend.
- [ ] Set `REDIS_URL` in production for shared rate limiting.
- [ ] If OX still flags "Missing CSP Header" on `server.js`, mark it a false positive: Helmet and the CSP live in `src/app.js`.

## 4. Known gaps

- No instant token revocation: access tokens live 15 min, refresh tokens 30 days, sliding (stateless; logout only clears the cookie). Add a `tokenVersion` to revoke.
- Safari and other browsers that block third-party cookies can break refresh while the frontend (Vercel) and API (Render) are on different sites. Fix: one registrable domain, or proxy `/api` through Vercel rewrites.
- Dashboard totals are still computed per request (index-covered). Slows at very large per-user volumes.
- Rate-limit store is per instance unless Redis is configured.
- `/uploads` static route kept for legacy files. Helmet's default `Cross-Origin-Resource-Policy: same-origin` may block the frontend from loading them cross-origin.
- `PATCH` requires all fields (full-replace semantics).
- Money is integer paise but still a JS `Number` (safe up to roughly ₹9e13 in sums).
- Production has no request/access logs (morgan is dev-only).
- No automated tests (only `scripts/check-nosql-sanitize.js`).

## 5. Roadmap (suggested order)

1. **Multi-instance deploy**: 2+ instances behind a load balancer (PM2 cluster or containers), `/ready` endpoint, paid host (no sleeping), remove keep-alive cron, CDN or reverse proxy in front.
2. **Running totals**: `UserStats {userId, totalIncome, totalExpense}` updated with `$inc` on add, update and delete (transactions or outbox). Optional daily or monthly rollups.
3. **Redis caching**: dashboard cache per user (30-60s, invalidate on write), cached export, `tokenVersion` for revocation, `Cache-Control` on reads.
4. **Cursor pagination** on `(date, _id)` instead of skip/limit.
5. **Job queue** (BullMQ): Excel generation and image processing in workers, direct-to-ImageKit signed uploads, resize avatars.
6. **Resilience**: timeouts, retries with backoff and circuit breaker for ImageKit and Redis (limiter fails open), idempotency keys on `POST /add`, request IDs.
7. **Observability**: `pino` structured logs, Prometheus or Datadog metrics (p95, error rate, pool usage, event-loop lag), Sentry, OpenTelemetry, alerts.
8. **Validation and delivery**: zod/joi request schemas, `engines` lock, Dockerfile, CI/CD with `npm audit`.
9. **Database**: replica set with secondary reads for list and dashboard, shard on hashed `userId` only when needed, archival or TTL policy, explicit index migrations (don't rely on `autoIndex` in production), slow-query review.
10. **Quality**: supertest + mongodb-memory-server integration tests, k6/autocannon load test in CI.

## 6. Verification so far

Booted `createApp()` on Node 22 with no database and checked: `/` 200, `/health` 503, unknown route 404, protected routes 401, refresh without cookie 401, logout from an untrusted origin 403, operator-object email or password on login 400, token sign/verify, CSP header present, ESLint with no errors, `scripts/check-nosql-sanitize.js` passes. Nothing has been run against a live MongoDB or ImageKit.

## 7. Environment variables

Required: `MONGO_URI`, `JWT_SECRET` (32+ characters).
Optional: `PORT`, `NODE_ENV`, `CLIENT_URL`, `JWT_REFRESH_SECRET`, `IMAGEKIT_PRIVATE_KEY`, `RENDER_EXTERNAL_URL` (keep-alive), `MONGO_MAX_POOL`, `REDIS_URL`.

See also: [frontend-improvements.md](frontend-improvements.md).

## Request validation (zod)

- Every write and query goes through `middleware/validate.js` with a schema (`auth.schemas.js`, `transaction.schemas.js`, `dashboard.schemas.js`). Parsed values arrive as `req.valid.{body,query,params}`; controllers no longer hand-check input. Errors are `400 { message, errors: [{ path, message }] }` with field-specific messages (for example "Source is required"), and auth messages are unchanged.
- Schemas normalise as they validate: trimmed names, lowercased emails, amounts converted to integer paise, dates to `Date`, page/limit/days clamped, timezones checked against real IANA zones.
- `GET /income|expense/overview` now accepts `?tz=` (default `Asia/Kolkata`); the dashboard already did.
- Tests: schema unit tests plus `app.validation.test.js`, which exercises the real Express app over HTTP (no database needed because validation runs first). `npm --prefix backend test` runs in CI.

## Search, filters and budgets

- `GET /income|expense/get` accepts `q` (literal, case-insensitive match on source/category; the text is regex-escaped), `min`/`max` (rupees), `from`/`to`, and `sort` (`newest|oldest|highest|lowest`, each with an `_id` tiebreaker so paging is stable). The response adds `summary.totalAmount` for everything matching the filters, not just the page. Exports still honour `from`/`to` only.
- New `budget` module (`/api/v1/budget`): one monthly limit per user and category (unique on `userId + categoryKey`, max 50). `GET` computes this month's spend per category from expenses in the caller's timezone (`?tz=`, grouped on `YYYY-MM`), so limits reset on the user's 1st. Validated with zod like everything else.
- Not run against a real MongoDB in development here: try add/edit/list, filters, and budgets once with `npm run db:up`.

## Recurring transactions

- New `recurring` module. A rule (`Recurring`) stores type, name, paise amount, frequency, `anchorDay`, `nextRunAt` (UTC midnight), optional `endDate` and `active`. Start dates must be today or later (one day of slack for zones ahead of UTC) so creating a rule never silently backfills history.
- **Lazy materialisation, no scheduler:** `materializeDue(userId)` runs on `GET /dashboard`, the income/expense list and overview, and the recurring endpoints. It finds the user's active rules with `nextRunAt <= now` (indexed on `userId, active, nextRunAt`) and creates a real Income/Expense row per missed occurrence, so it works on hosts that sleep (Render free tier).
- **Exactly-once:** each occurrence is claimed with a compare-and-set on `nextRunAt` before the row is inserted, so concurrent requests cannot double-create; if the insert fails the claim is rolled back and retried next time. Catch-up is capped at 400 occurrences per rule per call. A rule past its `endDate` is deactivated.
- **Date maths** (`utils/recurrence.js`): weekly = +7 days; monthly/yearly keep the creation day-of-month and clamp in short months (Jan 31 -> Feb 28 -> Mar 31; Feb 29 -> Feb 28 in common years). Resuming a paused rule skips ahead instead of backfilling the pause.
- Tests (no database needed): date maths including leap years and month ends, schemas, the materialiser against in-memory models (idempotence, concurrency, end dates, rollback, weekly catch-up) and HTTP validation. Not run against a real MongoDB here: try creating a rule that starts today with `npm run db:up`.

## API response conventions

All shaping lives in `backend/src/utils/http.js`; controllers never hand-build an error body.

- **Errors:** always `{ message, code }`, plus `errors: [{ path, message }]` for validation (`code: 'VALIDATION_ERROR'`). Codes: `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `INTERNAL_ERROR`. Use `sendError(res, status, message)`; unexpected failures call `next(error)` and the central handler answers 500 with nothing internal.
- **Success:** data endpoints return the resource or a named collection (`{ data, pagination, summary }`, `{ items }`, the created row, `{ created, item }`). Actions with nothing to return use `sendMessage(res, 'X deleted successfully')` -> `{ message }`.
- **Status codes:** 200 ok, 201 created, 400 bad input, 401 not signed in, 403 not allowed, 404 not found, 409 conflict (taken email, duplicate category), 429 rate limited.
- **Client side:** `frontend/src/shared/utils/errorMessage.js` turns any of these (or a network failure) into one message; `notify` shows it; `useLoader` + `ErrorState` handle failed loads.

## Latest pass (accounts, categories, security)

- **Profile and password:** `PATCH /auth/profile` (name, email; 409 when the email is taken) and `POST /auth/change-password` (current password required, bumps `tokenVersion` so refresh cookies on other devices stop working). The password route uses the strict auth limiter.
- **Categories module** (`/api/v1/category`): list, create, rename/recolour, merge (moves the transactions, budgets and recurring rules of the source) and delete. Income and expense writes store the name as the category list spells it (`canonicalName`), and filters match it exactly (`exactName`).
- **Offline-safe adds:** income and expense accept an optional `clientId`; a retried write returns the existing row instead of duplicating it (unique index per user, race-safe).
- **Messages:** all user-facing error text lives in `MESSAGES` in `utils/http.js` and is written in plain language (for example "We couldn't find that expense"). Integration tests assert the `{ message, code }` shape.
- **Hardening:** API responses carry `Cache-Control: no-store`; CORS rejections are logged; upload and rate-limit failures use the same error shape; spreadsheet cells starting with `= + - @` are escaped in exports; exports cap at 50,000 rows.
- **Overview:** `GET /income|expense/overview` also accepts an explicit `from`/`to` (inclusive) instead of `days`, and buckets days in `?tz=`.
- **CI:** `npm run test:integration` runs against a real MongoDB in the backend job.

## Latest pass (import, notes, photo cleanup)

- **Import** (`modules/import/`): `POST /import` (multipart; preview or commit) and `DELETE /import/:batchId`. `import.parser.js` is pure and unit-tested: finds the header row, maps columns by name (or by the user's `mapping`), parses dates (day-first, month-first only if the file proves it, Excel serials, text months) and amounts (₹, grouping, brackets, Cr/Dr), and decides income vs expense (type column, debit/credit, Cr/Dr, sign, else the default). `import.categorize.js` turns a bank narration into a short category (keyword rules, else the first meaningful words) and keeps the full text as the note.
- **Safety:** files are limited to 2 MB, 5,000 rows, `.csv`/`.xlsx` only, with magic-byte checks; CSV is decoded as UTF-8; cells are stored as text. Previews use the normal API limit; commits use the upload limit (10 per hour).
- **Review and learn:** the preview returns every row; the client sends `edits` (category, type, skip) with the commit. Category edits are saved in `ImportMapping` (max 500 per user, removed with the account) and applied to later imports.
- **Repeats:** exact matches (name, amount, day) are skipped; same amount within a day under another name is returned as `maybe` and the client leaves it unticked.
- **Undo:** each commit tags its rows with `importBatch` (partial index per user); the batch can be removed in one call.
- **Notes:** `note` (max 200) on income and expense, searched with `q` and exported.
- **Photos:** the ImageKit file id is kept (`profileImageFileId`, hidden from queries); replacing or removing a photo, or deleting the account, deletes the old file (best effort, failures are logged only).
- **Password change** has a per-account failed-attempt limit (5 per 15 minutes) on top of the IP limit.

## Latest pass (Google sign-in, closing accounts, recurring, validation)

- **Google sign-in:** `POST /auth/google { credential }`. `utils/googleToken.js` verifies the ID token locally (RS256 against Google's cached public keys, plus issuer, audience, expiry and `email_verified`), so no extra dependency. An existing account with the same verified email is linked (`googleId`, sparse unique); otherwise one is created with an unusable random password. `GOOGLE_CLIENT_ID` is optional; without it the route rejects and the frontend hides the button.
- **Close account:** `POST /auth/close-account { mode: 'deactivate' | 'delete', password | credential }`. Deactivating sets `deactivatedAt`, revokes every refresh token (`tokenVersion`), and signing in again reactivates (`reactivated: true` in the response). Deleting erases the user and everything they own (income, expense, budgets, categories, recurring rules, import mappings) at once. Known gap: an already-issued 15-minute access token still works until it expires.
- **Session restore fix:** `/auth/refresh` clears the cookie only for a bad, expired or revoked token. A database error or cold start now answers 503 and keeps the cookie; the client retries a few times at startup. Before this, the first request after an idle restart could sign the user out.
- **Recurring:** `createBody` accepts `backfill` (add the entries from a past start up to today, max 366), `skipPast` (begin at the first occurrence from today) and `alreadyRecorded` (the start date's entry exists, begin at the next one). A past start with none of these is still rejected.
- **Validation messages:** `utils/amountSchema.js` gives each failure its own plain-language message (empty, not a number, not above ₹0, over the ₹100 crore cap in `money.js`, under ₹0.01). Text limits read "can be up to N characters". `middleware/validate.js` replaces raw zod wording ("Invalid input: expected string...") with "Check the <field> and try again".

## Combined transactions list

- `GET /api/v1/transaction/get?type=all|income|expense` merges the two collections with `$unionWith`, tagging each row with `type` and a common `name` (category or source). Filters (`q`, `category`, `from`/`to`, `min`/`max`, `groupId`, `sort`, paging) are built by `buildListFilter` in `transaction.filter.js`, the same code the per-type lists use, so both always agree. `summary` carries `income`, `expense`, `net` and `totalAmount` (the shown type's total, or the net for All).
- `GET /api/v1/transaction/overview` returns `[{date, income, expense}]` per day.
- Adds, edits and deletes still go to `/income` and `/expense`. The frontend Transactions screen replaces the separate Income and Expense pages, and Trips (`/groups`) is a tab of its own.

## Savings goals and cursor pagination

- **Goals** (`modules/goal`, `/api/v1/goal`): `GET /` list, `POST /` create (`name`, `target`, optional `deadline` as `YYYY-MM-DD`, max 30 per user), `PATCH /:id` (any of name/target/deadline; `deadline: null` clears it), `POST /:id/move` (`{ amount, action: 'add' | 'withdraw' }`), `DELETE /:id`. Amounts are paise in the database (`targetCents`, `savedCents`) and decimal rupees in the API. `move` is one atomic `$inc` guarded in the query (never below 0, never past the amount cap), so concurrent taps can't corrupt `saved`. Contributions live on the goal only: they are not income or expense. Goals are deleted with the account.
- **Cursor pagination** on `GET /transaction`: `nextCursor` in the response and `cursor` in the query (opaque base64url of the last row's sort value and `_id`; a malformed one is a 400). It replaces `page` for scrolling, which shifted when rows were added meanwhile. `page` still works.
- **Bulk actions** `POST /transaction/bulk` `{ action: 'delete' | 'recategorize', items: [{ id, type }] (1-100), category? }`: every filter includes `userId`, so ids that belong to someone else are skipped; `recategorize` goes through `canonicalName` (a new name joins the category list). Returns `{ count }`.
- **Request ids** (`middleware/requestId.js`): every response carries `X-Request-Id` (a client-supplied one is kept only if it matches `[A-Za-z0-9_-]{8,64}`, otherwise a UUID). A 500 is logged as `[id] stack` and its body includes `requestId`, so a user report can be matched to one log line.

## Accounts and net worth

- **Module** `modules/account` (`/api/v1/account`): `Account` per user (`name`, `kind` of cash/bank/wallet/investment/credit/loan, `balanceCents` >= 0 and may be 0; for credit/loan it is the amount owed). Max 30 per user, deleted with the account. `GET /` returns `items` plus `assets`, `liabilities` and `netWorth` (computed in `account.logic.js`); `POST`, `PATCH /:id`, `DELETE /:id`.
- Like goals, balances are not transactions: nothing is linked to income/expenses. Possible later: balance history for a net-worth trend, or adjusting a balance from transactions.

## Push reminders

- **Module** `modules/push` (`/api/v1/push`, uses `web-push`). `PushSubscription` per device (`endpoint` unique, keys, `tz`, daily `hour` or null, `weekly`, `lastDaily`/`lastWeekly` as local `YYYY-MM-DD`; max 10 per user; deleted with the account). Routes (signed in): `GET /config` (`enabled`, `publicKey`), `GET /?endpoint=` (this device's prefs), `POST /subscribe`, `PATCH /`, `POST /unsubscribe`. Off (`enabled: false`, subscribe answers 503) until `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` are set. `node scripts/generate-vapid-keys.js` makes a key pair.
- **Endpoint allowlist** (`push.logic.js`): the server POSTs to whatever endpoint a client registers, so only `https` addresses on fcm.googleapis.com, updates.push.services.mozilla.com, *.push.apple.com and *.notify.windows.com (default port, no credentials) are accepted. Anything else would let a client aim the server at internal addresses.
- **Scheduling:** there is no in-process scheduler (the free host sleeps). `POST /push/run` with header `x-cron-secret` (= `PUSH_CRON_SECRET`, compared in constant time; closed if unset) sends what is due; `.github/workflows/reminders.yml` calls it every 30 minutes. Daily: at the chosen local hour, skipped if the user already logged something that local day. Weekly: Sunday 19:00 local, only if there was spending; compares the last 7 days with the 7 before. Each kind goes out at most once per local day, so repeated or late runs are harmless. A 404/410 from the push service removes the subscription.
- **Budget alerts:** `alerts` (opt-in per device). After an expense is added (`onAdded` hook in the transaction factory, fire-and-forget) `notifyBudget` checks the category's budget; it pushes only at the crossing: first time the month's spend reaches 80%, and when it passes the limit (`budgetMessage`). Backdated expenses outside this month are ignored. No scheduler needed.
- **Not built:** an email recap (needs an email provider and a verified sending domain).
- **Net-worth trend:** `AccountSnapshot` (one row per user per day, India's day, unique on user+date) is upserted whenever accounts are listed, added, edited or removed. `GET /account/history?days=90` (7-365) returns `[{ date, netWorth }]` oldest first. History starts the day accounts are first used; days with no visit have no point. Deleted with the account.

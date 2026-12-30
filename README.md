# Budgee - Personal Finance Management Application

<div align="center">

![Budgee Logo](budgee.png)

[![Node.js](https://img.shields.io/badge/Node.js-43853D?style=for-the-badge&logo=node.js&logoColor=white)](https://nodejs.org/)
[![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![MongoDB](https://img.shields.io/badge/MongoDB-4EA94B?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Express.js](https://img.shields.io/badge/Express.js-404D59?style=for-the-badge)](https://expressjs.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)

A modern, secure, and intuitive personal finance management application that helps users track their income and expenses and see where their money goes.

[Live Demo](https://budgee-rho.vercel.app) · [Report Bug](https://github.com/shrivastavpush/budgee/issues) · [Request Feature](https://github.com/shrivastavpush/budgee/issues)

</div>

## 📋 Table of Contents

- [About The Project](#-about-the-project)
- [Features](#-features)
- [Tech Stack](#-tech-stack)
- [Getting Started](#-getting-started)
- [Installation](#-installation)
- [API Documentation](#-api-documentation)
- [Contributing](#-contributing)
- [Authors](#-authors)

## 🎯 About The Project

Budgee is a comprehensive personal finance management application designed to help users take control of their financial life. Built with modern technologies and best practices, it offers a secure and intuitive platform for managing financial transactions, tracking expenses, and visualizing financial data through interactive dashboards.

### Key Highlights

- 🔒 **Secure Authentication**: JWT-based authentication system
- 📱 **Responsive Design**: Works seamlessly across all devices
- 📊 **Data Visualization**: Interactive charts and graphs
- 💾 **Data Export and Import**: Excel export, and CSV/Excel import with a reviewable preview and undo
- ₹ **INR First**: Indian Rupee formatting (lakh/crore grouping) and paise-accurate amounts

## ✨ Features

### Core Features

- 🔐 **Secure User Authentication**
  - Short-lived JWT access tokens with an httpOnly refresh cookie (the access token is kept in memory only, never in localStorage)
  - Protected routes
  - Secure password handling (bcrypt)
- 👤 **Profile Management**
  - Profile photo (added during onboarding, not at sign-up); replacing or removing it deletes the old file from ImageKit
  - Edit your name (the email can't be changed), change password (signs your other devices out)
- 🧹 **Close account**: deactivate for now (data kept, sign in to reactivate) or delete permanently (all data erased), confirmed with your password or Google
- ⚙️ **Settings page**: appearance, privacy and security (hide amounts, app lock, haptics), categories, and Excel export of all income or expenses
- 💰 **Income Management**
  - Add, edit, and delete income entries
  - Categorize income sources
  - Daily overview chart across your whole history window
- 💸 **Expense Tracking**
  - Category-based expense tracking
  - Custom categories support
  - Expense analytics
- 📊 **Dashboard**
  - All-time expenses and income, plus net balance from recorded transactions
  - Category budget progress and a daily pace estimate based only on set budgets
  - Recurring expenses due soon
  - Trips and groups overview
- 🌾 **Simple mode** (Settings → Simple mode, per device): a calm home with today's allowance, a keypad and category chips; just Today, History and Settings in the navigation. Set one budget for a period (an amount and dates) and the app shows what you can spend today; unspent or overspent money rolls into the days left. Switch it off to get the full app back. API: `GET/PUT/DELETE /api/v1/allowance`
- 🔎 **One Transactions screen** for income and expenses: an All / Expenses / Income switch, one search, one date range (month stepper and presets), category and sort dropdowns, and a running total for whatever matches. Old `/income` and `/expense` links redirect to it. Trips is its own tab
- 🔖 **Saved filters**: keep a search, category, type, trip, amount range or sort as a one-tap chip (on this device, per account; dates aren't saved)
- 🏦 **Accounts & net worth**: add cash, bank, wallet, investment balances and credit-card/loan amounts owed; Home shows net worth (owned − owed). Balances are kept by hand and don't touch income, expenses or budgets; a trend chart appears after a couple of days of use
- ⚡ **Faster adding**: "usual entry" chips in the add form (e.g. Tea · ₹20, from what you enter repeatedly), `?add=expense&name=Chai&amount=20` links, and (installed Android app) sharing text like a bank SMS to Budgee opens the form with the amount and note filled in
- 🔔 **Reminders** (optional, needs setup below): a daily "log today's spending" notification at the hour you choose (skipped if you already logged something that day) and a Sunday-evening weekly recap, as push notifications on the device you turn them on from (Settings → Reminders). Signing out turns them off on that device. Optional **budget alerts** push when an expense takes a category to 80% of its monthly budget and again when it goes over
- ☑️ **Bulk actions**: tick several transactions to change their category or delete them together (up to 100 at a time)
- 🏷️ **Categories**: a dedicated page to create, rename, recolour, merge or delete categories; names stay consistent across transactions, budgets and recurring rules
- 🎯 **Monthly budgets**: set a limit per category and see this month's progress on the dashboard (green, amber at 80%, red when over); limits reset on the 1st in your own timezone
- 🏁 **Savings goals**: set a target (and an optional date), add or take out money as you go, see progress and the monthly amount that reaches it on time. Goals are tracked on their own, so they don't change your income, expenses or balance
- 🔁 **Recurring transactions**: schedule salary, rent or subscriptions (daily / weekly / monthly / yearly, optional end date); due items are added automatically, you can pause, edit or stop any rule; start in the past to add the entries since then, or turn any existing transaction into a rule with **Make recurring** in its edit dialog
- 🔒 **App lock**: PIN (plus Face ID / fingerprint where the device supports it) when you come back to the app; the screen is covered in the app switcher
- 📴 **Works offline for adding**: transactions added with no connection are kept on the device and sync automatically (duplicate-safe)
- 😀 **Automatic icons**: each transaction gets an emoji derived from its name, with no picker and no extra library; categories use a colour chip
- ➕ **Quick add**: one form for income and expenses, with category/source, amount, date and optional trip or group details
- 🎨 **Material 3 design**: tonal surfaces, pill buttons, floating-label fields, filter chips, switches and Material icons; adaptive navigation (bottom tabs on phones, navigation rail on tablets, sidebar on desktop)
- 🎨 **Theming**: light / dark / auto, "Midnight" dark style, nine accent colours; optional
- 📲 **Installable**: install banner on supported browsers, plus an in-app install button
- 📥 **Data Export**
  - Excel export for income
  - Excel export for expenses
  - Optional From/To date range for exports
- 📤 **Import transactions** (Settings → Data): CSV or Excel, including Budgee's own exports
  - Columns found by header name (Date, Amount, Category/Source, Description, Note, Type, Debit/Credit); if the headers aren't recognised you pick the columns yourself
  - Dates normalised (day-first unless the file proves otherwise), amounts cleaned (₹, commas, brackets, Cr/Dr), income vs expense worked out from a type column, debit/credit columns or signs
  - A bank narration is split into a short category and the full text as the note; names are matched to your existing categories
  - Review before saving: edit a category, flip income/expense or untick any row; category edits are remembered for the next import
  - Exact repeats are skipped; same amount within a day under another name is flagged "Maybe repeat" and left unticked
  - Saves in the background with a live toast (importing, then synced) and a 15-second **Undo**; template and "rows that can't be read" CSVs are downloadable
- 📝 **Notes** on transactions (searchable, included in the Excel export)
- ✅ **Get started checklist** on Home: add a transaction, set a budget, schedule a recurring item, create a savings goal; it ticks itself off and can be dismissed
- 🗓️ **Coming up**: Home lists recurring expenses due in the next three days

## 🛠️ Tech Stack

### Frontend

- **Framework**: React 19 with Vite 8
- **Styling**: Tailwind CSS 4, Material 3 tokens as CSS variables, self-hosted variable fonts
- **UI**: shadcn/ui primitives (Radix) restyled to Material 3 in `shared/ui/primitives`; icons are an in-repo Material-style SVG set (`shared/utils/icons.jsx`), no icon library
- **Animation**: GSAP (ScrollTrigger, SplitText) with `prefers-reduced-motion` respected
- **State Management**: React Context API
- **Data Visualization**: custom SVG charts (no chart library)
- **HTTP Client**: small `fetch`-based client (`shared/api/apiClient.js`) with automatic token refresh and in-memory list caching
- **Routing**: React Router v7
- **Tests**: `node:test` for pure utilities and the API client core
- **Formatting**: `Intl` (en-IN) for INR amounts and dates
- **Authentication**: JWT access token + httpOnly refresh cookie

### Backend

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: MongoDB with Mongoose
- **Authentication**: JWT (15-min access token, 30-day sliding refresh cookie)
- **File Upload**: Multer, ImageKit
- **Data Export**: XLSX
- **Security**: Helmet (CSP), CORS allowlist, rate limiting (optional Redis store), mongo-sanitize, hpp, zod schema validation on every write and query
- **Environment**: dotenv

## 🚀 Getting Started

### Prerequisites

- Node.js 24 or higher (26 LTS recommended) (`nvm use` reads `.nvmrc`)
- npm 10 or higher
- MongoDB 6 or higher, **only** if you run the real backend (see mock mode below)

### Quick start without MongoDB (mock mode)

```bash
nvm use
npm run install:all
npm run dev:mock
```

Starts an in-memory mock API plus Vite and signs you in as a demo user with sample data. Add, edit, delete and export work; data resets on restart. See [frontend/dev](frontend/dev).

### Full setup (real backend)

No MongoDB installed? `npm run db:up` starts one in Docker (`docker-compose.yml`, localhost only); `npm run db:down` stops it.

1. **Clone and install**

   ```bash
   git clone https://github.com/shrivastavpush/budgee.git
   cd budgee
   nvm use
   npm run install:all
   ```

2. **Configure environment**

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env.development.local
   ```

   Edit the values (see the comments in each `.env.example`). `JWT_SECRET` must be at least 32 characters. In production set `NODE_ENV=production` (required for the cross-site refresh cookie) and use a separate, stable `JWT_REFRESH_SECRET`; keep both signing secrets unchanged across deployments to preserve existing sessions. `REDIS_URL` is optional.

   If you have data from before the INR/paise change, run `node backend/scripts/migrate-amount-to-cents.js` once.

3. **Run**

   ```bash
   npm run dev:api   # backend on :8000
   npm run dev       # frontend on :5173
   ```

### Google Sign-In (optional)

Create an OAuth **Web application** client in Google Cloud Console and add your site origins (for example `http://localhost:5173` and your production URL) under Authorized JavaScript origins. Set `GOOGLE_CLIENT_ID` in `backend/.env` and the same value as `VITE_GOOGLE_CLIENT_ID` in the frontend env (a Vercel env var in production). Set `GOOGLE_CLIENT_SECRET` only in the backend environment (Render in production); never expose it in frontend/Vercel variables. Set `CLIENT_URL` on the backend to the frontend origin. The custom button opens Google's authorization popup; the backend securely exchanges the one-time code and verifies the returned ID token. Accounts created this way get a random password, so they sign in with Google.

### Skipping login locally

Set `DEV_AUTH_BYPASS=true` in `backend/.env` and `VITE_DEV_AUTO_LOGIN=true` in `frontend/.env.development.local`. The app then signs in as `demo@budgee.local` (seeded with sample data) via `POST /api/v1/auth/dev-login`. The route only exists when `NODE_ENV=development` and the flag is set, only answers requests from the same machine, and the frontend flag is ignored in production builds.

### Same-origin API (why `/api` is proxied)

The frontend always calls `/api/...` on its own origin; Vercel rewrites it to the backend (`frontend/vercel.json`) and Vite proxies it in dev and preview. Because the refresh cookie is then first-party, sessions survive reloads in Safari and other browsers that block third-party cookies.

Deploy checklist when switching an existing deployment:

1. **Vercel**: delete the `VITE_BACKEND_URL` environment variable (or set it empty) so the build uses same-origin calls, then redeploy.
2. **Render**: set `TRUST_PROXY_HOPS=2` (Vercel plus Render are two proxies). Without it every user appears to come from Vercel's IP and shares one rate-limit bucket. After deploying, confirm two different networks are not rate-limited together. Also set `SAME_ORIGIN_PROXY=true` (only once Vercel's `VITE_BACKEND_URL` is empty and every call goes through `/api`): the refresh cookie then becomes `SameSite=Strict`.
3. If your backend URL is not `https://budgee-backend.onrender.com`, update it in the `/api` rewrite and the CSP `connect-src` in `frontend/vercel.json`.

### Installable app (PWA)

Production builds are installable on Android, iOS (Share, then Add to Home Screen), Windows, macOS and ChromeOS. The service worker caches only the app shell (never API responses, so financial data is not stored offline); users see an "update available" prompt when a new version ships. Long-press the installed icon for shortcuts (add expense, add income); `/dashboard?add=income` and `?add=expense` open the add dialog directly. Config: `frontend/vite.config.js` (manifest, caching), `frontend/src/shared/pwa/` (registration, install prompt, offline banner), `frontend/public/screenshots` and `favicon/maskable-512x512.png` (install UI assets). The service worker is disabled in `npm run dev`; test with `npm run build && npm --prefix frontend run preview`.

### Scripts

Run from the repo root (they delegate to `frontend/` and `backend/`):

| Script                 | What it does                                    |
| ---------------------- | ----------------------------------------------- |
| `npm run dev`          | Vite dev server                                 |
| `npm run dev:mock`     | Mock API + Vite, auto-login, no MongoDB         |
| `npm run dev:api`      | Backend with nodemon                            |
| `npm run db:up`        | Local MongoDB in Docker (`db:down` to stop)     |
| `npm run build`        | Production build of the frontend                |
| `npm run lint`         | ESLint for both packages                        |
| `npm run format:check` | Prettier check for both packages                |
| `npm test`             | Frontend and backend unit tests (`node --test`) |

CI ([.github/workflows/ci.yml](.github/workflows/ci.yml)) runs lint, format check, tests and build on every push and PR.

## 📚 API Documentation

All routes are under `/api/v1` and, except register, login, refresh and logout, require `Authorization: Bearer <access token>`.

### Authentication Endpoints

| Method | Endpoint                       | Description                                                                                                         |
| ------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| POST   | `/api/v1/auth/register`        | Register a new user (sets the refresh cookie)                                                                       |
| POST   | `/api/v1/auth/login`           | Authenticate user (sets the refresh cookie)                                                                         |
| POST   | `/api/v1/auth/google`          | Sign in or sign up with a Google ID token `{ credential }` (links an existing account with the same verified email) |
| POST   | `/api/v1/auth/refresh`         | Exchange the refresh cookie for a new access token                                                                  |
| POST   | `/api/v1/auth/logout`          | Clear the refresh cookie                                                                                            |
| GET    | `/api/v1/auth/getUser`         | Get user information                                                                                                |
| PATCH  | `/api/v1/auth/profile`         | Update name (email is not editable); `profileImageUrl: null` removes the photo                                      |
| POST   | `/api/v1/auth/change-password` | Change password (revokes other sessions)                                                                            |
| POST   | `/api/v1/auth/close-account`   | Deactivate (reversible, sign in to reactivate) or permanently delete the account `{ mode, password \| credential }` |
| POST   | `/api/v1/auth/upload-image`    | Upload profile image (authenticated, JPEG/PNG, 2 MB)                                                                |

### Income Endpoints

| Method | Endpoint                       | Description                                                                                                                                                                          |
| ------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/api/v1/income/add`           | Add new income                                                                                                                                                                       |
| GET    | `/api/v1/income/get`           | List income entries (`?page=&limit=`, default 20, max 100; filters `q`, `min`, `max`, `from`, `to`, `sort=newest\|oldest\|highest\|lowest`; response includes `summary.totalAmount`) |
| GET    | `/api/v1/income/overview`      | Daily totals for charts (`?days=`, default 30, max 365)                                                                                                                              |
| PATCH  | `/api/v1/income/:id`           | Update income entry                                                                                                                                                                  |
| DELETE | `/api/v1/income/:id`           | Delete income entry                                                                                                                                                                  |
| GET    | `/api/v1/income/downloadexcel` | Download income as Excel (optional `?from=YYYY-MM-DD&to=YYYY-MM-DD`)                                                                                                                 |

### Expense Endpoints

**Income and expenses together**

| Method | Endpoint                       | Description                                                                                                                                                   |
| ------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/api/v1/transaction/get`      | Merged list, newest first (`?type=all\|income\|expense` plus the same filters as income; rows carry `type` and `name`; `summary` has `income`, `expense`, `net`) |
| GET    | `/api/v1/transaction/overview` | Daily totals as `[{date, income, expense}]` (`?days=` or `?from=&to=`, `?tz=`)                                                                                 |

| Method | Endpoint                        | Description                                                            |
| ------ | ------------------------------- | ---------------------------------------------------------------------- |
| POST   | `/api/v1/expense/add`           | Add new expense                                                        |
| GET    | `/api/v1/expense/get`           | List expense entries (same query filters as income)                    |
| GET    | `/api/v1/expense/overview`      | Daily totals for charts (`?days=`, default 30, max 365)                |
| PATCH  | `/api/v1/expense/:id`           | Update expense entry                                                   |
| DELETE | `/api/v1/expense/:id`           | Delete expense entry                                                   |
| GET    | `/api/v1/expense/downloadexcel` | Download expenses as Excel (optional `?from=YYYY-MM-DD&to=YYYY-MM-DD`) |

### Budget Endpoints

| Method | Endpoint             | Description                                                              |
| ------ | -------------------- | ------------------------------------------------------------------------ |
| GET    | `/api/v1/budget`     | Budgets with this month's spend per category (`?tz=` IANA zone)          |
| PUT    | `/api/v1/budget`     | Create or update the limit for a category `{ category, limit }` (rupees) |
| DELETE | `/api/v1/budget/:id` | Remove a budget                                                          |

### Recurring Endpoints

| Method | Endpoint                | Description                                                                                          |
| ------ | ----------------------- | ---------------------------------------------------------------------------------------------------- |
| GET    | `/api/v1/recurring`     | List rules; also creates anything that came due (`created` = how many)                               |
| POST   | `/api/v1/recurring`     | Create a rule `{ type, name, amount, frequency, startDate, endDate?, icon? }` (start today or later) |
| PATCH  | `/api/v1/recurring/:id` | Edit name, amount, frequency, end date, or pause/resume with `{ active }`                            |
| DELETE | `/api/v1/recurring/:id` | Delete a rule (transactions it already created are kept)                                             |

### Category Endpoints

| Method | Endpoint                     | Description                                          |
| ------ | ---------------------------- | ---------------------------------------------------- |
| GET    | `/api/v1/category`           | List categories (income or expense)                  |
| POST   | `/api/v1/category`           | Create a category                                    |
| PATCH  | `/api/v1/category/:id`       | Rename or recolour                                   |
| POST   | `/api/v1/category/:id/merge` | Merge into another category, moving its transactions |
| DELETE | `/api/v1/category/:id`       | Delete a category                                    |

### Import Endpoints

| Method | Endpoint                  | Description                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------ | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| POST   | `/api/v1/import`          | Multipart `file` (.csv/.xlsx, 2 MB, 5,000 rows). `?mode=preview\|commit&type=expense\|income` (`type` is the default for rows that don't say). Optional form fields `edits` (per-row category/type/skip) and `mapping` (column indexes). A preview writes nothing and lists every row to review; a commit returns a `batchId`. Responds `400 NEEDS_MAPPING` with the file's headers when columns aren't recognised |
| DELETE | `/api/v1/import/:batchId` | Undo an import: removes every transaction it added                                                                                                                                                                                                                                                                                                                                                                 |

### Other Endpoints

| Method | Endpoint            | Description                                                        |
| ------ | ------------------- | ------------------------------------------------------------------ |
| GET    | `/api/v1/dashboard` | Totals, 30-day income and expenses and recent transactions         |
| GET    | `/health`           | Liveness and database check (503 when the database is unreachable) |

Errors are always `{ message, code }` with a plain-language `message`. API responses are sent with `Cache-Control: no-store`.

Amounts are decimal rupees in the API (`amount`, e.g. `1234.56`) and stored as integer paise. Responses include `currency: "INR"`.

## 🗂️ Project Structure

```
backend/   server.js and src/ (app, config, middleware, modules/{auth,income,expense,transactions,dashboard,budget,category,recurring}, utils, jobs)
frontend/  src/
             app/        routes, guards, device detection and layout (tab bar, rail, sidebar, top bar), shell and quick-add dialog
             features/   auth, dashboard, transactions (shared by income/expense), income, expense, recurring, budget, category, settings, lock, landing, theme
             shared/     ui (+ primitives = shadcn/Material 3), charts, hooks, pwa, privacy,
                         api (client, paths, tokens), motion (haptics, spring, motion setting),
                         store (caches, offline outbox, tx events), utils
           dev/          mock API and runner for `npm run dev:mock`
docs/      engineering notes: backend and frontend changes, known gaps and roadmaps
```

Conventions: Prettier (no semicolons, single quotes) and ESLint are enforced in CI; use the `@/` alias for `src/` (relative paths only for siblings and a feature's own private files); `shared/api`, `shared/motion` and `shared/store` each expose one barrel (`import { haptic } from '@/shared/motion'`); `shared/` never imports from `features/`; features don't import each other's internals (the `app/` layer wires them together).

See [docs/backend-changes-and-roadmap.md](docs/backend-changes-and-roadmap.md) and [docs/frontend-improvements.md](docs/frontend-improvements.md) for details.

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

### Development Guidelines

- Follow the existing code style
- Write meaningful commit messages
- Update documentation as needed
- Test your changes thoroughly

## 👥 Authors

**Pushpendra Shrivastav** - [GitHub](https://github.com/shrivastavpush)

## 🔔 Setting up push reminders

Reminders stay off (Settings says so) until the backend has VAPID keys. Once:

1. `cd backend && node scripts/generate-vapid-keys.js`, then set `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` and `VAPID_SUBJECT` (a `mailto:` or `https:` contact for the push services) in the backend environment (Render). Keep the private key secret.
2. Set `PUSH_CRON_SECRET` to a long random string on the backend **and** as the GitHub repository secret of the same name. `.github/workflows/reminders.yml` then calls `POST /api/v1/push/run` every 30 minutes with it (set the repository variable `API_URL` if your API isn't at `https://budgee-backend.onrender.com`).
3. Open Settings → Reminders on a device and turn one on. On iPhone, add Budgee to the Home Screen first (Safari only allows web push for installed apps).

An email recap isn't included: it needs an email provider (SMTP or an API such as Resend) and a verified sending domain.

# Vitaran — v2.0 update notes

Update date: 23 November 2026

## What's new

**New landing page** (`landing.html`)
- Public home page with hero, features, how-it-works, plan preview, FAQ and footer.
- `GET /` now serves the landing page instead of the login screen (`GET /home` also works).

**Fresh design system** (`theme.css`)
- New palette (indigo → blue → cyan gradient), glass cards, soft shadows, rounded corners.
- One shared file drives buttons, inputs, header, modals, toasts, chips and the language switcher, so every page looks consistent.
- Dark mode works on every page and remembers the choice (`localStorage.darkMode`).

**Mobile first**
- Every page tested at 390 px wide. The orders table turns into cards on phones, the dashboard stacks into one column, and the header collapses (plan badge and labels hide, icons stay).

**Earnings summary** (new card on the dashboard)
- Today, this week, average per order and best platform.
- 7-day bar chart plus a per-platform split, built from completed orders (`orderHistory_<userId>` in localStorage).
- Existing totals still come from `statsByCategory_<userId>`, so old data is untouched.

**Order filters** (new toolbar above the orders table)
- Search by platform or order ID.
- Sort by highest profit, shortest distance or highest amount.
- Minimum profit filter (₹25+, ₹50+, ₹75+).
- Category tabs (E-Commerce / Quick Commerce / All-in-One) work exactly as before.

**Language switcher — every page**
- Globe button in the header opens a searchable list of 38 languages (all major Indian languages plus Arabic, Spanish, French, Chinese, Japanese and more).
- Powered by Google Translate, so any language Google supports can be reached. The choice is saved.

**Fixes along the way**
- If the Leaflet map script fails to load, the dashboard no longer breaks — you get a message instead of a blank screen.
- Toasts no longer sit on top of buttons (they used to block taps).
- `/logos/default.png` was missing (broken avatar everywhere) — added.
- `verify.html` had no working script; it now posts to `/api/auth/complete-profile` like the dashboard modal does.
- Order page: `alert()`/`prompt()` replaced with toasts and a cash modal; progress steps added.
- Subscription page: `alert()` replaced with toasts.

## Files

| New | Changed | Unchanged |
| --- | --- | --- |
| `public/landing.html`, `public/landing.css`, `public/theme.css`, `public/lang.js`, `public/auth.js`, `public/logos/default.png` | `index.js` (root route), all `public/*.html`, `public/qd.css`, `public/dashboard.css`, `public/subscription.css`, `public/plan.css`, `public/order.css`, `public/dashboard.js` (filters, earnings, guards), `public/subscription.js` (toasts), `public/order.js`, `public/verify.js` | All backend routes, models, middleware, `.env`, plan prices |

`public/verify.css` is no longer used (the page now uses `qd.css`) — safe to delete.

## Running it

```bash
npm install
npm start          # or: node index.js
```

Open http://localhost:3000 — you land on the landing page. `login.html` still works directly.

## Known limits

- The language switcher uses Google Translate: it needs internet and does not translate user data, order IDs or the Razorpay checkout.
- Profile verification (Aadhaar/PAN) is still demo-grade — the backend only checks the number format.
- Payments use your Razorpay keys from `.env`; use test keys until you go live.

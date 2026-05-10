# CryptoLearn PRO

منصة تعليم تداول العملات الرقمية الاحترافية باللغة العربية — 13 دورة، محاكي تداول حي، اختبارات تفاعلية، نظام دفع USDT.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080)
- `pnpm --filter @workspace/cryptolearn run dev` — run the frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string, `SESSION_SECRET` — Express session secret

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite + TailwindCSS v4 + shadcn/ui, Tajawal font, RTL Arabic
- API: Express 5 + express-session
- DB: PostgreSQL + Drizzle ORM (`lib/db`)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec in `lib/api-spec`)
- Client hooks: `@workspace/api-client-react` (generated)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/cryptolearn/src/` — React frontend
  - `pages/home.tsx` — Homepage with course grid
  - `pages/course.tsx` — Course detail (lessons accordion + quiz)
  - `pages/simulator.tsx` — Full trading simulator with Canvas charts
  - `pages/payment.tsx` — Payment verification page
  - `components/navbar.tsx` — Top navigation
- `artifacts/api-server/src/routes/` — Express routes (auth, courses, payments, quiz, progress, simulator)
- `lib/db/src/schema/index.ts` — Drizzle schema (users, courses, lessons, quiz_questions, payments, quiz_results, user_progress)
- `lib/api-spec/` — OpenAPI spec (source of truth for API contract)
- `lib/api-client-react/src/generated/` — Generated React Query hooks

## Architecture decisions

- Contract-first API: OpenAPI spec → Orval → typed hooks. Never write raw fetch calls.
- Session-based auth via express-session + Google OAuth 2.0 (passport-google-oauth20)
- OCR payment verification: user uploads receipt image (base64) + TxID; server validates format
- Trading simulator: pure Canvas 2D API (requestAnimationFrame) for live candlestick charts, simulated prices with realistic OHLC noise
- All DB mutations use Drizzle ORM — never raw SQL in routes

## Product

- 5 free courses + 8 paid courses (2 USDT each) covering: beginner trading, technical analysis, buy/sell mastery, timing, OKX, support/resistance, time analysis, whale trading, price action, strategies, scam detection
- Interactive quizzes with pass/fail scoring per course
- Full Binance-style trading simulator: live animated candlestick charts, order book, buy/sell panel, leverage, open positions tracking
- Google OAuth login; payment via Binance P2P (UID 1238895620) with receipt image upload

## User preferences

- Arabic UI, RTL layout (dir="rtl")
- Dark theme: bg #0b0e11, cards #1e2329, gold #f0b90b, green #0ecb81, red #f6465d
- Tajawal font from Google Fonts
- No emojis in UI

## Gotchas

- Google OAuth requires GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET env vars (not yet configured — set to enable login)
- custom-fetch has `credentials: "include"` for session cookie forwarding
- Simulator prices update every 2s locally + 3s from /api/simulator/prices endpoint
- Run codegen after any OpenAPI spec change: `pnpm --filter @workspace/api-spec run codegen`

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

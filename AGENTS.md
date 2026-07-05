<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Project Structure

Two independent apps in one repo, each with its own `node_modules`:

- **Frontend** (`/`): Next.js 16 + React 19 + Tailwind 4 + Zustand. Runs on port 3000.
- **Backend** (`/backend`): Express + Prisma + MySQL. Runs on port 4000.

The frontend calls the backend via `http://localhost:4000/api`. The frontend `tsconfig.json` excludes `backend/`.

## Commands

```bash
# Run both together (uses concurrently)
npm run dev:all

# Frontend only
npm run dev
npm run lint          # ESLint (no typecheck or test scripts exist)

# Backend only (from repo root)
npm run dev:backend
npm run db:migrate --prefix backend   # prisma migrate dev
npm run db:push --prefix backend      # prisma db push (quick schema sync)
npm run db:seed --prefix backend      # seed sample products
npm run db:studio --prefix backend    # Prisma Studio GUI
```

There are no test scripts, no typecheck script, and no CI workflows. `npm run lint` is the only automated check.

## Backend Details

- **Entry**: `backend/src/index.ts` — Express app with route modules mounted at `/api/*`
- **Database**: MySQL via Prisma (`backend/prisma/schema.prisma`). Use `db:push` during development, `db:migrate` for persistent schema changes.
- **Auth**: JWT tokens (`jsonwebtoken`). Bearer token in `Authorization` header. Token payload: `{ userId, email, role }`. Login via `POST /api/auth/login` returns `{ token, user }`.
- **File uploads**: `POST /api/upload` with FormData (`image` field). Served from `/uploads/` static directory.
- **WebSocket**: Real-time notifications on `ws://localhost:4000/ws?token=<jwt>`. Client in `lib/websocket.ts`.
- **Seed data**: `npm run db:seed --prefix backend` creates 8 sample products with categories (Elektronik, Wearable, Aksesoris).

## Frontend Details

- **Path alias**: `@/*` maps to repo root (configured in `tsconfig.json`). Use `@/components/...`, `@/lib/...`.
- **State management**: Zustand with persist middleware for cart (`lib/store.ts`). Cart key: `shop-cart`.
- **API client**: `lib/api.ts` — centralized `api` object with all endpoints. Hardcoded `API_URL = "http://localhost:4000/api"`.
- **Auth flow**: JWT stored as `session` cookie (httpOnly). `proxy.ts` middleware protects `/checkout`, `/account`, `/admin` routes. Admin requires `role === "admin"`.
- **UI language**: Indonesian (Bahasa Indonesia). Error messages, labels, and placeholder text are in Indonesian.

## Key Conventions

- No `tailwind.config.js` — Tailwind 4 uses `@import "tailwindcss"` in `globals.css` with PostCSS plugin.
- Backend uses `tsx watch` for dev (no nodemon). TypeScript targets ES2020 with CommonJS output.
- Frontend TypeScript targets ES2017 with ESNext modules and bundler resolution.
- Images: `next.config.ts` whitelists `placehold.co` and `localhost:4000` for remote images. `unoptimized` in development.
- Prisma schema uses `@map` for snake_case DB columns; Prisma client uses camelCase.

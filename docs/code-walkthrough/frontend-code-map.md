# Frontend Code Map (`apps/web/src/`)

## Core Infrastructure
- `lib/env.ts` — reads `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_APP_NAME`.
- `lib/api-client.ts` — `apiRequest<T>()` attaches `Authorization: Bearer <token>`, handles `401` refresh via `/api/auth/token/refresh/`, and throws `ApiError(status, detail)`.
- `types/api.ts` — TypeScript interfaces for every backend resource.
- `components/layout/AppShell.tsx` — responsive sidebar navigation, simulation banner, `fetchCurrentUser()` session guard, and sign-out.
- `components/ui/StatCard.tsx` & `StatusBadge.tsx` — shared KPI card and status badge components.

## Feature Services (`src/services/`)
`auth.ts`, `grid.ts`, `meters.ts`, `system.ts`, `forecasts.ts`, `outages.ts`, `restoration.ts`, `der.ts`, `demand-response.ts`, `billing.ts`.

## App Router Pages (`src/app/`)
14 static-prerendered client-hydrated pages: `/`, `/login`, `/assets`, `/topology`, `/meters`, `/readings`, `/forecasting`, `/outages`, `/restoration`, `/der`, `/demand-response`, `/billing`, `/status`.

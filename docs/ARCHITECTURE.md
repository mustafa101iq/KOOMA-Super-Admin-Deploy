# KOOMA Frontend Architecture — Incremental Migration

Target: modular React feature organization retaining `app/`, `core/`, `modules/`, `shared/`. Each feature may include `models/` (distinct API response vs form data), `controllers/` (hooks), `ui/`, and `services/`. Do not make empty directories just to resemble a diagram.

## Implemented in this increment

- `src/modules/auth/ui/LoginPage.tsx` — existing login appearance preserved, no direct HTTP.
- `src/modules/auth/controllers/useLoginController.ts` — login form state, input checks, loading and error state.
- `src/modules/auth/models/login.form.ts` and `auth.response.ts` — separate form and response contracts; response reuses canonical Platform types.
- `src/core/auth/permissions.ts` and `RouteGuard.tsx` — permission-aware rendering and navigation, where the current Backend contracts define clear permissions.
- Old `CompanyAdminAccess.tsx` retains tenant dialogs and a compatibility export.

## Still pending

- Move the API login/verify/logout orchestration out of `src/app/App.tsx` into the authentication service/controller; session lifetime and navigation are still owned by App.
- Extract companies/plans/other features progressively, then integrate TanStack Query (not installed in this commit). Handle query invalidation explicitly and clear user-specific cache on logout.
- Replace Demo-only billing/support/settings with agreed Backend contracts; don't silently substitute fixture data after API failures.
- Route guards are client-side UX boundaries; ASP.NET Core must enforce endpoint authorization independently. For routes without an approved permission mapping, no invented frontend-only permission is applied.
- Existing fixture tests are not a replacement for live backend and role-based browser acceptance tests.

## Local verification required after pulling master

Run `npm ci`, `npm run typecheck`, `npm run build`, then `node tests/auth_permissions_tests.cjs` and the other test scripts under `tests/`. No live backend mutations are needed for these checks.

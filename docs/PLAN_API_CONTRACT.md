# KOOMA — Plans API contract (frontend handoff)

Grounded in the team backend source `Kooma.Isp-main/docs/PLATFORM_API.md` and `Modules/Platform/Services/PlatformPlanService.cs` as supplied 2026-10-21.

| UI operation | Real endpoint | Scope |
|---|---|---|
| List plans | `GET /api/v1/platform/plans` | `managePlans` or `viewTenants` |
| Create plan | `POST /api/v1/platform/plans` | `managePlans` |
| Update plan | `PATCH /api/v1/platform/plans/{id}` | `managePlans` |
| Soft-disable | `DELETE /api/v1/platform/plans/{id}` | `managePlans` |
| Reactivate | `PATCH /api/v1/platform/plans/{id}` with `{ "active": true }` | `managePlans` |

Plan creation example; numbers are IQD integers, not USD:

```json
{
  "id": "enterprise",
  "name": "KOOMA Enterprise",
  "monthly_price": 1500000,
  "subscriber_limit": 5000,
  "tower_limit": 50,
  "description": "للشبكات الكبيرة",
  "active": true,
  "sort_order": 4
}
```

The backend service checks `monthly_price > 0`, `subscriber_limit > 0`, `tower_limit > 0`, and a lowercase slug-like `id`. Soft-disable is blocked if `tenants_count > 0` for active or trial subscriptions. Editing prices/limits does NOT automatically mutate existing tenant subscriptions.

### Implementation cautions

- Current V6 keeps local preview operations only. `platform.service.ts` contains typed methods, but the app does not call them.
- After authenticating the Platform Admin properly, replace `sessionStorage` with server reads/writes and refresh the list after mutations.
- Surface `401`, `403`, `409`, `422` states in UI; use backend `error.message` and `error.details` rather than generic success.
- **C# backend caveat to review with the team:** `UpdatePlatformPlanRequest` properties are initialized to non-null sample defaults. A partial PATCH may overwrite fields omitted from the JSON. Confirm that the team corrects DTO defaults or send a fully populated update DTO only after reviewing backend behavior.
- **C# backend caveat:** The current create service appends a timestamp when an ID is already taken, rather than returning a 409. The frontend currently disallows duplicate IDs in local preview; decide on a consistent contract before integration.
- Permissions must be enforced server-side. Hiding buttons is not an authorization mechanism.

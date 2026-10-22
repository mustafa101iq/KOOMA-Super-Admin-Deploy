# KOOMA Platform Frontend — Backend Integration Checklist

Contract source: `Kooma.Isp-main/src/Kooma.Isp/Modules/Platform` and backend `docs/PLATFORM_API.md`.

## Agreed backend fields

- [x] Three base plans (seed): start / pro / business, integer IQD: 180000 / 350000 / 750000
- [x] Capacity: 250/2, 750/5, 2000/15 (subscribers/towers)
- [x] Platform login: identifier can be username **or Iraqi mobile**, not email
- [x] Platform tenant status and tenant subscription status are separate
- [x] Tenant creation fields: name, slug, phone, plan_id, trial_days, owner{name,username,phone,password}
- [x] Snake case serialization verified in backend Program.cs
- [x] API interfaces and service methods are isolated under core/api

## Still to implement and test (no live connection yet)

- [ ] Production auth and protected routes, role/permission mapping, logout/refresh
- [ ] Load actual catalog with GET /api/v1/platform/plans, not seed fixtures
- [ ] Load tenants with paging / filtering from backend APIs
- [ ] API error handling and field-level 422 messages in forms
- [ ] Test CORS, HTTPS, remote deployment and expired token handling
- [ ] Replace all demo company IDs with server UUIDs
- [ ] Confirm suspension semantics; avoid changing network hardware indirectly
- [ ] Agree paid-active -> trial policy: backend resets license window and makes price 0
- [ ] Review reset-owner-password API default NewPassword / handling returned temporary_password
- [ ] Agree audit logs and platform billing APIs; current Platform source lacks complete implementations
- [ ] Verify actual `npm run build`, UI interactions, keyboard, RTL and responsive across screens

## Important security note

Preview button intentionally bypasses the login form; do not deploy this UI against real data or represent it as authenticated. Don't put API keys or credentials in `VITE_*` environment variables (browser-visible).

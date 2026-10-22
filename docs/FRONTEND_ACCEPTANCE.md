# KOOMA V6 frontend handoff checklist

## Build & release
- [ ] `npm.cmd install` succeeds
- [ ] `npm.cmd run build` completes without TS/Vite errors
- [ ] `.gitignore` excludes `.vs`, `node_modules`, `dist`, env/secrets
- [ ] Commit generated `package-lock.json`
- [ ] GitHub repository remains private until explicitly approved

## Visual/interaction
- [ ] Logo and KOOMA ISP OS name appear above the sidebar navigation
- [ ] Login fields are ONE styled input surface each (not nested bordered boxes)
- [ ] Arabic placeholders and typed text are RTL; plan ID is LTR
- [ ] Dashboard, Tenants, Plans, Payments, Support, Announcements, Audit, Settings remain navigable
- [ ] Mobile view at 320px, 390px, 768px has no page-wide horizontal overflow
- [ ] Bottom mobile navigation, sidebar drawer and dialogs behave correctly

## Plans (Preview ONLY)
- [ ] Starting catalog shows Start/Pro/Business and IQD seed pricing
- [ ] **إضافة باقة جديدة** opens a separate editor page
- [ ] Live preview updates for name, description, monthly price, subscriber/tower limits and active status
- [ ] Empty/duplicate/invalid ID and invalid numeric values are rejected
- [ ] New plan appears in catalog, search and filter, and in the tenant creation form
- [ ] Edit updates the local demo catalog and remains after navigation within the same tab
- [ ] Soft-disable confirmation is shown; disabling a plan with active/trial companies is blocked
- [ ] Inactive plan can be reactivated in preview
- [ ] No demo operation calls a backend endpoint or alters real credentials

## Handoff notes
- [ ] All synthetic/demo values identified as preview data
- [ ] Plan API mapping and pending backend policy issues reviewed by team
- [ ] No real authentication or payment claimed until successfully integrated and tested

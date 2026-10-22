# KOOMA ISP OS — Super Admin Frontend V8.2 / Mobile Finish

Responsive, Arabic-first (RTL) management dashboard for the central KOOMA ISP platform. Built with React 19, TypeScript, Vite 6 and Tailwind CSS 4 plus maintainable CSS modules-by-feature.

**Status: Frontend Preview / Demo — NOT a production authentication or billing system.** No real data is written to the KOOMA backend from this build.

## Setup (Visual Studio 2026 / Windows)

1. Unzip the project and open the folder containing `package.json` via **File > Open > Folder** in Visual Studio.
2. Open **Tools > Command Line > Developer PowerShell**.
3. Run these commands **one at a time**:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd run dev -- --port 5174
```

4. Open `http://localhost:5174/` and choose **استعراض لوحة الإدارة التجريبية** from the login page. Do not enter real credentials in preview mode.

> `npm.cmd` avoids Windows PowerShell `npm.ps1` execution-policy errors. The Vite config excludes the `.vs` folder from file watching to avoid `EBUSY` errors. `npm.cmd install` generates `package-lock.json`; commit it with your code for reproducible future installs.

## V8 — redesign across every page

The V8.2 `src/shared/theme/mobile-refinement-v8.2.css` stylesheet is loaded **last** for a consistent design system. `PageMasthead` in `src/modules/platform/operations/shared.tsx` adds individually themed editorial headers for companies, field subscriptions, payments, support, announcements, audit and settings. See [V8 design report](docs/V8_COMPLETE_REDESIGN.md) for the 12 workflow-specific treatments, mobile checks and disclosure of demo-only operations.

## V6 foundation preserved

- Stronger KOOMA logo/brand hierarchy and grouped sidebar navigation.
- Form fields designed as actual input surfaces: no border-on-wrapper around a second input.
- RTL by default for Arabic inputs; technical plan identifiers remain LTR.
- Unified card, typography, spacing and focus/hover states across existing dashboards.
- Dedicated **إضافة باقة جديدة** page with LIVE preview and validation.
- Search/filter plans; edit, disable and reactivate; an explicit confirmation for soft-disable.
- Enforces the **demo** equivalent of the backend guard: a plan with active/trial tenants cannot be disabled.
- Demo plan catalog is saved to `sessionStorage` and offered in the **new tenant** form during the same browsing session. Closing the session or clearing storage resets the demo.
- Original SaaS seed prices are **IQD**: Start 180,000 / Pro 350,000 / Business 750,000 per month.
- Preserved main navigation, companies, operations, billing UI, and mobile navigation patterns of V5.2.

## Routes / features

- `dashboard` — Overview KPIs (synthetic)
- `companies` — Tenant management, trial, suspend, owner reset **preview-only**
- `plans` — Plan catalog and dedicated create/edit form **preview-only**
- `payments` — Local sample payments **preview-only**
- `field`, `support`, `announcements`, `audit`, `settings` — Operations demonstration
- `auth` — Visual login and explicit **Preview** entry; not authenticated

## Project structure

```text
src/
├── app/                         # Shell and navigation
├── core/
│   ├── api/                     # Typed backend contracts + ready-to-wire client
│   └── catalogRuntime.ts        # Preview-only plan storage lookup
├── mocks/                       # Synthetic companies and seed plans
├── modules/platform/
│   ├── auth/                    # Login and tenant actions
│   ├── dashboard/               # KPI/overview
│   ├── tenants/                 # Tenant forms/list/detail
│   ├── plans/                   # Catalog, editor, preview and fixtures
│   └── operations/              # Additional central admin screens
└── shared/
    ├── ui/                     # Common primitives
    └── theme/                  # Shared styles + responsive + V6 styles
```

## API alignment

Read `docs/PLAN_API_CONTRACT.md` and `docs/BACKEND_CONTRACT_CHECKLIST.md`. Source of truth: `Kooma.Isp-main/docs/PLATFORM_API.md` and actual C# controller/service contracts. All platform routes are under `/api/v1/platform` and need a **platform access token**, not a tenant-owner token. The demo never uses production credentials.

**Important:** The backend's `DELETE /plans/{id}` means **soft disable**, not permanent deletion. The backend rejects disabling plans associated with active or trial tenant subscriptions (`409 conflict`). Changing catalog prices does not retroactively change existing tenant subscriptions.

## Before GitHub handoff

- Run `npm.cmd run build` and confirm success; do not present typechecking as completed without it.
- Inspect `git status` before commit; never include `node_modules/`, `.vs/`, `dist/`, `.env`, secrets or access tokens.
- Commit `package-lock.json` generated on a known Node.js version (Node 22 or 24 supported by recent Vite 6).
- Test at **320, 390, 768, 1024, 1440px**.
- Use a **private repository** / review branch; mark the release `Frontend Preview — API integration pending`.
- Execute the checks in `docs/FRONTEND_ACCEPTANCE.md`.


## V8.1 — Final Design Polish (Frontend Preview)

The V8.1 presentation release keeps all V8 demo functionality and API DTO shape intact and upgrades the visual navigation layer:

- Distinct, semantic **Lucide icons** for every navigation destination.
- Current-page icon and Arabic page name shown together in the desktop header **and the mobile toolbar**.
- Coordinated icons displayed alongside the hero title on **every page**, including company details, the plan editor, and the login screen.
- Contextual icon colors for network capacity, billing, ticket support, announcements and security.
- Consistent RTL fields, accessible focus outlines, and keyboard skip link.
- Responsive finishing details for mobile layouts as narrow as 320px.

This is a **final visual-design preview**, *not* a production-ready authenticated application. All data and modifications remain demo-only. No API authentication, billing, or real server-side enforcement is included.

### Build and QA before sharing

```powershell
npm.cmd install
npm.cmd run build
npm.cmd run dev -- --port 5175
```

Check all 9 menu destinations; check the company-detail screen, plan editing/adding screen, RTL search and form fields, modal overlays, and 320px/390px/768px/desktop widths. Vite normally selects port 5173, so use `--port 5175` if an older app already occupies 5173 or 5174. Use `Ctrl+C` to stop unused old development servers.

Only commit source/configuration/docs; never upload `.env`, `node_modules`, `.vs` or `dist`. Keep the repository private for team review.


## V8.2 — Mobile finishing pass

Mobile `المزيد` is now a compact bottom-sheet menu, the bell lives beside mobile search (demo notifications only), and giant hero ornaments were replaced with restrained data/readout compositions. See [V8.2 release checklist](docs/V8.2_MOBILE_FINISH.md).

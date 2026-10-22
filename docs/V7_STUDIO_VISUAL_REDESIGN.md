# KOOMA ISP OS — Studio V7 (Visual Redesign)

## What is changed

- New last-loaded visual stylesheet `src/shared/theme/studio-v7.css`, making the UI more distinct without disrupting V6 data models.
- Sidebar: ink-navy navigation, improved KOOMA branding, calm active state and information grouping.
- Dashboard: new editorial 'control center' hero with ornamental CSS orbit and clear *demo* label; increased typographic hierarchy.
- Dashboard KPIs: purposeful mixed-size grid, highlighting revenue and active companies with restrained colors.
- SaaS Plans: redesigned catalog hero, Pro-featured dark card, polished actions, editor fields, and live preview.
- Improved list/table surfaces, settings page affordances and shared buttons.
- Responsive rules for desktop, tablet, and mobile. Kept the existing V5.2 mobile bottom navigation.

## What is NOT changed

- No change to API models, contracts, or the backend. Plans changes remain demo/browser-local.
- No replacement for functional QA, device testing, accessibility review, or production security review.
- Existing V6 functions for companies, plans, subscriptions and operations remain in place.

## Files changed (for overlay)

- `src/modules/platform/dashboard/Dashboard.tsx` (adds an abstract, CSS-powered network identity visual to the hero)
- `src/main.tsx` (imports the new theme last)
- `src/shared/theme/studio-v7.css` (new)

## Installation

1. Copy these files into the existing KOOMA V6.0.1 project, preserving their folder paths. Create a backup first.
2. Run: `npm.cmd run build`
3. Run: `npm.cmd run dev -- --port 5174` (or use any available port).
4. Check 1440px, 1024px, 390px and 320px, then exercise the Plans editor and all navigation.

## Verification in this environment

- 25 TS/TSX/JS source files parsed without syntax diagnostics.
- 68 relative imports checked for target existence.
- All 8 CSS files were parsed with no top-level parser errors.
- Full `tsc -b && vite build` not executed here because npm project dependencies are not installed in this environment. The user should run `npm.cmd run build` before pushing.

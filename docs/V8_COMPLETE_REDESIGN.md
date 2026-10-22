# KOOMA ISP OS —  Atelier: every screen has a purpose

This is a visual redesign across the full Super Admin frontend. Retains React + TypeScript + existing UI state, demo actions and backend request field shapes. No actual authorization, API integration, billing, or network telemetry was added.

## Page-specific visual treatments
1. Sign in — split editorial dark visual and quiet light authentication card; preview remains clearly marked.
2. Dashboard — dark control-center hero, asymmetrical KPIs, chart and operational panels.
3. Company directory — identity masthead and high-density professional data console, table desktop and structured cards mobile.
4. Company profile — immersive license hero, capacity metrics and renewal/connection detail halves.
5. Field subscriptions — teal occupancy masthead, aggregate capacity meter, high-contrast capacity cards.
6. SaaS plans — editorial catalogue and feature plan, create/edit form with live preview.
7. Payments — deep-blue financial header, invoice ledger and payment status scannability.
8. Support — violet service-desk header, interactive state lanes and priority tickets.
9. Announcements — warm communications header, split compose/list studio with broadcast ribbon.
10. Security audit — graphite console masthead, event stream with high signal status.
11. Settings — parchment workspace header, vertical category selection and clean preference cards.
12. Overlays — add tenant, renew, access controls, confirmation and support ticket dialogs: shared field/buttons/modal polish.

## Test before merge
`npm.cmd install` / `npm.cmd run build` / `npm.cmd run dev -- --port 5174`
Preview login; dashboard; companies and details; field; plans & new plan; payments; support & ticket dialog; announcements compose; audit CSV; settings three tabs; modal flows. Test mobile at 320, 390, 768, desktop 1280+.

## Honest status
V8 is a frontend demo. API endpoints shown as reference labels are NOT called. Do not use real credentials. The capacity, invoice, user and financial metrics use MOCK records. Verify in a browser before replacing the team baseline.

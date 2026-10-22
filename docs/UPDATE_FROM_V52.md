# Updating from KOOMA V5.2 to V6

The safest path is opening the **complete V6 project** as a separate folder in Visual Studio and testing first. Do not mix entire folders with the old version until the build succeeds.

For the patch: keep the original project and copy the patch files to the **same relative paths**, replacing matching files. The patch includes new `PlanEditor.tsx`, `planCatalog.ts`, `plans-v6.css`, `polish-v6.css`, `catalogRuntime.ts`, and updated source files. Use the latest `package-lock.json` already on your machine; running `npm.cmd install` updates it as needed.

Run one at a time in Developer PowerShell:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd run dev
```

If the page is blank, open DevTools Console (F12) and look for actual JavaScript/import errors rather than ignoring them. Never paste the PowerShell greeting or terminal output as commands. Preserve the existing `vite.config.ts` exclusion for `.vs/`.

This release is FRONTEND DEMO: no real authentication, company suspension, payment, or plan mutation is performed against the server.

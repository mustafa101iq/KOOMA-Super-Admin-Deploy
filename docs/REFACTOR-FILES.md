# سجل ملفات إعادة الهيكلة

قائمة Git للتغييرات؛ R يعني نقل الملف، A إضافة، M تعديل، D إزالة الملف بعد فصل مسؤولياته.

| الحالة | الملف أوالنقل |
|---|---|
| M | `docs/ARCHITECTURE.md` |
| A | `docs/REFACTOR-FILES.md` |
| A | `docs/REFACTOR-REPORT.md` |
| M | `package-lock.json` |
| M | `package.json` |
| A | `src/app/AdminApplication.tsx` |
| M | `src/app/App.tsx` |
| A | `src/app/controllers/useAdminController.ts` |
| A | `src/app/layout/AdminLayout.tsx` |
| A | `src/app/layout/Header.tsx` |
| A | `src/app/layout/MobileNavigation.tsx` |
| A | `src/app/layout/Sidebar.tsx` |
| A | `src/app/providers/QueryProvider.tsx` |
| A | `src/app/routes/AppRoutes.tsx` |
| A | `src/app/routes/navigation.ts` |
| M | `src/core/api/adapters.ts` |
| R | `src/core/api/platform.types.ts` → `src/core/api/api.types.ts` |
| R | `src/core/api/client.ts` → `src/core/api/apiClient.ts` |
| M | `src/core/api/operations.live.ts` |
| M | `src/core/api/platform.service.ts` |
| M | `src/core/api/platform.settings.ts` |
| A | `src/core/api/queryKeys.ts` |
| A | `src/core/auth/AuthProvider.tsx` |
| M | `src/core/auth/RouteGuard.tsx` |
| M | `src/core/auth/permissions.ts` |
| A | `src/core/auth/roles.ts` |
| A | `src/core/auth/session.ts` |
| M | `src/core/catalogRuntime.ts` |
| A | `src/core/config/env.ts` |
| M | `src/mocks/data.ts` |
| A | `src/modules/activity/controllers/useLiveActivityController.ts` |
| A | `src/modules/activity/services/activity.service.ts` |
| R | `src/modules/platform/operations/AuditPage.tsx` → `src/modules/activity/ui/AuditPage.tsx` |
| R | `src/modules/platform/operations/LiveActivity.tsx` → `src/modules/activity/ui/LiveActivity.tsx` |
| A | `src/modules/announcements/controllers/useLiveAnnouncementsController.ts` |
| A | `src/modules/announcements/models/announcement.form.ts` |
| A | `src/modules/announcements/services/announcements.service.ts` |
| R | `src/modules/platform/operations/AnnouncementsPage.tsx` → `src/modules/announcements/ui/AnnouncementsPage.tsx` |
| R | `src/modules/platform/operations/LiveAnnouncements.tsx` → `src/modules/announcements/ui/LiveAnnouncements.tsx` |
| M | `src/modules/auth/models/auth.response.ts` |
| A | `src/modules/companies/controllers/useAddCompanyModalController.ts` |
| A | `src/modules/companies/controllers/useCompaniesQuery.ts` |
| A | `src/modules/companies/controllers/useCompanyController.ts` |
| A | `src/modules/companies/models/company.action.ts` |
| A | `src/modules/companies/models/company.form.ts` |
| A | `src/modules/companies/models/company.request.ts` |
| A | `src/modules/companies/models/company.response.ts` |
| A | `src/modules/companies/services/company.service.ts` |
| R | `src/modules/platform/tenants/AddTenantModal.tsx` → `src/modules/companies/ui/AddCompanyModal.tsx` |
| R | `src/modules/platform/tenants/TenantsPage.tsx` → `src/modules/companies/ui/CompaniesPage.tsx` |
| R | `src/modules/platform/auth/CompanyAdminAccess.tsx` → `src/modules/companies/ui/CompanyAdminAccess.tsx` |
| A | `src/modules/companies/ui/CompanyDetails.tsx` |
| A | `src/modules/companies/ui/CompanyModals.tsx` |
| R | `src/modules/platform/tenants/CompanyNetworkPanel.tsx` → `src/modules/companies/ui/CompanyNetworkPanel.tsx` |
| A | `src/modules/dashboard/controllers/useDashboardQuery.ts` |
| A | `src/modules/dashboard/services/dashboard.service.ts` |
| R | `src/modules/platform/dashboard/Dashboard.tsx` → `src/modules/dashboard/ui/Dashboard.tsx` |
| R | `src/modules/platform/dashboard/LiveDashboard.tsx` → `src/modules/dashboard/ui/LiveDashboard.tsx` |
| A | `src/modules/notifications/controllers/useNotificationsCenterController.ts` |
| A | `src/modules/notifications/models/notification.ts` |
| R | `src/modules/platform/operations/NotificationsCenter.tsx` → `src/modules/notifications/ui/NotificationsCenter.tsx` |
| A | `src/modules/payments/ui/PaymentsWorkspace.tsx` |
| R | `src/modules/platform/operations/PlatformPaymentsPage.tsx` → `src/modules/payments/ui/PlatformPaymentsPage.tsx` |
| A | `src/modules/plans/controllers/usePlanController.ts` |
| A | `src/modules/plans/controllers/usePlanEditorController.ts` |
| A | `src/modules/plans/controllers/usePlansQuery.ts` |
| A | `src/modules/plans/models/plan.form.ts` |
| R | `src/modules/platform/plans/planCatalog.ts` → `src/modules/plans/models/planCatalog.ts` |
| A | `src/modules/plans/services/plans.service.ts` |
| R | `src/modules/platform/plans/PlanEditor.tsx` → `src/modules/plans/ui/PlanEditor.tsx` |
| R | `src/modules/platform/plans/PlansPage.tsx` → `src/modules/plans/ui/PlansPage.tsx` |
| D | `src/modules/platform/operations/PlatformOperationsWorkspace.tsx` |
| A | `src/modules/settings/controllers/useSelfRegistrationSettingsController.ts` |
| A | `src/modules/settings/services/settings.service.ts` |
| R | `src/modules/platform/operations/SelfRegistrationSettings.tsx` → `src/modules/settings/ui/SelfRegistrationSettings.tsx` |
| R | `src/modules/platform/operations/SettingsPage.tsx` → `src/modules/settings/ui/SettingsPage.tsx` |
| A | `src/modules/settings/ui/SettingsWorkspace.tsx` |
| A | `src/modules/staff/controllers/usePlatformStaffPanelController.ts` |
| A | `src/modules/staff/models/staff.form.ts` |
| A | `src/modules/staff/services/staff.service.ts` |
| R | `src/modules/platform/operations/PlatformStaffPanel.tsx` → `src/modules/staff/ui/PlatformStaffPanel.tsx` |
| A | `src/modules/subscriptions/controllers/usePlatformUpgradeRequestsPanelController.ts` |
| A | `src/modules/subscriptions/services/subscriptions.service.ts` |
| R | `src/modules/platform/operations/FieldSubscriptionsPage.tsx` → `src/modules/subscriptions/ui/FieldSubscriptionsPage.tsx` |
| R | `src/modules/platform/operations/PlatformUpgradeRequestsPanel.tsx` → `src/modules/subscriptions/ui/PlatformUpgradeRequestsPanel.tsx` |
| R | `src/modules/platform/tenants/RenewSubscriptionModal.tsx` → `src/modules/subscriptions/ui/RenewSubscriptionModal.tsx` |
| R | `src/modules/platform/operations/SupportPage.tsx` → `src/modules/support/ui/SupportPage.tsx` |
| R | `src/shared/ui/unsavedChanges.ts` → `src/shared/hooks/unsavedChanges.ts` |
| R | `src/shared/ui/useDialogAccessibility.ts` → `src/shared/hooks/useDialogAccessibility.ts` |
| A | `src/shared/hooks/useFeatureService.ts` |
| R | `src/modules/platform/operations/shared.tsx` → `src/shared/ui/platformSections.tsx` |
| M | `tests/backend_settings_tests.cjs` |
| M | `tests/backend_update_integration.cjs` |
| M | `tests/backend_update_regression.cjs` |
| M | `tests/final-features-tests.cjs` |
| M | `tests/login_contract_tests.cjs` |
| M | `tests/login_proxy_tests.cjs` |
| A | `tests/module_boundaries_tests.cjs` |
| A | `tests/query_auth_architecture_tests.cjs` |
| M | `tests/session_security_loading_tests.cjs` |

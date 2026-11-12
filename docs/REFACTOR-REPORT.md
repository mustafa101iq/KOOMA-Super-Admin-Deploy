# تقرير إعادة الهيكلة المنفّذة

التنفيذ داخل المستودع المحلي نفسه وعلى master. لم يُنشأ مشروع أوBranch جديد. لم تتغير عقود Backend أوالهوية البصرية.

## الهيكل الفعلي

```text
src/
├── app/
│   ├── controllers/
│   │   └── useAdminController.ts
│   ├── layout/
│   │   ├── AdminLayout.tsx
│   │   ├── Header.tsx
│   │   ├── MobileNavigation.tsx
│   │   └── Sidebar.tsx
│   ├── providers/
│   │   └── QueryProvider.tsx
│   ├── routes/
│   │   ├── AppRoutes.tsx
│   │   └── navigation.ts
│   ├── AdminApplication.tsx
│   └── App.tsx
├── core/
│   ├── api/
│   │   ├── adapters.ts
│   │   ├── api.types.ts
│   │   ├── apiClient.ts
│   │   ├── operations.live.ts
│   │   ├── platform.service.ts
│   │   ├── platform.settings.ts
│   │   └── queryKeys.ts
│   ├── auth/
│   │   ├── AuthProvider.tsx
│   │   ├── RouteGuard.tsx
│   │   ├── permissions.ts
│   │   ├── roles.ts
│   │   └── session.ts
│   ├── config/
│   │   └── env.ts
│   ├── catalogRuntime.ts
│   ├── display.ts
│   └── money.ts
├── mocks/
│   └── data.ts
├── modules/
│   ├── activity/
│   │   ├── controllers/
│   │   │   └── useLiveActivityController.ts
│   │   ├── services/
│   │   │   └── activity.service.ts
│   │   └── ui/
│   │       ├── AuditPage.tsx
│   │       └── LiveActivity.tsx
│   ├── announcements/
│   │   ├── controllers/
│   │   │   └── useLiveAnnouncementsController.ts
│   │   ├── models/
│   │   │   └── announcement.form.ts
│   │   ├── services/
│   │   │   └── announcements.service.ts
│   │   └── ui/
│   │       ├── AnnouncementsPage.tsx
│   │       └── LiveAnnouncements.tsx
│   ├── auth/
│   │   ├── controllers/
│   │   │   └── useLoginController.ts
│   │   ├── models/
│   │   │   ├── auth.response.ts
│   │   │   └── login.form.ts
│   │   └── ui/
│   │       └── LoginPage.tsx
│   ├── companies/
│   │   ├── controllers/
│   │   │   ├── useAddCompanyModalController.ts
│   │   │   ├── useCompaniesQuery.ts
│   │   │   └── useCompanyController.ts
│   │   ├── models/
│   │   │   ├── company.action.ts
│   │   │   ├── company.form.ts
│   │   │   ├── company.request.ts
│   │   │   └── company.response.ts
│   │   ├── services/
│   │   │   └── company.service.ts
│   │   └── ui/
│   │       ├── AddCompanyModal.tsx
│   │       ├── CompaniesPage.tsx
│   │       ├── CompanyAdminAccess.tsx
│   │       ├── CompanyDetails.tsx
│   │       ├── CompanyModals.tsx
│   │       └── CompanyNetworkPanel.tsx
│   ├── dashboard/
│   │   ├── controllers/
│   │   │   └── useDashboardQuery.ts
│   │   ├── services/
│   │   │   └── dashboard.service.ts
│   │   └── ui/
│   │       ├── Dashboard.tsx
│   │       └── LiveDashboard.tsx
│   ├── notifications/
│   │   ├── controllers/
│   │   │   └── useNotificationsCenterController.ts
│   │   ├── models/
│   │   │   └── notification.ts
│   │   └── ui/
│   │       └── NotificationsCenter.tsx
│   ├── payments/
│   │   └── ui/
│   │       ├── PaymentsWorkspace.tsx
│   │       └── PlatformPaymentsPage.tsx
│   ├── plans/
│   │   ├── controllers/
│   │   │   ├── usePlanController.ts
│   │   │   ├── usePlanEditorController.ts
│   │   │   └── usePlansQuery.ts
│   │   ├── models/
│   │   │   ├── plan.form.ts
│   │   │   └── planCatalog.ts
│   │   ├── services/
│   │   │   └── plans.service.ts
│   │   └── ui/
│   │       ├── PlanEditor.tsx
│   │       └── PlansPage.tsx
│   ├── settings/
│   │   ├── controllers/
│   │   │   └── useSelfRegistrationSettingsController.ts
│   │   ├── services/
│   │   │   └── settings.service.ts
│   │   └── ui/
│   │       ├── SelfRegistrationSettings.tsx
│   │       ├── SettingsPage.tsx
│   │       └── SettingsWorkspace.tsx
│   ├── staff/
│   │   ├── controllers/
│   │   │   └── usePlatformStaffPanelController.ts
│   │   ├── models/
│   │   │   └── staff.form.ts
│   │   ├── services/
│   │   │   └── staff.service.ts
│   │   └── ui/
│   │       └── PlatformStaffPanel.tsx
│   ├── subscriptions/
│   │   ├── controllers/
│   │   │   └── usePlatformUpgradeRequestsPanelController.ts
│   │   ├── services/
│   │   │   └── subscriptions.service.ts
│   │   └── ui/
│   │       ├── FieldSubscriptionsPage.tsx
│   │       ├── PlatformUpgradeRequestsPanel.tsx
│   │       └── RenewSubscriptionModal.tsx
│   └── support/
│       └── ui/
│           └── SupportPage.tsx
├── shared/
│   ├── hooks/
│   │   ├── unsavedChanges.ts
│   │   ├── useDialogAccessibility.ts
│   │   └── useFeatureService.ts
│   ├── theme/
│   │   ├── adminSections.css
│   │   ├── atelier-v8.css
│   │   ├── companyAdminAccess.css
│   │   ├── final-v8.1.css
│   │   ├── integration-fixes.css
│   │   ├── live-api.css
│   │   ├── mobile-refinement-v8.2.css
│   │   ├── mobile-v52.css
│   │   ├── network-monitor.css
│   │   ├── operations-live.css
│   │   ├── plans-v6.css
│   │   ├── polish-v6.css
│   │   ├── presentation.css
│   │   ├── studio-v7.css
│   │   └── styles.css
│   └── ui/
│       ├── AppBoundary.tsx
│       ├── Metric.tsx
│       └── platformSections.tsx
├── main.tsx
└── vite-env.d.ts
```

## أهم النقل والإضافات

- App القديم فُصل إلى AuthProvider وuseAdminController وAppRoutes ومكونات Layout وCompanyModals.
- `modules/platform/tenants` أصبح `modules/companies/ui`، مع فصل CompaniesPage وCompanyDetails وإضافة Models وControllers وServices. نافذة التجديد أصبحت ضمن subscriptions.
- `modules/platform/auth/CompanyAdminAccess` أصبح ضمن companies، ونوع الإجراء أصبح ضمن Models.
- Dashboard والباقات انتقلا من platform إلى مجلدات مستقلة؛ منطق الباقات ومحررها منفصل عن JSX.
- عمليات platform وُزّعت إلى activity وannouncements وnotifications وpayments وsettings وstaff وsubscriptions وsupport. الخدمات الناقصة بقيت معلّمة كما كانت.
- الملف المختلط PlatformOperationsWorkspace فُصل إلى PaymentsWorkspace وSettingsWorkspace.
- hooks المشتركة انتقلت من shared/ui إلى shared/hooks. ملف الأقسام المشتركة انتقل إلى shared/ui/platformSections.
- client.ts أصبح apiClient.ts، وplatform.types.ts أصبح api.types.ts. أُضيفت env.ts وsession.ts وroles.ts وqueryKeys.ts وQueryProvider.
- أُضيفت @tanstack/react-query مع تحديث package-lock.json. لم تُضف مكتبة تنقل أوإدارة حالة أخرى.
- اختبارات العقود القديمة حُدّثت لتقرأ مواضع الملفات الجديدة دون إسقاط التحقق السابق. أُضيفت query_auth_architecture_tests.cjs وmodule_boundaries_tests.cjs.

## فصل النماذج

CompanyResponse يعيد استعمال DTO الحقيقي من api.types، وCompanyRequest يعيد استعمال CreateTenantRequest، بينما NewCompanyForm يحتفظ بأسماء حقول النموذج المختلفة مثل package وownerUsername. Company هو نموذج العرض الناتج من الموثّق toCompany؛ لم تُضف حقول إلى HTTP. توجد أيضاً نماذج نموذج الباقة ونموذج الموظف والتعميمات وعقد Adapter الإشعارات عند اختلاف المسؤوليات.

## التحقق والحدود

تُسجّل نتائج الفحوص النهائية في تقرير المحادثة. تغطي الاختبارات عقود النقل والتحقق، حماية الإنشاء غير المؤكد، التوافق بين الصلاحيات وطلبات القراءة، عزل Cache وإبطالها بعد التعديل، الخروج والانتهاء والاستجابات المتأخرة، وفصل UI عن خدمات HTTP وترتيب CSS.

اختُبرت واجهات Desktop عند1440×900 وMobile عند390×844 باستخدام Vite واستجابات اختبار محلية فقط: Dashboard، الشركات، الإضافة، التفاصيل والتجديد، محرر الباقات، الإعدادات والموظفون والتعميمات، قائمة المزيد والخروج. لا ادعاء بتنفيذ CRUD على Backend الحقيقي. بقيت APIs الناقصة وحدود MikroTik موثقة في ARCHITECTURE.md.

قائمة الملفات الكاملة مع عمليات النقل: [REFACTOR-FILES.md](REFACTOR-FILES.md).

النتيجة النهائية: نجح TypeScript وBuild وجميع ملفات الاختبارات الإحدى عشرة. ملف CSS الناتج مطابق بايتاً ببايت للنسخة السابقة: `index-w1U3ppBl.css`.

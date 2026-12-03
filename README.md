# KOOMA Super Admin — frontend-final

React 19 / TypeScript / Vite 6، لوحة إدارة KOOMA المركزية باللغة العربية وRTL.

## التشغيل والبناء

استخدم نسخة Node تدعم Vite6 وملف package-lock.json المرفق:

```powershell
npm.cmd ci
npm.cmd run typecheck
npm.cmd run build
$env:KOOMA_DEV_API_TARGET = 'https://test-api.altaif.app'
npm.cmd run dev
```

| البيئة | Origin | API |
|--------|--------|-----|
| Production | `https://api.altaif.app` | `https://api.altaif.app/api/v1` |
| Test / Staging | `https://test-api.altaif.app` | `https://test-api.altaif.app/api/v1` |

الواجهة تستعمل `/api/v1/platform`. يوجه Vite طلبات `/api` في التطوير فقط إلى `KOOMA_DEV_API_TARGET` (الافتراضي في `.env.local`: Test API)، أو `localhost:8000` إن لم يُحدد. لا تضع tokens أو كلمات مرور في متغيرات VITE؛ فهي مرئية للمتصفح. استخدم `.env.example` مرجعاً عاماً فقط.

للإنتاج/Staging على Coolify: راجع `DEPLOYMENT.md` — Dockerfile + nginx يخدمان `dist` ويعملان reverse proxy لـ `/api` و`/hubs` عبر متغير runtime‏ `API_UPSTREAM`.

تسجيل الدخول حقيقي. العمليات المدعومة مثل إنشاء الشركة وتعديل الإعدادات قد تكتب على السيرفر عند تشغيلها ضدAPI حقيقي؛ لا تستخدمها للاختبار دون بيئة معزولة وإذن. بوابة القراءة وMock المستخدمة في التدقيق أدوات منفصلة وليستا حماية مضمّنة في تطبيق الإنتاج.

## الاختبارات المحلية

```powershell
Get-ChildItem tests/*.cjs | ForEach-Object {
  node $_.FullName
  if ($LASTEXITCODE -ne 0) { throw "Test failed: $($_.Name)" }
}
```

المجموعة51 اختبار وحدة وعقد وMock، ولا تتصل بالسيرفر. لا تعادل قبولCRUD حقيقياً. نجح البناء النهائي منPowerShell العادي؛ سبق أن أعاقت بيئة التنفيذ الآلي تشغيلesbuild بخطأspawn EPERM، دون تغيير إعدادات الأمان.

## حالة التكامل

إعدادات التسجيل الذاتي تستخدمGET/PATCH settings ومعرف باقة نصياً منGET plans. أكدت قراءةالسيرفر الحقول الثلاثة؛ الحفظ اختُبرMock فقط. حالات الاشتراك الخمس ورسائل401/403/409/422 وحماية تكرارإنشاء غير مؤكد موجودة.

نفس جرس الإشعارات وقائمته جاهزان لنقاط الربط؛ لا عقدPlatform Notifications منشور حتى فحص2026-11-09. لا إشعارات وهمية أوإشعارات مالك كبديل. التعميمات ونشاط الشركات أرجعا404 علىالسيرفر رغم عقد محليقديم؛ الدعم والفوترة وAudit الشامل يحتاجون عقودBackend. المعاينات المحلية موسومة وليست بياناتإنتاج.

النسخة لمراجعةالكود وليست موافقةنشر. لا تتضمنBackend أوقاعدةبيانات أونشرآلي. التفاصيل فيdocs/RELEASE-VERIFICATION.md وdocs/BACKEND-REQUIREMENTS.md.

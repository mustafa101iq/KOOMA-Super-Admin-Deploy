# KOOMA — فجوات Backend للفواتير والإشعارات والدعم والتعميمات

تاريخ الفحص: 2026-11-20. الخادم آنذاك: sslip.io (قديم). الحالي: Test `https://test-api.altaif.app/api/v1/platform` · Production `https://api.altaif.app/api/v1/platform`.

طريقة الفحص (قراءة فقط، بدون جلسة وبدون أي كتابة):
- `GET` بلا توكن: المسار الموجود يرجع `401 unauthenticated`، والمفقود يرجع `404`.
- `OPTIONS`: الخادم يرجع `405` مع ترويسة `Allow` التي تكشف الـmethods المسجّلة للمسار.
- **Swagger منشور فعلاً** (تصحيح 2026-11-20): الصفحة على `/api/docs` (وليس `/swagger`)، وملف التوصيف على `/swagger/platform/swagger.json` (يرجع 200). المسارات التي جُرّبت أولاً (`/swagger/v1/swagger.json`، `/swagger/index.html`، `/openapi/v1.json`) ترجع 404 لأن `RoutePrefix = "api/docs"` وأسماء الوثائق `platform` و`agent` و`subscriber`.

## 1. ما هو موجود على الخادم المنشور (ومربوط الآن بالواجهة)

| الميزة | المسار | Methods (من Allow) | مستخدم في الواجهة |
|---|---|---|---|
| الفواتير | `/invoices` | GET, POST | GET (قائمة، `page`/`per_page`) |
| | `/invoices/{id:guid}` | GET, PATCH | GET (تفاصيل) |
| | `/invoices/{id:guid}/payments` | POST | POST تسجيل دفعة |
| الإشعارات | `/notifications` | GET | GET |
| | `/notifications/summary` | GET | GET (عدد غير المقروء) |
| | `/notifications/{id:guid}/read` | PATCH | PATCH |
| | `/notifications/read-all` | POST | POST |
| الدعم | `/support/tickets` | GET, POST | GET (قائمة) |
| | `/support/tickets/summary` | GET | GET (عدّادات الحالات) |
| | `/support/tickets/{id:guid}` | GET, PATCH | GET تفاصيل، PATCH الحالة |
| | `/support/tickets/{id:guid}/messages` | POST | POST رد |
| التعميمات | `/announcements` | GET, POST | GET, POST |
| | `/announcements/{id:guid}` | GET, PATCH, DELETE | PATCH, DELETE |
| أخرى مكتشفة | `/audit-logs` | GET | غير مستخدم بعد |

الكود: `src/core/api/features.live.ts` (فواتير/إشعارات/دعم) و`src/core/api/operations.live.ts` (تعميمات).

## 2. ما ينقص الـBackend (مطلوب من فريق الخادم)

### 2.1 حالة المطابقة مع Swagger (2026-11-20)
- **أجسام الطلبات: مطابَقة.** كل ما ترسله الواجهة (48 طلباً: المسار والـmethod وأسماء الحقول والحقول الإلزامية والقيود) يُفحص تلقائياً ضد نسخة من العقد محفوظة في `docs/swagger-platform.snapshot.json` عبر `tests/swagger_contract_tests.cjs`.
- **صُحِّح بعد المطابقة:** (1) التعميمات كانت ترسل `audience` نصاً؛ العقد يطلب `all_tenants` أو `tenant_ids` مع `publish`، فصارت الواجهة تحوّل الفئة إلى معرّفات الشركات. (2) الدعم كان يرسل `assignee_id`؛ العقد `assigned_to_platform_user_id` و`clear_assignee`. (3) مبلغ الدفعة محدود بـint32 (2,147,483,647).
- **الاستجابات: غير مؤكدة.** Swagger يكتب لكل استجابة «OK» فقط بلا مخطط، فشكل الاستجابات أدناه ما زال تقديرياً، والواجهة تعالجه بـnormalizers دفاعية (`src/modules/*/models/*.normalize.ts`). **المطلوب من فريق الخادم:** تعريف DTOs للاستجابات في Swagger (`[ProducesResponseType]`).
- **مسار تستعمله الواجهة وغير موجود في العقد:** `GET /tenants/{id}/network` (لوحة شبكة الشركة في تفاصيل الشركة).
- **مسارات موجودة في العقد وغير مستخدمة بعد:** `GET /audit-logs`، `GET /stats/tenants`، `GET/PATCH /tenants/{id}/subscription`، `GET /app-version` و`PUT /app-version/{platform}`، `PATCH /tenants/{id}`.

### 2.2 الفواتير — DTOs مطلوب تثبيتها
- `GET /invoices` — Response متوقع: `data: Invoice[]` + `meta{page,per_page,total}`، مع فلاتر `status`, `tenant_id`, `from`, `to`.
  `Invoice = {id, number, tenant:{id,name}, plan_id, plan_name, period_start, period_end, amount, paid_amount, balance, currency:'IQD', status:'pending'|'paid'|'partially_paid'|'overdue'|'cancelled', issued_at, due_at, paid_at, payments?: Payment[]}`
- `POST /invoices/{id}/payments` — Request **مطابق للعقد** (`CreatePlatformInvoicePaymentRequest`): `{amount:int32 ≥1, method:string, reference:string≤120|null, paid_at:date-time, idempotency_key:string≤100 (إلزامي)}`، والعقد يقبل أيضاً الترويسة `Idempotency-Key`.
  غير مؤكد: قيم `method` المقبولة (العقد يكتبها `string` فقط؛ الواجهة ترسل `cash|bank_transfer|zain_cash|asia_hawala|other`)، رفض التكرار بـ`409`، `422` لمبلغ أكبر من الرصيد، والـResponse.
- `POST /invoices` (`CreatePlatformInvoiceRequest`: `tenant_id`, `amount`, `due_at`, `period_start`, `period_end`, `note`, `issue`) و`PATCH /invoices/{id}` (`amount`, `due_at`, `period_*`, `note`, `status`) **موجودان في العقد وغير مستخدمين** في الواجهة (إنشاء الفاتورة من المنصة غير مطلوب حالياً؛ ويحتاج قيم `status` المسموحة).
- الصلاحية: لا يوجد في `PLATFORM_PERMISSIONS` اسم لصلاحية الفوترة. الواجهة تُظهر زر «تسجيل دفعة» لمن يملك `manageBilling` أو `manageSubscriptions`، والخادم هو الحكم النهائي (403). المطلوب: اسم الصلاحية الرسمي وإضافته لـ`/auth/me`.

### 2.3 الإشعارات
- `GET /notifications` — متوقع: `[{id,title,body,created_at,read_at|is_read,target:{kind,id}}]`. الواجهة تقبل أيضاً `message`, `is_read`, `kind`.
- `GET /notifications/summary` — متوقع `{unread_count}`.
- `PATCH /notifications/{id}/read` و`POST /notifications/read-all` — بلا جسم؛ المطلوب تأكيد أنها لا تتطلب جسماً وأنها idempotent.
- غير موجود: آلية لحظية (SSE/SignalR)؛ الواجهة تقرأ عند فتح المركز فقط.

### 2.4 الدعم
- `GET /support/tickets` — متوقع: `[{id,number,subject,body,tenant:{id,name},status,priority,category,assignee:{id,name}|null,created_at,updated_at}]`.
- `GET /support/tickets/{id}` — يتضمن `messages:[{id,body,author:{name},author_type:'platform'|'tenant',created_at}]`.
- `GET /support/tickets/summary` — متوقع `{open,in_progress,closed,total}` (الواجهة تقبل أيضاً `by_status` أو مصفوفة `{status,count}`).
- `PATCH /support/tickets/{id}` — العقد: `{status?, priority?, assigned_to_platform_user_id?, clear_assignee}`. الواجهة ترسل `status` فقط. **غير مؤكد:** قيم `status` المقبولة (العقد `string`؛ الواجهة ترسل `open|in_progress|closed`)، وقائمة الموظفين القابلين للإسناد (لإسناد التذاكر من الواجهة).
- `POST /support/tickets/{id}/messages` — مطابق للعقد: `{body}` (إلزامي).
- `POST /support/tickets` (`tenant_id`, `subject≤200`, `body`, `priority?`) موجود في العقد وغير مستخدم (إنشاء تذكرة من المنصة غير مطلوب حالياً).
- `GET /support/tickets` يقبل فلاتر `tenant_id`, `status`, `priority`, `assigned_to`, `q`.
- الصلاحية: لا يوجد اسم صلاحية دعم؛ الخادم يفرض 403.

### 2.5 التعميمات
- المسار منشور وجسم الطلب **مطابق للعقد**: إنشاء `{title≤200, body, all_tenants, tenant_ids?, publish}` وتعديل `{title?, body?, status?, all_tenants?, tenant_ids?}`.
- العقد لا يعرف «فئات» الجمهور. الواجهة تحوّل اختيار المستخدم إلى `all_tenants: true` («جميع الشركات») أو إلى `tenant_ids` تحسبها من قائمة الشركات الحالية (الفعالة / التجريبية / تراخيصها تنتهي خلال 14 يوماً). المطلوب من الخادم لو أراد فئات رسمية: دعم `audience` أو `segment` في الطلب.
- التعديل من الواجهة يغيّر العنوان والنص فقط، ولا يعيد تحديد المستلمين.
- غير مؤكد: شكل الاستجابة `{id,title,body,status,date|created_at,recipients}`، وقيم `status` (`draft|published`)، وهل `publish:true` يرسل الإشعار للمالكين فوراً.

## 3. أشكال الاستجابات المؤكدة من الخادم الحي (2026-11-20)

قُرئت بجلسة المستخدم على `localhost:5173` بطلبات GET فقط (لم تُرسل أي كتابة). سُجّلت الأشكال (أسماء الحقول وأنواعها) دون القيم الشخصية. كل الاستجابات بالغلاف `{success:true, data, meta?}`، والقوائم المرقّمة تعيد `meta:{page,per_page,total}`.

| المسار | الحالة | الشكل الحقيقي | ملاحظات / إصلاح الواجهة |
|---|---|---|---|
| `GET /auth/me` | 200 | `{user:{id,name,username,phone,role,permissions[],active}}` | مطابق |
| `GET /dashboard` | 200 | `{tenants:{total,active,suspended,subscription_expired},plans_breakdown[{plan_id,count}],pending_upgrade_requests,estimated_mrr,new_tenants_this_month,recent_tenants[{id,name,plan_id,created_at}]}` | مطابق |
| `GET /plans` | 200 | مصفوفة `{id,name,monthly_price,subscriber_limit,tower_limit,description,active,tenants_count,sort_order}` | مطابق (بلا meta) |
| `GET /tenants?page&per_page=100` | 200 | `PlatformTenant` + حقل إضافي `billing_period_mode` + meta | مطابق (الحقل الإضافي غير مستخدم) |
| `GET /plan-upgrade-requests` | 200 | `{id,tenant{id,name,slug},current_plan_id,requested_plan_id,status,created_by{id,name},created_at}` + meta | لا يوجد `note` في الاستجابة (الواجهة تعرض «بدون ملاحظة»). الحالات: `pending`, `approved` |
| `GET /invoices?page=1&per_page=50` | 200 | `data:[]`, `meta.total=0` | لا توجد فواتير بعد؛ **شكل عنصر الفاتورة لم يُرَ** |
| `GET /support/tickets?page=1&per_page=50` | 200 | `{id,tenant_id,tenant_name,code,subject,status,priority,created_by_type,created_by_id,created_at,updated_at}` + meta | مطابق للمطبّع (`code` → رقم التذكرة) |
| `GET /support/tickets/summary` | 200 | `{open,in_progress,waiting_tenant,resolved,closed,total}` | **أُصلح**: `waiting_tenant` كان يُهمل → يُحتسب «قيد المعالجة»، و`resolved` → «مغلقة» |
| `GET /support/tickets/{id}` | 200 | الحقول أعلاه + `messages[{id,author_type,author_id,author_name,body,created_at}]` | **أُصلح**: `author_type` قيمه `tenant_user`/`platform_user`؛ ردود فريق KOOMA كانت تظهر كأنها من الشركة. لا يوجد `body` للتذكرة (أول رسالة هي النص) |
| `GET /announcements` | 200 | `{id,title,body,status,all_tenants,tenant_ids[],created_by_platform_user_id,created_by_name,published_at,created_at,updated_at}` + meta | **أُصلح**: لا يوجد `audience` ولا `recipients`؛ كانت الواجهة تعرض «— · 0 مستلم». الآن الجمهور من `all_tenants`/`tenant_ids`، ويُخفى عدد المستلمين، ويظهر الناشر وشارة الحالة |
| `GET /tenant-activity` | 200 | `{id,tenant_id,tenant_name,actor_type,actor_id,actor_name,action,kind,title,subtitle,subject_type,subject_id,created_at}` + meta (20 افتراضياً، total=90) | **أُصلح**: العنوان كان يعرض رمز الفئة (`subscriber`) بدل `title`؛ و`subtitle` كتفاصيل. **ترقيم**: كانت الواجهة تقرأ أول 20 فقط؛ الآن تقرأ حتى 200 (`per_page=100`) |
| `GET /notifications?page=1&per_page=30` | 200 | `{id,kind,title,body,subject_type,subject_id,read,created_at}` + meta | مطابق (`read` منطقي؛ `kind`: announcement_published, tenant_created, upgrade_requested, upgrade_resolved, support_ticket_opened, support_ticket_replied) |
| `GET /notifications/summary` | 200 | `{unread_count}` | مطابق |
| `GET /settings` | 200 | `{default_trial_days,default_trial_plan_id,self_registration_enabled,updated_at}` | مطابق |
| `GET /staff?page&per_page=100` | 200 | `{id,name,username,phone,role,permissions[],active}` + meta | مطابق؛ الأدوار: superAdmin, ops, billing |

قيم الحالات المرصودة للتذاكر: `open`, `in_progress`, `waiting_tenant`, `resolved`, `closed`؛ الأولوية: `normal`. Swagger لا يعرّف enums لأي منها، ولا أي schema للاستجابات.

## 4. ما لم يُتحقق منه
- لم تُرسل أي كتابة (POST/PATCH/DELETE) إلى الخادم الحقيقي. جميع مسارات الكتابة اختُبرت فقط ضد Mock API محلي، وأجسام طلباتها فُحصت ضد عقد Swagger.
- **الفواتير**: القائمة فارغة على الخادم، فشكل عنصر الفاتورة وتفاصيلها (`GET /invoices/{id}`) والدفعات لم تُرَ بعد؛ المطبّع يبقى دفاعياً. المطلوب من فريق الخادم: مثال استجابة أو إنشاء فاتورة اختبارية.
- قيم `method` للدفعات وقيم `status` للفواتير والتعميمات (غير `published`) غير معرّفة في Swagger.
- قبول الخادم لقيم `status` في `PATCH /support/tickets/{id}` (`open`/`in_progress`/`closed`) لم يُختبر حياً (كتابة).

## 5. خطأ 500 عند تسجيل دفعة (2026-11-22)
- `POST /invoices/{id}/payments` على الفاتورة `INV-202611-0001` رجع **HTTP 500 `server_error` «حدث خطأ غير متوقع»**، وهو رد `ExceptionMiddleware` لاستثناء غير معالج داخل Backend. ليس خطأ تحقق (التحقق يرجع 422).
- الجسم المرسل كان مطابقاً للعقد: `{amount:100000, method:"cash", reference:"44", paid_at, idempotency_key}`.
- تعديلات الواجهة لإزالة أي سبب محتمل من جهتنا: إرسال ترويسة `Idempotency-Key` المعرّفة في Swagger إضافة للحقل في الجسم، وحصر `method` بقيم Backend (`cash`, `zain_cash`, `bank_card`)، ومنع `paid_at` المستقبلي.
- **مطلوب من فريق الخادم** إذا تكرر 500 بعد هذه التعديلات: سجل الاستثناء (stack trace) لهذا الطلب، وتحويل الخطأ إلى 4xx واضح إن كان سببه بيانات.
- ملاحظة: مثال Swagger UI لـ`POST /invoices` يغلّف الحقول بـ`{"request": {...}}` وهذا خطأ في التوثيق؛ العقد الفعلي (`CreatePlatformInvoiceRequest`) مسطّح، والتغليف يسبب 422 على `amount`.
## 6. تحديث 2026-11-23 — المراحل A/B/C/D/E

### ما رُبط الآن
| الميزة | المسار | الحالة |
|---|---|---|
| دفع الفواتير | `POST /invoices/{id}/payments` + ترويسة `Idempotency-Key` | الدفع فقط لحالة الخادم `issued`/`partially_paid`؛ مفتاح جديد عند تغيّر بيانات الدفعة بعد محاولة؛ رسائل لـ `invoice_not_payable`, `invoice_already_paid`, `invoice_cancelled`, `amount_exceeds_balance`, `idempotency_conflict`, `invalid_payment_method`. الصلاحية: `managePlatformBilling` فقط |
| إصدار المسودة | `PATCH /invoices/{id}` `{"status":"issued"}` | زر «إصدار الفاتورة» للمسودات |
| الجلسة الدائمة | `POST /auth/refresh` `{refresh_token}` | تجديد قبل الانتهاء بدقيقة، تجديد واحد + إعادة الطلب عند 401، قفل بين التبويبات (Web Locks) لأن الخادم يدوّر الرمز |
| الدعم اللحظي | SignalR `/hubs/support-tickets` (`JoinTicket`/`LeaveTicket`، حدث `support.message.created`) | المسار موجود على الخادم (401 بدون رمز). الحالات الخمس والأولويات الأربع |
| سجل التدقيق | `GET /audit-logs?q&from&to&page&per_page` | يستبدل «السجل الأمني التجريبي»؛ صلاحية `viewPlatformAudit` |
| إصدار تطبيق الوكيل | `GET /app-version`، `PUT /app-version/{platform}` | عرض + تعديل بعد تأكيد (لم يُختبر PUT على الخادم) |

### موجود في العقد لكن غير مربوط بعد
- `GET /stats/tenants?period&from&to` — إحصاءات زمنية؛ مكانها الطبيعي الرئيسية، وتعديلها خارج نطاق «لا إعادة تصميم للرئيسية».
- `GET/PATCH /tenants/{id}/subscription` — تفاصيل/تعديل اشتراك شركة؛ الواجهة تعرض الاشتراك من قائمة الشركات وتستخدم renew/start-trial فقط.
- `GET /tenants/{id}/stats` — معرّف في `platform.service` لكن غير مستخدم في الواجهة.

### لا يوجد في العقد (تبقى محلية وموسومة بوضوح)
- إعدادات مساحة العمل في صفحة الإعدادات: اسم المنصة، بريد التواصل، الدولة، المنطقة الزمنية، التحقق بخطوتين، سجل عمليات الإدارة، وضع الصيانة، قنوات WhatsApp/البريد/Push. المطلوب: `GET/PATCH /api/v1/platform/settings` يتضمن `platform_name, contact_email, country, timezone, require_2fa, maintenance_mode, notification_channels{whatsapp,email,push}`.
- مراقبة شبكة الشركة: `GET /tenants/{id}/network` غير موجود في العقد (اللوحة معطّلة بقرار الفريق).
- قائمة/ملخص التذاكر اللحظي والإشعارات اللحظية: الـHub يبث رسائل التذكرة المفتوحة فقط.
- شكل الاستجابات: Swagger ما زال يعرّف كل الاستجابات بـ«OK» بلا schema؛ كل القراءات تمر على normalizers دفاعية.
## 7. تحديث 2026-11-23 (ب) — ميزات منتج جديدة على مسارات موجودة
| الميزة | المسار | ملاحظة |
|---|---|---|
| إسناد التذكرة وتغيير أولويتها | `PATCH /support/tickets/{id}` (`assigned_to_platform_user_id` / `clear_assignee` / `priority`) + `GET /staff` لقائمة المسؤولين | لم يُجرَّب حياً (كتابة) |
| «يحتاج إجراء» في الرئيسية | قراءة فقط: `/invoices`، `/support/tickets/summary`، بيانات `/dashboard` والشركات | — |
| تقرير التحصيل وأعمار الديون | محسوب في الواجهة من `/invoices` | لا يوجد مسار تقارير مالية على الخادم؛ إن أضيف `GET /reports/collections` يُستبدل الحساب المحلي |
| تعديل بيانات الشركة | `GET/PATCH /tenants/{id}` (name, phone, timezone) | لم يُجرَّب حياً (كتابة) |
| الإعدادات المحلية | — | خيارات التحقق بخطوتين ووضع الصيانة والتذكيرات معطّلة بوسم «غير متاح على الخادم». المطلوب لتفعيلها: `GET/PATCH /settings` بحقول `require_2fa`, `maintenance_mode`, `expiry_reminders{enabled,days_before,channels}` |
## 8. تحديث 2026-11-25 — بيانات التواصل في الدعم وتنسيق أرقام الهواتف
**ما يرجعه الخادم فعلاً (مستخدم الآن في نافذة التذكرة):**
- من التذكرة: `tenant_id`, `tenant_name`, المسؤول (`assigned_to_platform_user_id` + الاسم)، و`author_name` لكل رسالة.
- من `GET /tenants/{id}` (قراءة فقط، مخزّن مؤقتاً لكل شركة): `name`, `phone`, `owner{name, username, phone}`.
- من `GET /staff`: `phone` الموظف المسؤول.
- زر واتساب = رابط `https://wa.me/964…` مشتق من رقم الهاتف نفسه، وليس حقلاً من الخادم.

**غير موجود في العقد (لم يُخترع في الواجهة):**
| الحقل المطلوب | أين | السبب |
|---|---|---|
| `email` | `PlatformTenant` و`owner` (و`CreatePlatformTenantRequest`/`UpdatePlatformTenantRequest`) | لا يوجد بريد للشركة أو المالك، فلا زر `mailto:` |
| `whatsapp_phone` (اختياري) | `PlatformTenant` | إذا كان رقم واتساب الشركة يختلف عن رقم الهاتف؛ الآن نستخدم `phone` |
| `contact_phone` / `phone` لمنشئ التذكرة | `GET /support/tickets/{id}` (`created_by`) | التذكرة ترجع `created_by_id` فقط بلا اسم أو رقم لمستخدم الشركة الذي فتحها |
| `address` / `governorate` | `PlatformTenant` | المحافظة في الواجهة تأتي من بيانات تجريبية فقط |

**أرقام الهواتف:** الواجهة ترسل دائماً الصيغة المحلية `07XXXXXXXXX` (11 رقماً) كما في أمثلة العقد. مقترح للخادم: التحقق من نفس القاعدة في `PhoneNormalizer` (الآن يقبل أي أرقام بطول ≥10).
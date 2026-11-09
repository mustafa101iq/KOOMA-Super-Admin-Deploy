# KOOMA — متطلبات Backend المتبقية

تاريخ الأدلة: 2026-11-09. البيئة الخارجية غير مثبتة كـStaging؛ جميع الكتابات ممنوعة. المصدر: Swagger المنشور `swagger/platform/swagger.json`، ومصفوفة القراءة في `backend-update-api-evidence.jsonl`. لا يوجد تغيير Backend ضمن هذا التسليم.

المسارات المقترحة أدناه **تصميم للتفاوض وليست APIs موجودة أو مستخدمة في الكود**. يجب اعتماد الأسماء وDTOs والصلاحيات في Swagger قبل توصيلها. الغلاف المقترح `{success,data}`، والخطأ `{success:false,error:{code,message,details}}`؛401 جلسة غير صالحة،403 صلاحية،409 تعارض،422 حقول غير صالحة،5xx فشل خدمة.

## إشعارات Super Admin

- الموجود: لا يوجد Platform Notifications contract في Swagger؛ إشعارات تطبيق المالك لا تصلح بديلاً.
- المقترح: `GET /api/v1/platform/notifications?cursor=&unread_only=` و`PATCH /api/v1/platform/notifications/{id}/read`.
- Request: القراءة بمعاملات cursor/limit؛ تأكيد القراءة بلا معلومات حساب من العميل؛ الهوية من الجلسة.
- Response المقترح: `{items:[{id,title,body,created_at,read_at,target:{kind,id}}],unread_count,next_cursor}`؛ تحديث القراءة يعيد id/read_at والعداد المؤكد.
- الصلاحية: قراءة إشعارات المستخدم الحالي وتغيير حالتها فقط؛ تحديد سياسة إشعارات الفريق من التيم. لا يسمح بقراءة إشعارات مستخدم آخر.
- الأخطاء:401/403/404/422/5xx. الاختبار: العزل بين المستخدمين، عداد صحيح، قراءة متكررة idempotent، pagination، روابط أهداف محذوفة.
- النقل: اتفقوا على polling أوSSE/SignalR والمصادقة وإعادة الاتصال أولاً؛ لم يُنفذ اتصال وهمي.
- الأثر: يمنع إطلاق مركز إشعارات حي؛ يمكن تأجيله بإقرار المنتج مع إبقاء Backend Pending. المكوّن والـadapter جاهزان للمراجعة، الربط الفعلي غير منفذ.

## التعميمات

- المسار المحلي الفعلي في المصدر القديم: `/api/v1/platform/announcements`؛ GET الحقيقي404 والمسار غائب عن Swagger المنشور. لا دليل على مسار بديل.
- المطلوب: نشر/تصحيح Controller routing وتوثيق GET/POST وPATCH/DELETE `/{id}` الموجود محلياً، أو تزويد الواجهة بالمسار البديل الحقيقي.
- Request في التكامل المحلي: إنشاء title/body/audience؛ تعديل title/body؛ حذف id. يلزم اعتماد قيم audience وحدود النص رسمياً.
- Response المتوقعة محلياً: قائمة `{id,title,body,audience,status,date,recipients}`؛ التعديل `{updated:number}`؛ الحذف `{deleted:number}`. التيم يثبت هذه البنية وحدود التجميع قبل القبول.
- الصلاحيات: تحديد صلاحية قراءة/إدارة تعميمات Platform منفصلة عن صلاحيات مالك الشركة؛ لا نستنتج اسم permission.
- الأخطاء:401/403/404/409/422/5xx؛ اختبار الجمهور، فصل الشركات، صلاحية التعديل والحذف، التجميع والنتيجة الخالية في بيئة معزولة.
- الأثر: مانع لإعلان التعميمات متكاملة؛ CRUD ناجح Mock فقط. لا ضمان SMS/WhatsApp/Push من هذا العقد.

## أنشطة الشركات وAudit الشامل

- المحلي `/api/v1/platform/tenant-activity` GET؛ المنشور404 وغائب عن Swagger. المطلوب نشر المسار وتثبيت DTO: `{id,actor,action,subject,detail,date,source,tenant_id}` وفق المصدر المحلي، وآلية pagination/filtering إذا كانت مطلوبة. واجهة اليوم تبحث ضمن آخر200 نتيجة وتصفّحها محلياً.
- Request الحالي GET بلا جسم؛ الصلاحية المطلوبة قراءة نشاط الشركات من Platform (اسمها يحدده التيم). اختبارات401/403/empty/فصل البيانات/الترتيب/الحدود. يمنع إعلان نشاط حقيقي حتى يرجع200 بعقد موثق.
- Audit الشامل غير متوفر؛ المقترح GET `/api/v1/platform/audit-logs` بمعاملات cursor/from/to/actor/action/target/result؛ Response `{items:[{id,actor,action,target,occurred_at,result,correlation_id}],next_cursor}`.
- Audit للقراءة فقط وبصلاحية مخصصة، مع منع تسريب كلمات المرور والرموز؛ اختبار الصلاحيات والفلاتر وعدم قابلية تعديل السجلات. أخطاء401/403/422/5xx. مانع إذا كان Audit متطلب إطلاق؛ لا يجوز اعتبار نشاط الشركات Audit شاملاً.

## الدعم المركزي

- لا عقد Platform Support في Swagger؛ لا يُستخدم API دعم المشتركين.
- مقترح GET/POST `/api/v1/platform/support/tickets`،GET/PATCH `/{id}`،POST `/{id}/replies`.
- Requests مقترحة: إنشاء `{tenant_id,subject,body,priority}`؛ رد `{body}`؛ تعديل جزئي `{status?,assignee_id?}`؛ فلاتر status/tenant/assignee/cursor.
- Response `{items:[{id,tenant_id,subject,status,priority,assignee_id,created_at,updated_at}],next_cursor}`،تفاصيل تتضمن replies/author/timestamps.
- صلاحيات قراءة/رد/إسناد مستقلة بحسب الدور؛ تحقق tenant scope وحق الوصول للمرفقات إن أضيفت.401/403/404/409/422/5xx.
- القبول: دورة تذكرة ورد وإسناد وتعارض تحديث في بيئة معزولة. مانع للدعم المركزي الحقيقي؛ المعاينة المحلية موسومة وليست نجاح API.

## فوترة KOOMA SaaS

- لا عقد لفواتير/دفعات المنصة في Swagger. MRR تقدير اشتراكات وليس تحصيلاً.
- مقترح GET `/api/v1/platform/billing/invoices` وGET `/{id}` وPOST `/{id}/payments`؛ لا تُستخدم مدفوعات مشترك شركة ISP.
- Requests مقترحة: فلاتر tenant/status/date/cursor؛ تأكيد `{amount,currency,method,reference,paid_at,idempotency_key}` مع تعريف العملة والضرائب والتسويات من التيم.
- Response مقترح invoice `{id,tenant_id,period,amount,currency,status,due_at,payments}` وpayment `{id,invoice_id,amount,status,paid_at}`.
- صلاحية فوترة مع فصل القراءة والتأكيد؛ تحقق409 عند التكرار و422 للقيم،401/403/404/5xx. اختبار التسويات/التزامن/عدم تكرار الدفع في بيئة معزولة فقط.
- مانع لأي إعلان دفع حقيقي. معاينة الفواتير الموجودة محلية وموسومة؛ لا تؤكد تحصيلاً فعلياً.

## Settings والصلاحيات وقبول الإصدار

- GET/PATCH `/api/v1/platform/settings` موجودان. PATCH الجزئي: `{default_trial_days?:integer(1..90),default_trial_plan_id?:string,self_registration_enabled?:boolean}`؛ معرف الباقة من GET plans مثل `start`، ليس UUID. ResponseGET الحقيقي: data يحوي الحقول الثلاثة وupdated_at.
- GET نجح؛ PATCH اختُبر Mock فقط. مطلوب اعتماد permission الدقيق وتوثيق استجابة200 والصلاحيات الأدنى في Swagger، واختبار حفظ/إعادة قراءة/401/403/409/422 والتزامن في بيئة معزولة. هذه بوابة قبول إطلاق إعدادات مؤثرة على التسجيل.
- Login المنشور يشترط8 أحرف؛ الحسابات القديمة الأقصر تحتاج سياسة Backend رسمية. لا إزالة للتحقق ولا إعادة تعيين حساب ضمن هذا التسليم. Request identifier/password؛401 اعتماد غير صالح و422 حقول؛ Response عقد tokens/user الحالي. اختبار إبطال الجلسات والأدوار الأقل لا يزال مطلوباً.
- إنشاء الشركات: يلزم اختبار409 والتعارضات المتزامنة والحفظ المطابق وidempotency على Backend. حماية الواجهة محلية للجلسة ولا تضمن منع التكرار بين الأجهزة. لا تتغير مسارات أوDTOs الإنشاء هنا.
- الترقيات: قبول ends_at اختياري وشرح تمديد الشهر بحسب التقرير؛ مطلوب اختبار توقيتUTC ونهاية الشهر وإعادة التفعيل والطلب المكرر محلياً لدى Backend. لم نختبر قبول ترقية حقيقية.

لا يوصف الإصدار بأنه مكتمل التكامل حتى تحسم هذه المتطلبات أو يعتمد المنتج رسمياً استبعاد الميزات غير المدعومة من الإصدار الأول.

# KOOMA Super Admin — تشغيل API محلياً على macOS

شغّل الأوامر من مجلد المشروع الذي يحتوي package.json. استخدم نسخة Node المعتمدة لدى التيم، ثم ثبّت الحزم من lockfile عند تجهيز نسخة جديدة:

```sh
npm ci
cp .env.example .env.local
```

عدّل `.env.local` محلياً فقط:

```dotenv
VITE_PLATFORM_API_BASE_URL=/api/v1/platform
KOOMA_DEV_API_TARGET=https://YOUR-APPROVED-BACKEND
```

استبدل الهدف بأصل السيرفر المعتمد، دون إضافة `/api/v1/platform` أوبيانات دخول أوToken. الملف مستبعد من Git. المتغير KOOMA_* خاص بخادم التطوير؛ لا تضع أسراراً في VITE_* لأنها مرئية للمتصفح.

```sh
# أزل متغير الطرفية القديم إن كان مضبوطاً؛ له أولوية على .env.local.
unset KOOMA_DEV_API_TARGET
npm run typecheck
npm run build
npm run dev
```

افتح http://localhost:5173. أعد تشغيل Vite بعد تعديل البيئة. للحفاظ على Backend محلي يمكن ترك الهدف `http://localhost:8000`. إذا كان المنفذ5173 مستخدماً، لا تدخل إلى نسخة قديمة دون التحقق من الطرفية والمجلد الجاري تشغيله.

الاختبارات المحلية لا تستعمل حسابات حقيقية:

```sh
for file in tests/*.cjs; do node "$file" || exit 1; done
```

## تشخيص الدخول من Network

1. POST `/api/v1/platform/auth/login` يجب أن يصل إلى أصل Backend عبر Vite، دون تغيير prefix. لا تنسخ Request Body أوAuthorization إلى المحادثات أوالتذاكر.
2. بعد نجاحه، ترسل الواجهة GET `/api/v1/platform/auth/me` إلى نفس الأصل، مع Bearer الصادر من الدخول. لا تنشئ جلسة قبل تأكيد user.active.
3. افحص HTTP status وContent-Type لكل مسار بصورة منفصلة. HTML200 يشير إلى صفحة بدلاً منAPI؛ ليس نجاح دخول.
4. خطأ502 مع development_proxy_unreachable يعني أن Vite لم يصل إلى الهدف؛ افحص العنوان وتشغيل الخادم وHTTPS. لا تعطل التحقق من الشهادات.
5. network_error يعني عدم اكتمال اتصال المتصفح، وقد يرتبط بالشبكة أوTLS أوCORS عند استدعاء أصل مختلف مباشرة. لا يمكن تحديد السبب التفصيلي من fetch وحده.
6. JSON صحيح دون غلاف success/data هو اختلاف عقدAPI، ويظهر بذلك. تبقى تفاصيل401/403/409/422 محفوظة؛ نجاح login وحده لا يثبت نجاح auth/me.

Proxy التطوير لا يغيّر إعدادات الإنتاج، ولا يكفي رفع ملفات dist لاستضافةAPI. يحتاج الإنتاج إلى توجيه /api معتمد لدى التيم. لا Deploy أوتعديل Backend ضمن هذا الإصلاح.

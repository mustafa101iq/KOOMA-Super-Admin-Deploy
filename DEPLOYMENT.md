# نشر KOOMA Super Admin — Coolify (Staging أولاً)

React/Vite SPA تُبنى إلى `dist` وتُخدم عبر nginx. الطلبات النسبية `/api` و`/hubs` تُمرَّر إلى Backend عبر `API_UPSTREAM`.

## Base URLs

| البيئة | Origin (`API_UPSTREAM`) | API |
|--------|-------------------------|-----|
| **Production** | `https://api.altaif.app` | `https://api.altaif.app/api/v1` |
| **Test / Staging** | `https://test-api.altaif.app` | `https://test-api.altaif.app/api/v1` |

لوحة Super Admin تستدعي `/api/v1/platform`. فحص الصحة: `{origin}/health/live`.

## متطلبات

| بند | قيمة |
|-----|------|
| Dockerfile | `/Dockerfile` |
| Build Context | `/` |
| Internal Port | `80` |
| Health | `/health` |
| Build Arg | `VITE_PLATFORM_API_BASE_URL=/api/v1/platform` |
| Runtime Env | `API_UPSTREAM=https://<backend-origin>` بدون مسار `/api` |

`API_UPSTREAM` أصل فقط (Staging):

```bash
API_UPSTREAM=https://test-api.altaif.app
```

للإنتاج:

```bash
API_UPSTREAM=https://api.altaif.app
```

لا تضع tokens في متغيرات `VITE_*`.

## Staging على Coolify

1. Project مناسب (مثلاً `Kooma ISP Backend` أو مشروع Admin منفصل) → Environment **`staging`**.
2. Add Resource → Application.
3. Source: GitHub → `tabarak21/KOOMA-Super-Admin-New` (أو fork الخاص بك).
4. Branch: **`master`** أو `release/frontend-final` حسب ما تريد نشره.
5. Build Pack: **Dockerfile**.
6. Ports Exposes: **`80`**.
7. Environment Variables:

```bash
API_UPSTREAM=https://test-api.altaif.app
```

8. Build Arguments (إن وُجد الحقل):

```bash
VITE_PLATFORM_API_BASE_URL=/api/v1/platform
```

9. Domain + Let's Encrypt، ثم Deploy.
10. على تطبيق الـ Backend أضف CORS لأصل الأدمن:

```bash
Cors__AllowedOrigins__0=https://<admin-staging-domain>
```

## تحقق بعد Deploy

- `https://<admin-domain>/` تفتح لوحة الدخول
- `https://<admin-domain>/health` → `ok`
- تسجيل الدخول يصل إلى `/api/v1/platform/...` عبر نفس الدومين
- SignalR عبر `/hubs/...` إن لزم
- Backend health: `https://test-api.altaif.app/health/live` (أو production المقابل)

## Production

لا تُنشئ تطبيق production ولا تغيّر الدومين الحي إلا بموافقة صريحة. عند الموافقة:

```bash
API_UPSTREAM=https://api.altaif.app
```

مع CORS مطابق لدومين الأدمن الحي.

## بناء محلي (اختياري)

```bash
docker build -t kooma-super-admin .
docker run --rm -p 8088:80 \
  -e API_UPSTREAM=https://test-api.altaif.app \
  kooma-super-admin
```

بدون Docker:

```bash
npm ci
npm run build
npm run preview
```

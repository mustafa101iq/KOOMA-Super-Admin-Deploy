# الاختبارات

| الأمر | ماذا يفحص |
|---|---|
| `npm run typecheck` | أنواع TypeScript |
| `npm run test:unit` | كل ملفات `tests/*.cjs`: المنطق، والمطبّعات، ومطابقة طلبات الواجهة لعقد Swagger (`docs/swagger-platform.snapshot.json`) |
| `npm run test:e2e` | اختبار واجهة حقيقي (Playwright) لكل صفحة ونافذة رئيسية، على الحاسوب (1366px) والموبايل (375px)، مع مقارنة لقطات الشاشة |
| `npm run build` | بناء الإنتاج |

## اختبار الواجهة (E2E)

- يعمل **على خادم وهمي محلي فقط** (`e2e/mock-api.cjs`، بيانات وحسابات وهمية) ولا يتصل بالخادم الحقيقي أبداً.
- يشغّل تلقائياً الخادم الوهمي على `8799` ونسخة Vite على `5199` (انظر `playwright.config.cjs`).
- الوقت مثبّت على `2026-11-23` حتى تبقى الحالات (مثل «متأخرة») ثابتة.
- اللقطات المرجعية في `e2e/__screenshots__/` (سُجّلت على Windows؛ لذلك يعمل CI على `windows-latest`).

**الغرض:** أي تغيير غير مقصود في أي صفحة يفشل الاختبار ويُظهر الفرق في `test-results/` (صورة `-diff.png`).

عند تغيير مقصود في الواجهة: راجع الفروق ثم اعتمدها بـ
```
npx playwright test --update-snapshots=changed
```

## على هذا الجهاز (القرص C شبه ممتلئ)

اضبط هذه المتغيرات قبل الأوامر حتى تُكتب الملفات المؤقتة والمتصفح على القرص E:
```
$env:TEMP='E:\kooma-tmp'; $env:TMP='E:\kooma-tmp'; $env:npm_config_cache='E:\kooma-cache\npm'; $env:PLAYWRIGHT_BROWSERS_PATH='E:\kooma-cache\ms-playwright'
```

## CI

`.github/workflows/ci.yml` يشغّل الأوامر الأربعة مع كل push إلى `master` وكل Pull Request، ويرفع نتائج Playwright عند الفشل.

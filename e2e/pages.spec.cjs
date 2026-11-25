// Visual regression of every page and main dialog (desktop + mobile) against the local mock.
// Guards "no impact on the rest of the site": any unintended UI change fails here.
const {test, expect} = require('@playwright/test');

const FIXED_NOW = new Date('2026-11-23T10:00:00+03:00');

async function login(page) {
  await page.clock.setFixedTime(FIXED_NOW);
  await page.goto('/');
  await page.getByPlaceholder('أدخل المعرّف').fill('mock.admin');
  await page.locator('input[type=password]').fill('mock-password-123'); // fake, mock-only
  await page.locator('button[type=submit]').click();
  await expect(page.locator('input[type=password]')).toHaveCount(0);
  await settle(page);
}
async function settle(page) {
  await page.waitForLoadState('networkidle').catch(() => {});
  await page.waitForTimeout(600);
}
/** In-app navigation (works on mobile where the sidebar is a hidden drawer). */
async function go(page, label) {
  const found = await page.evaluate(l => {
    const el = [...document.querySelectorAll('#kooma-sidebar button, #kooma-sidebar a, aside button, aside a')].find(b => b.textContent.trim() === l);
    if (el) el.click(); return !!el;
  }, label);
  expect(found, `nav item ${label}`).toBeTruthy();
  await settle(page);
}
const clickFirst = async (page, selector) => { const ok = await page.evaluate(s => { const el = [...document.querySelectorAll(s)].find(e => e.offsetParent !== null) ?? document.querySelector(s); el?.click(); return !!el; }, selector); expect(ok, selector).toBeTruthy(); await settle(page); };
const clickText = async (page, text) => { const ok = await page.evaluate(t => { const el = [...document.querySelectorAll('button')].find(b => b.textContent.trim().includes(t) && b.offsetParent !== null); el?.click(); return !!el; }, text); expect(ok, text).toBeTruthy(); await settle(page); };
// Soft: keep going after a mismatch so one run reports every page that changed.
const shot = (page, name) => expect.soft(page).toHaveScreenshot(`${name}.png`, {fullPage: true});

test('login page', async ({page}) => {
  await page.clock.setFixedTime(FIXED_NOW);
  await page.goto('/');
  await settle(page);
  await shot(page, '00-login');
});

/** Home cards load their own data after the page: wait until both have finished. */
async function homeReady(page) {
  await page.waitForFunction(() => {
    const action = document.querySelector('.kooma-todo-panel'), growth = document.querySelector('.kooma-growth-panel');
    const actionDone = !action || action.querySelector('.kooma-todo-list li') || action.textContent.includes('لا شيء ينتظرك');
    const growthDone = !growth || !growth.textContent.includes('جارٍ التحميل');
    return actionDone && growthDone;
  }, null, {timeout: 15_000});
  await settle(page);
}

test('every page renders as before', async ({page}) => {
  await login(page);
  await homeReady(page);
  await shot(page, '01-home');
  await go(page, 'الشركات والأبراج'); await shot(page, '02-companies');
  await clickFirst(page, '.sx-company, .sx-card button'); await shot(page, '03-company-detail');
  await go(page, 'الاشتراكات الميدانية'); await shot(page, '04-field');
  await go(page, 'باقات المنصة SaaS'); await shot(page, '05-plans');
  await go(page, 'المدفوعات والتحصيل'); await shot(page, '06-payments');
  await go(page, 'الدعم الفني للشركات'); await shot(page, '07-support');
  await go(page, 'الإعلانات والتعميمات'); await shot(page, '08-announcements');
  await go(page, 'سجل العمليات الأمني'); await shot(page, '09-activity');
  await clickText(page, 'سجل تدقيق المنصة'); await shot(page, '10-audit');
  await go(page, 'إعدادات النظام'); await shot(page, '11-settings');
  await clickText(page, 'الأمان والصلاحيات'); await shot(page, '12-settings-security');
});

test('main dialogs render as before', async ({page}) => {
  await login(page);
  await go(page, 'المدفوعات والتحصيل');
  await clickText(page, 'التفاصيل'); await shot(page, '20-invoice-dialog');
  await clickFirst(page, '.kooma-invoice-dialog .modal-footer .btn.light');
  await go(page, 'الدعم الفني للشركات');
  await clickFirst(page, '.admin-ticket'); await shot(page, '21-ticket-dialog');
  await clickFirst(page, '.admin-ticket-dialog .modal-footer .btn.light');
  await clickFirst(page, 'button.top-create'); await shot(page, '22-add-company-dialog');
});

test('phone inputs: digits only, max 11, +964 and Arabic digits, Arabic error', async ({page}) => {
  await login(page);
  await clickFirst(page, 'button.top-create');
  const [company, owner] = [page.locator('.modal input.kf-phone-input').nth(0), page.locator('.modal input.kf-phone-input').nth(1)];
  await company.pressSequentially('0770-123-4567 89');
  await expect(company).toHaveValue('0770 123 4567');
  await owner.fill('+964 780 000 0001');
  await expect(owner).toHaveValue('0780 000 0001');
  await company.fill('');
  await company.pressSequentially('٠٧٧٠١٢٣');
  await expect(company).toHaveValue('0770 123');
  await company.blur();
  await expect(page.locator('.modal .error[role=alert]').first()).toContainText('11 رقماً');
  await shot(page, '23-add-company-phone-error');
  // Ticket dialog: company contact with tel: and WhatsApp links (read-only GET /tenants/{id}).
  await clickFirst(page, '.modal-header .icon-btn');
  await go(page, 'الدعم الفني للشركات');
  await clickFirst(page, '.admin-ticket');
  const card = page.locator('.kooma-ticket-contact');
  await expect(card.locator('a[href="tel:+9647701234560"]').first()).toBeVisible();
  await expect(card.locator('a[href="https://wa.me/9647800000000"]')).toBeVisible();
  await expect(card).toContainText('0770 123 4560');
  await expect(card).toContainText('سارة الدعم');
  await shot(page, '24-ticket-contact');
});

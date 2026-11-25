// Local mock of the KOOMA Platform API for E2E / visual tests ONLY.
// Fake data, fake credentials. Response shapes mirror the live server (observed 2026-11-20..23).
// Usage: MOCK_PORT=8799 node e2e/mock-api.cjs
const http = require('http');
const PORT = Number(process.env.MOCK_PORT || 8799);
const P = '/api/v1/platform';
const g = i => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
const user = {id: g(900), name: 'مدير تجريبي', username: 'mock.admin', phone: '07700000000', role: 'superAdmin', active: true,
  permissions: ['viewTenants', 'manageTenants', 'managePlans', 'manageSubscriptions', 'reviewUpgradeRequests', 'viewPlatformStats', 'managePlatformStaff',
    'managePlatformBilling', 'managePlatformSupport', 'manageAnnouncements', 'viewPlatformAudit', 'viewTenantActivity']};
const plans = [
  {id: 'start', name: 'KOOMA Start', monthly_price: 180000, subscriber_limit: 500, tower_limit: 5, description: 'للشبكات الصغيرة', active: true, tenants_count: 2, sort_order: 1},
  {id: 'pro', name: 'KOOMA Pro', monthly_price: 350000, subscriber_limit: 2500, tower_limit: 20, description: 'للشبكات المتوسطة', active: true, tenants_count: 1, sort_order: 2},
  {id: 'business', name: 'KOOMA Business', monthly_price: 1250000, subscriber_limit: 15000, tower_limit: 120, description: 'للموزعين', active: true, tenants_count: 1, sort_order: 3},
];
const tenants = [
  ['شبكة النور للاتصالات', 'pro', 1840, 2500, 12, 20, 'active', 'active', '2026-12-30'],
  ['شبكة الفرات السريعة', 'business', 12500, 15000, 88, 120, 'active', 'active', '2027-01-15'],
  ['منظومة دجلة للإنترنت', 'start', 420, 500, 4, 5, 'active', 'trial', '2026-11-28'],
  ['برج الفرات لخدمات النت', 'start', 300, 500, 3, 5, 'suspended', 'expired', '2026-10-10'],
].map(([name, plan, su, sl, tu, tl, st, sub, ends], i) => ({id: g(i + 1), name, slug: `net-${i + 1}`, phone: `0770123456${i}`, status: st, timezone: 'Asia/Baghdad', billing_period_mode: 'monthly',
  plan_id: plan, plan_name: plan, subscription_status: sub, ends_at: `${ends}T00:00:00Z`, subscribers_used: su, subscriber_limit: sl, towers_used: tu, tower_limit: tl,
  owner: {id: g(100 + i), name: 'مالك ' + (i + 1), username: 'owner' + (i + 1), phone: '0780000000' + i}, created_at: '2026-09-01T10:00:00Z'}));
const invoices = [
  {id: g(101), tenant_id: g(1), tenant_name: 'شبكة النور للاتصالات', number: 'INV-202611-0001', amount: 350000, paid_amount: 350000, currency: 'IQD', status: 'paid', due_at: '2026-10-15', period_start: '2026-10-01', period_end: '2026-10-31', note: '', created_at: '2026-10-01T09:00:00Z', updated_at: '2026-10-12T09:00:00Z', payments: [{id: 'p1', amount: 350000, method: 'zain_cash', reference: 'ZC-1', paid_at: '2026-10-12T11:00:00Z'}]},
  {id: g(102), tenant_id: g(2), tenant_name: 'شبكة الفرات السريعة', number: 'INV-202611-0002', amount: 1250000, paid_amount: 500000, currency: 'IQD', status: 'partially_paid', due_at: '2026-11-30', period_start: '2026-11-01', period_end: '2026-11-30', note: 'دفعة أولى', created_at: '2026-11-01T09:00:00Z', updated_at: '2026-11-05T09:00:00Z', payments: []},
  {id: g(103), tenant_id: g(3), tenant_name: 'منظومة دجلة للإنترنت', number: 'INV-202611-0003', amount: 180000, paid_amount: 0, currency: 'IQD', status: 'draft', due_at: '2026-12-05', period_start: '', period_end: '', note: '', created_at: '2026-11-20T09:00:00Z', updated_at: '2026-11-20T09:00:00Z', payments: []},
  {id: g(104), tenant_id: g(4), tenant_name: 'برج الفرات لخدمات النت', number: 'INV-202610-0004', amount: 180000, paid_amount: 0, currency: 'IQD', status: 'issued', due_at: '2026-09-20', period_start: '2026-09-01', period_end: '2026-09-30', note: '', created_at: '2026-09-01T09:00:00Z', updated_at: '2026-09-01T09:00:00Z', payments: []},
];
const tickets = [
  {id: g(201), tenant_id: g(1), tenant_name: 'شبكة النور للاتصالات', code: 'PS-202611-0001', subject: 'استفسار عن تحديث حدود الباقة', status: 'open', priority: 'high', created_by_type: 'tenant_user', created_by_id: g(100), created_at: '2026-11-18T08:00:00Z', updated_at: '2026-11-19T10:30:00Z', assigned_to_platform_user_id: g(901), assigned_to_name: 'سارة الدعم',
    messages: [{id: 'm1', author_type: 'tenant_user', author_id: g(100), author_name: 'مالك 1', body: 'نريد التأكد من عدد الأبراج المتاح بعد الترقية.', created_at: '2026-11-18T08:00:00Z'},
      {id: 'm2', author_type: 'platform_user', author_id: g(900), author_name: 'فريق الدعم', body: 'الحد بعد الترقية 120 برجاً.', created_at: '2026-11-19T10:30:00Z'}]},
  {id: g(202), tenant_id: g(3), tenant_name: 'منظومة دجلة للإنترنت', code: 'PS-202611-0002', subject: 'صعوبة في تسجيل الدخول', status: 'waiting_tenant', priority: 'normal', created_by_type: 'tenant_user', created_by_id: g(102), created_at: '2026-11-17T08:00:00Z', updated_at: '2026-11-18T09:00:00Z', messages: []},
  {id: g(203), tenant_id: g(2), tenant_name: 'شبكة الفرات السريعة', code: 'PS-202611-0003', subject: 'طلب نسخة من فاتورة الترخيص', status: 'resolved', priority: 'low', created_by_type: 'tenant_user', created_by_id: g(101), created_at: '2026-11-10T08:00:00Z', updated_at: '2026-11-12T09:00:00Z', messages: []},
];
const staff = [{...user}, {id: g(901), name: 'سارة الدعم', username: 'sara.support', phone: '07711111111', role: 'support', active: true, permissions: ['viewTenants', 'managePlatformSupport']}];
const json = (res, status, obj) => { res.writeHead(status, {'Content-Type': 'application/json; charset=utf-8'}); res.end(JSON.stringify(obj)); };
const ok = (res, data, status = 200, meta) => json(res, status, meta ? {success: true, data, meta} : {success: true, data});
const fail = (res, status, code, message, details) => json(res, status, {success: false, error: {code, message, details}});
const paged = (res, url, list) => { const page = Number(url.searchParams.get('page') || 1), per = Number(url.searchParams.get('per_page') || 20);
  return ok(res, list.slice((page - 1) * per, page * per), 200, {page, per_page: per, total: list.length}); };
const log = [];

http.createServer((req, res) => {
  let body = ''; req.on('data', c => body += c); req.on('end', () => {
    const url = new URL(req.url, 'http://x'); const p = url.pathname.startsWith(P) ? url.pathname.slice(P.length) : url.pathname; const m = req.method;
    log.push(`${m} ${url.pathname}${url.search}`);
    const b = () => { try { return JSON.parse(body || '{}'); } catch { return {}; } };
    if (m === 'POST' && p === '/auth/login') return ok(res, {access_token: 'mock-access', refresh_token: 'mock-refresh-0', token_type: 'Bearer', expires_in: 3600, user});
    if (m === 'POST' && p === '/auth/refresh') return b().refresh_token ? ok(res, {access_token: 'mock-access', refresh_token: 'mock-refresh-' + Date.now(), token_type: 'Bearer', expires_in: 3600}) : fail(res, 401, 'invalid_refresh_token', 'x');
    if (p === '/auth/logout') return ok(res, {logged_out: true});
    if (p.startsWith('/hubs/')) return fail(res, 404, 'not_found', 'no hub in mock');
    if (!/Bearer mock-access/.test(req.headers.authorization || '')) return fail(res, 401, 'unauthenticated', 'يجب تسجيل الدخول');
    if (p === '/auth/me') return ok(res, {user});
    if (p === '/__log') return ok(res, log);
    if (p === '/dashboard') return ok(res, {tenants: {total: 4, active: 3, suspended: 1, subscription_expired: 1}, plans_breakdown: [{plan_id: 'start', count: 2}, {plan_id: 'pro', count: 1}, {plan_id: 'business', count: 1}], pending_upgrade_requests: 1, estimated_mrr: 1780000, new_tenants_this_month: 1, recent_tenants: tenants.map(t => ({id: t.id, name: t.name, plan_id: t.plan_id, created_at: t.created_at}))});
    if (p === '/stats/tenants') return ok(res, {rows: [{label: 'الأسبوع 1', from: '2026-11-01', to: '2026-11-07', new_tenants: 1}, {label: 'الأسبوع 2', from: '2026-11-08', to: '2026-11-14', new_tenants: 0}, {label: 'الأسبوع 3', from: '2026-11-15', to: '2026-11-21', new_tenants: 2}]});
    if (p === '/tenants' && m === 'GET') return paged(res, url, tenants);
    let x;
    if ((x = p.match(/^\/tenants\/([^/]+)$/))) { const t = tenants.find(v => v.id === x[1]); if (!t) return fail(res, 404, 'not_found', 'x'); if (m === 'PATCH') { Object.assign(t, b()); return ok(res, t); } return ok(res, t); }
    if ((x = p.match(/^\/tenants\/([^/]+)\/subscription$/))) { const t = tenants.find(v => v.id === x[1]); if (!t) return fail(res, 404, 'not_found', 'x'); const plan = plans.find(pl => pl.id === t.plan_id);
      if (m === 'PATCH') { const v = b(); if (v.plan_id) t.plan_id = v.plan_id; if (v.ends_at) t.ends_at = v.ends_at + 'T00:00:00Z'; if (v.status) t.subscription_status = v.status; }
      return ok(res, {tenant_id: t.id, plan_id: t.plan_id, plan_name: plan?.name ?? t.plan_id, status: t.subscription_status, monthly_price: plan?.monthly_price ?? 0, subscriber_limit: t.subscriber_limit, tower_limit: t.tower_limit, subscribers_used: t.subscribers_used, towers_used: t.towers_used, starts_at: '2026-10-01', ends_at: t.ends_at}); }
    if ((x = p.match(/^\/tenants\/([^/]+)\/stats$/))) return ok(res, {tenant_id: x[1], subscribers_used: 100, subscriber_limit: 500, towers_used: 2, tower_limit: 5, staff_count: 3, subscription_status: 'active', remaining_days: 20, usage: {subscribers_percent: 20, towers_percent: 40}});
    if (p === '/plans') return ok(res, plans);
    if (p === '/settings') return ok(res, {self_registration_enabled: true, default_trial_days: 7, default_trial_plan_id: 'start', updated_at: '2026-11-01T00:00:00Z'});
    if (p === '/staff') return paged(res, url, staff);
    if (p === '/plan-upgrade-requests') return paged(res, url, [{id: g(501), tenant: {id: g(3), name: 'منظومة دجلة للإنترنت', slug: 'net-3'}, current_plan_id: 'start', requested_plan_id: 'pro', status: 'pending', created_by: {id: g(102), name: 'مالك 3'}, created_at: '2026-11-17T08:00:00Z'}]);
    if (p === '/tenant-activity') return paged(res, url, [{id: 'a1', tenant_id: g(1), tenant_name: 'شبكة النور للاتصالات', actor_type: 'user', actor_id: g(100), actor_name: 'مالك 1', action: 'subscriber', kind: 'subscriber', title: 'أُضيف مشترك جديد', subtitle: 'باقة 25 ميگا', subject_type: 'subscriber', subject_id: 's1', created_at: '2026-11-19T10:00:00Z'}]);
    if (p === '/audit-logs') return paged(res, url, [{id: 'l1', actor_platform_user_id: g(900), actor_name: 'مدير تجريبي', action: 'invoice.create', target_type: 'invoice', target_id: g(103), outcome: 'success', metadata: '{"amount":180000}', created_at: '2026-11-20T09:00:00Z'}]);
    if (p === '/app-version') return ok(res, [{platform: 'android', latest_version: '1.0.0', min_supported_version: '1.0.0', title: '', message: '', store_url: 'https://play.google.com/store/apps/details?id=dev.kooma.mock', android_in_app_update: false, changelog: [], updated_at: '2026-11-10T00:00:00Z'}]);
    if ((x = p.match(/^\/app-version\/([^/]+)$/))) return ok(res, {platform: x[1], ...b()});
    if (p === '/invoices' && m === 'GET') return paged(res, url, invoices);
    if (p === '/invoices' && m === 'POST') { const v = b(); const inv = {id: g(110 + invoices.length), tenant_id: v.tenant_id, tenant_name: tenants.find(t => t.id === v.tenant_id)?.name ?? '', number: 'INV-NEW', amount: v.amount, paid_amount: 0, currency: 'IQD', status: v.issue ? 'issued' : 'draft', due_at: v.due_at || '', period_start: v.period_start || '', period_end: v.period_end || '', note: v.note || '', created_at: new Date().toISOString(), updated_at: new Date().toISOString(), payments: []}; invoices.push(inv); return ok(res, inv, 201); }
    if ((x = p.match(/^\/invoices\/([^/]+)$/))) { const inv = invoices.find(v => v.id === x[1]); if (!inv) return fail(res, 404, 'not_found', 'x'); if (m === 'PATCH') Object.assign(inv, b()); return ok(res, inv); }
    if ((x = p.match(/^\/invoices\/([^/]+)\/payments$/)) && m === 'POST') { const inv = invoices.find(v => v.id === x[1]); const v = b(); if (!['issued', 'partially_paid'].includes(inv.status)) return fail(res, 422, 'invoice_not_payable', 'x'); inv.paid_amount += v.amount; inv.status = inv.paid_amount >= inv.amount ? 'paid' : 'partially_paid'; inv.payments.push({id: 'p' + Date.now(), amount: v.amount, method: v.method, reference: v.reference, paid_at: v.paid_at || new Date().toISOString()}); return ok(res, inv, 201); }
    if (p === '/notifications') return paged(res, url, [{id: g(301), kind: 'support_ticket_opened', title: 'تذكرة دعم جديدة', body: 'شبكة النور فتحت تذكرة.', subject_type: 'ticket', subject_id: g(201), read: false, created_at: '2026-11-18T08:01:00Z'}]);
    if (p === '/notifications/summary') return ok(res, {unread_count: 1});
    if (p === '/support/tickets' && m === 'GET') return paged(res, url, tickets.map(({messages, ...t}) => t));
    if (p === '/support/tickets' && m === 'POST') { const v = b(); const t = {id: g(210 + tickets.length), tenant_id: v.tenant_id, tenant_name: tenants.find(q => q.id === v.tenant_id)?.name ?? '', code: 'PS-NEW', subject: v.subject, status: 'open', priority: v.priority || 'normal', created_by_type: 'platform_user', created_by_id: user.id, created_at: new Date().toISOString(), updated_at: new Date().toISOString(), messages: [{id: 'mn', author_type: 'platform_user', author_id: user.id, author_name: user.name, body: v.body, created_at: new Date().toISOString()}]}; tickets.push(t); return ok(res, t, 201); }
    if (p === '/support/tickets/summary') { const c = s => tickets.filter(t => t.status === s).length; return ok(res, {open: c('open'), in_progress: c('in_progress'), waiting_tenant: c('waiting_tenant'), resolved: c('resolved'), closed: c('closed'), total: tickets.length}); }
    if ((x = p.match(/^\/support\/tickets\/([^/]+)$/))) { const t = tickets.find(v => v.id === x[1]); if (!t) return fail(res, 404, 'not_found', 'x');
      if (m === 'PATCH') { const v = b(); if (v.status) t.status = v.status; if (v.priority) t.priority = v.priority; if (v.clear_assignee) { delete t.assigned_to_platform_user_id; delete t.assigned_to_name; } if (v.assigned_to_platform_user_id) { t.assigned_to_platform_user_id = v.assigned_to_platform_user_id; t.assigned_to_name = staff.find(s => s.id === v.assigned_to_platform_user_id)?.name; } }
      return ok(res, t); }
    if ((x = p.match(/^\/support\/tickets\/([^/]+)\/messages$/)) && m === 'POST') { const t = tickets.find(v => v.id === x[1]); const msg = {id: 'm' + Date.now(), author_type: 'platform_user', author_id: user.id, author_name: user.name, body: b().body, created_at: new Date().toISOString()}; t.messages.push(msg); return ok(res, msg, 201); }
    if (p === '/announcements' && m === 'GET') return paged(res, url, [{id: g(401), title: 'تحديثات إدارة الاشتراكات', body: 'تحسينات جديدة على شاشة الاشتراكات متاحة الآن.', status: 'published', all_tenants: true, tenant_ids: [], created_by_platform_user_id: user.id, created_by_name: user.name, published_at: '2026-11-02T09:00:00Z', created_at: '2026-11-02T09:00:00Z', updated_at: '2026-11-02T09:00:00Z'}]);
    return fail(res, 404, 'not_found', 'route not in mock');
  });
}).listen(PORT, () => console.log(`mock api on ${PORT}`));

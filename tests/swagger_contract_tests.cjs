// Checks every Platform API request the frontend builds against the published Swagger contract.
// Snapshot: docs/swagger-platform.snapshot.json  (from GET /swagger/platform/swagger.json, 2026-11-20).
// Refresh it with:  curl <backend>/swagger/platform/swagger.json -o docs/swagger-platform.snapshot.json
const fs = require('fs'), path = require('path'), assert = require('node:assert/strict');
const root = path.join(__dirname, '..');
const ts = require(path.join(root, 'node_modules/typescript'));
const swagger = JSON.parse(fs.readFileSync(path.join(root, 'docs/swagger-platform.snapshot.json'), 'utf8'));
const schemas = swagger.components.schemas;
const PREFIX = '/api/v1/platform';
const U = '3f2b8a52-8f1d-4c2e-9a5b-1d2c3e4f5a6b';

// ---- tiny TS loader (relative imports resolved, apiClient mocked) ----------
const calls = [];
class PlatformApiError extends Error { constructor(status, code, message, details) { super(message); this.status = status; this.code = code; this.details = details; } }
const apiClientMock = {
  PlatformApiError,
  requestPlatform: async (p, options = {}) => {
    calls.push({ path: p, method: (options.method || 'GET').toUpperCase(), body: options.body ? JSON.parse(options.body) : undefined });
    if (p.startsWith('/settings')) return { self_registration_enabled: true, default_trial_days: 3, default_trial_plan_id: 'start' };
    return [];
  },
  validationFields: () => ({}),
};
const cache = new Map();
function load(file) {
  const abs = path.join(root, 'src', file);
  if (cache.has(abs)) return cache.get(abs).exports;
  const src = fs.readFileSync(abs, 'utf8');
  const js = ts.transpileModule(src, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const m = { exports: {} };
  cache.set(abs, m);
  const req = (name) => {
    if (name.endsWith('/apiClient') || name === './apiClient') return apiClientMock;
    if (name.endsWith('.css')) return {};
    if (name.startsWith('.')) {
      const base = path.posix.normalize(path.posix.join(path.posix.dirname(file.replace(/\\/g, '/')), name));
      for (const ext of ['.ts', '.tsx', '/index.ts']) if (fs.existsSync(path.join(root, 'src', base + ext))) return load(base + ext);
      throw new Error(`cannot resolve ${name} from ${file}`);
    }
    return require(name);
  };
  new Function('exports', 'require', 'module', js)(m.exports, req, m);
  return m.exports;
}

// ---- contract helpers -------------------------------------------------------
const resolve = (s) => (s && s.$ref ? schemas[s.$ref.split('/').pop()] : s);
function findOperation(method, p) {
  const clean = p.split('?')[0];
  for (const [tpl, ops] of Object.entries(swagger.paths)) {
    const re = new RegExp('^' + tpl.replace(PREFIX, '').replace(/\{[^}]+\}/g, '[^/]+') + '$');
    if (re.test(clean) && ops[method.toLowerCase()]) return ops[method.toLowerCase()];
  }
  return null;
}
function checkBody(op, body, label) {
  const schema = resolve(op.requestBody?.content?.['application/json']?.schema);
  if (!schema) { assert.equal(body, undefined, `${label}: sends a body but the contract has none`); return; }
  const props = schema.properties || {}, required = schema.required || [];
  const keys = Object.keys(body || {});
  for (const k of keys) assert.ok(k in props, `${label}: field "${k}" is not in the contract (allowed: ${Object.keys(props).join(', ')})`);
  for (const k of required) assert.ok(keys.includes(k) && body[k] !== undefined, `${label}: required field "${k}" is missing`);
  for (const k of keys) {
    const p = resolve(props[k]), v = body[k];
    if (v === null || v === undefined) { assert.ok(p.nullable || !required.includes(k), `${label}: "${k}" must not be null`); continue; }
    if (p.type === 'integer') { assert.ok(Number.isInteger(v), `${label}: "${k}" must be an integer`); if (p.minimum !== undefined) assert.ok(v >= p.minimum, `${label}: "${k}" below minimum ${p.minimum}`); assert.ok(v <= 2147483647, `${label}: "${k}" exceeds int32`); }
    if (p.type === 'string' && p.maxLength) assert.ok(String(v).length <= p.maxLength, `${label}: "${k}" longer than ${p.maxLength}`);
    if (p.type === 'boolean') assert.equal(typeof v, 'boolean', `${label}: "${k}" must be boolean`);
    if (p.type === 'array') assert.ok(Array.isArray(v), `${label}: "${k}" must be an array`);
  }
}

(async () => {
  const platform = load('core/api/platform.service.ts').platformService;
  const ops = load('core/api/operations.live.ts');
  const features = load('core/api/features.live.ts');
  const settings = load('core/api/platform.settings.ts').settingsApi;
  const company = load('modules/companies/services/company.service.ts').companyService;
  const { invoicesApi, notificationsApi, supportApi, auditApi, appVersionApi, tenantExtrasApi, platformStatsApi } = features;
  const { operationsApi, contentApi } = ops;
  const T = 'token';

  // Exercise every API function with realistic inputs.
  await platform.me(T); await platform.logout(T, 'refresh'); await platform.refresh('rt-1'); await platform.login('user', 'pass1234', false); await platform.login('user', 'pass'); await platform.plans(T);
  await platform.createPlan(T, { id: 'gold', name: 'Gold', monthly_price: 500000, subscriber_limit: 2000, tower_limit: 10, description: null, active: true, sort_order: 4 });
  await platform.updatePlan(T, 'gold', { name: 'Gold+', monthly_price: 550000, active: false });
  await platform.disablePlan(T, 'gold'); await platform.tenants(T); await platform.dashboard(T); await platform.tenantStats(T, U); await platform.tenantNetwork(T, U);
  await platform.createTenant(T, { name: 'Net', slug: 'net', phone: '07700000000', plan_id: 'start', trial_days: 7, owner: { name: 'Owner', username: 'owner1', phone: '07700000001', password: 'x'.repeat(8) } });
  await platform.suspend(T, U, 'reason'); await platform.activate(T, U); await platform.startTrial(T, U, 7); await platform.renew(T, U, 1);
  await company.resetOwner(T, U);
  await operationsApi.upgrades(T); await operationsApi.approve(T, U, 'ok', '2026-12-01'); await operationsApi.reject(T, U, 'no');
  await operationsApi.staff(T); await operationsApi.createStaff(T, { name: 'A', username: 'a1', phone: '0770', password: 'x'.repeat(8), role: 'ops' });
  await operationsApi.updateStaff(T, U, { name: 'B', active: false }); await operationsApi.setPermissions(T, U, ['viewTenants']);
  await settings.read(T); await settings.update(T, { default_trial_days: 5, self_registration_enabled: false });
  await contentApi.activity(T);
  await contentApi.announcements(T); await contentApi.edit(T, U, { title: 'New title', body: 'Body text here' }); await contentApi.remove(T, U);
  await invoicesApi.list(T); await invoicesApi.get(T, U); await auditApi.list(T); await tenantExtrasApi.subscription(T, U); await tenantExtrasApi.updateSubscription(T, U, { plan_id: 'pro', ends_at: '2026-12-31', status: 'active', note: 'x' }); await tenantExtrasApi.stats(T, U); await tenantExtrasApi.tenant(T, U); await tenantExtrasApi.updateTenant(T, U, { name: 'شبكة', phone: '07701234567', timezone: 'Asia/Baghdad' }); await platformStatsApi.tenants(T, 'month'); await platformStatsApi.tenants(T, 'custom', '2026-10-01', '2026-10-31'); await supportApi.create(T, { tenant_id: U, subject: 'موضوع', body: 'نص', priority: 'high' }); await invoicesApi.update(T, U, { amount: 5000, due_at: '2026-12-01', period_start: '2026-11-01', period_end: '2026-11-30', note: 'n' }); await invoicesApi.update(T, U, { status: 'void' }); await auditApi.list(T, 2, 100, { q: 'x', from: '2026-11-01', to: '2026-11-23' }); await appVersionApi.list(T); await appVersionApi.get(T, 'android'); await appVersionApi.update(T, 'android', { latest_version: '1.4.2', min_supported_version: '1.2.0', store_url: 'https://play.google.com/store/apps/details?id=x', title: null, message: null, android_in_app_update: true, soft_force_days_remaining: 7, changelog: ['fix'] });
  await invoicesApi.recordPayment(T, U, { amount: 250000, method: 'cash', reference: null, paid_at: new Date().toISOString(), idempotency_key: 'k-1' }); await invoicesApi.recordPayment(T, U, { amount: 1, method: 'zain_cash', reference: 'R-1', idempotency_key: 'k-2' }); await invoicesApi.update(T, U, { status: 'issued' }); await invoicesApi.create(T, { tenant_id: U, amount: 1000, issue: true });
  await notificationsApi.list(T); await notificationsApi.summary(T); await notificationsApi.markRead(T, U); await notificationsApi.markAllRead(T);
  await supportApi.list(T); await supportApi.summary(T); await supportApi.get(T, U);
  await supportApi.update(T, U, { status: 'closed' }); for (const s of ['open', 'in_progress', 'waiting_tenant', 'resolved']) await supportApi.update(T, U, { status: s }); await supportApi.update(T, U, { priority: 'urgent' }); await supportApi.update(T, U, { assigned_to_platform_user_id: U }); await supportApi.update(T, U, { clear_assignee: true });
  await supportApi.reply(T, U, 'hello');

  // Announcement requests go through the real builder.
  const ann = load('modules/announcements/models/announcement.request.ts');
  const form = load('modules/announcements/models/announcement.form.ts');
  const soon = new Date(Date.now() + 5 * 86400000).toISOString().slice(0, 10);
  const companies = [
    { id: U, status: 'active', expiry: soon }, { id: '11111111-1111-4111-8111-111111111111', status: 'trial', expiry: '2099-01-01' },
    { id: '22222222-2222-4222-8222-222222222222', status: 'active', expiry: '2099-01-01' },
  ];
  const created = [];
  for (const audience of form.audiences) {
    const built = ann.buildCreateRequest({ title: 'Valid title', body: 'A valid announcement body.', audience }, companies);
    assert.ok(built.ok, `audience "${audience}" should resolve to recipients`);
    created.push(built.request);
    await contentApi.publish(T, built.request);
  }
  await contentApi.edit(T, U, ann.buildUpdateRequest({ title: 'Edited title', body: 'Edited body text', audience: form.audiences[0] }));

  // ---- 1) every call matches a documented route + method + body ----
  const KNOWN_GAPS = new Set(['GET /tenants/{id}/network']); // used by the UI, absent from the published contract
  const unmatched = new Set();
  let checked = 0;
  for (const c of calls) {
    const op = findOperation(c.method, c.path);
    if (!op) { unmatched.add(`${c.method} ${c.path.split('?')[0].replace(U, '{id}')}`); continue; }
    checkBody(op, c.body, `${c.method} ${c.path.split('?')[0].replace(U, '{id}')}`);
    checked++;
  }
  console.log(`PASS ${checked} API calls match the Swagger routes, methods and request bodies`);
  assert.deepEqual([...unmatched].sort(), [...KNOWN_GAPS].sort(), 'calls to routes that are not in the contract');
  console.log('PASS only known gap: GET /tenants/{id}/network is not in the published contract');

  // ---- 2) announcement audience resolution ----
  assert.equal(created[0].all_tenants, true); assert.equal(created[0].tenant_ids, undefined);
  assert.deepEqual(created[1].tenant_ids.sort(), [U, '22222222-2222-4222-8222-222222222222'].sort());
  assert.deepEqual(created[2].tenant_ids, ['11111111-1111-4111-8111-111111111111']);
  assert.deepEqual(created[3].tenant_ids, [U]);
  assert.ok(created.every(r => r.publish === true));
  const none = ann.buildCreateRequest({ title: 'Valid title', body: 'A valid announcement body.', audience: form.audiences[2] }, [{ id: U, status: 'active', expiry: '2099-01-01' }]);
  assert.equal(none.ok, false);
  console.log('PASS announcement audience resolves to all_tenants / tenant_ids and blocks an empty audience');

  // ---- 3) the old wrong shapes are gone ----
  assert.ok(!calls.some(c => c.body && ('audience' in c.body || 'assignee_id' in c.body)), 'legacy audience/assignee_id must not be sent');
  console.log('PASS legacy "audience" and "assignee_id" fields are no longer sent');
})().catch(e => { console.error(e); process.exitCode = 1; });

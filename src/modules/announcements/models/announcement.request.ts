import type {AnnouncementCreateRequest,AnnouncementInput,AnnouncementUpdateRequest} from '../../../core/api/operations.live';
import {licenseHint} from '../../../shared/ui/companyDisplay';
import {audiences} from './announcement.form';

/**
 * The published contract (CreatePlatformAnnouncementRequest) has no "audience" text:
 * it takes `all_tenants` or an explicit `tenant_ids` list, plus `publish`.
 * So the audience choice in the form is resolved to real company ids here.
 */
export type AudienceCompany = {id: string; status: string; expiry: string};

export const audienceAll = audiences[0];

/** null = every company (all_tenants). Otherwise the matching company ids (may be empty). */
export function audienceTenantIds(audience: string, companies: AudienceCompany[]): string[] | null {
  if (audience === audiences[0]) return null;
  if (audience === audiences[1]) return companies.filter(c => c.status === 'active').map(c => c.id);
  if (audience === audiences[2]) return companies.filter(c => c.status === 'trial').map(c => c.id);
  if (audience === audiences[3]) return companies.filter(c => licenseHint(c.expiry)?.tone === 'warn').map(c => c.id);
  return null;
}

export function audienceCount(audience: string, companies: AudienceCompany[]): number {
  const ids = audienceTenantIds(audience, companies);
  return ids === null ? companies.length : ids.length;
}

export type BuiltRequest<T> = {ok: true; request: T} | {ok: false; message: string};

export function buildCreateRequest(input: AnnouncementInput, companies: AudienceCompany[]): BuiltRequest<AnnouncementCreateRequest> {
  const ids = audienceTenantIds(input.audience, companies);
  if (ids === null) return {ok: true, request: {title: input.title, body: input.body, all_tenants: true, publish: true}};
  if (ids.length === 0) return {ok: false, message: 'لا توجد شركات تطابق هذه الفئة حالياً، اختاري فئة أخرى.'};
  return {ok: true, request: {title: input.title, body: input.body, all_tenants: false, tenant_ids: ids, publish: true}};
}

/** Editing changes the text only; the recipients of an announcement are not changed from the UI. */
export function buildUpdateRequest(input: AnnouncementInput): AnnouncementUpdateRequest {
  return {title: input.title, body: input.body};
}

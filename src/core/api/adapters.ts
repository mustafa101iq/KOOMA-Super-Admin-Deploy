import type { Company, Status, SubscriptionStatus, TenantStatus } from '../../mocks/data';
import type { PlatformTenant } from './platform.types';

export function toCompany(tenant: PlatformTenant): Company {
  const tenantStatus: TenantStatus = tenant.status === 'suspended' ? 'suspended' : 'active';
  const subscriptionStatus: SubscriptionStatus = ['active', 'trial', 'expired', 'cancelled'].includes(tenant.subscription_status)
    ? tenant.subscription_status : 'expired';
  const status: Status = tenantStatus === 'suspended' ? 'suspended' : subscriptionStatus;
  return {
    id: tenant.id, name: tenant.name, slug: tenant.slug, phone: tenant.phone,
    owner: tenant.owner?.name || '—', ownerUsername: tenant.owner?.username || '', ownerPhone: tenant.owner?.phone || '',
    governorate: 'غير مسجلة', // Not present in the Platform API payload.
    package: tenant.plan_id, status, tenantStatus, subscriptionStatus,
    subscribers: tenant.subscribers_used, limit: tenant.subscriber_limit,
    towers: tenant.towers_used, towerLimit: tenant.tower_limit,
    expiry: tenant.ends_at?.slice(0, 10) || '',
  };
}

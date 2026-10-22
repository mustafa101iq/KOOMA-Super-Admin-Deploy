import type { PlatformPlan } from '../../../core/api/platform.types';
import { planPrices, type Company } from '../../../mocks/data';
import { catalogKey } from '../../../core/catalogRuntime';

/** A local, deliberately synthetic catalog for the frontend preview only. */
export const INITIAL_CATALOG: PlatformPlan[] = planPrices.map((plan, index) => ({
  id: plan.id,
  name: plan.name,
  description: plan.description,
  monthly_price: plan.monthly,
  subscriber_limit: plan.subscriberLimit,
  tower_limit: plan.towerLimit,
  active: true,
  sort_order: index + 1,
  tenants_count: 0,
}));

export function activeCompanyCount(companies: Company[], planId: string): number {
  return companies.filter(c => c.package === planId && c.tenantStatus === 'active' &&
    (c.subscriptionStatus === 'active' || c.subscriptionStatus === 'trial')).length;
}

export function activePaidCompanyCount(companies: Company[], planId: string): number {
  return companies.filter(c => c.package === planId && c.tenantStatus === 'active' && c.subscriptionStatus === 'active').length;
}

export function loadCatalog(): PlatformPlan[] {
  try {
    const value = sessionStorage.getItem(catalogKey);
    if (!value) return INITIAL_CATALOG;
    const items: unknown = JSON.parse(value);
    if (!Array.isArray(items) || !items.every(item => typeof item === 'object' && item !== null &&
      typeof item.id === 'string' && typeof item.name === 'string' &&
      Number.isInteger(item.monthly_price) && Number.isInteger(item.subscriber_limit) &&
      Number.isInteger(item.tower_limit) && typeof item.active === 'boolean' &&
      Number.isInteger(item.sort_order))) return INITIAL_CATALOG;
    return items as PlatformPlan[];
  } catch {
    return INITIAL_CATALOG;
  }
}

export type Status = 'active' | 'trial' | 'suspended' | 'expired' | 'cancelled';
export type TenantStatus = 'active' | 'suspended';
export type SubscriptionStatus = 'active' | 'trial' | 'expired' | 'cancelled';
export interface Company {
  id: string; name: string; slug: string; owner: string; phone: string;
  ownerUsername: string; ownerPhone: string;
  /** Province is a UI-only demo field, not in PlatformTenantDto. */
  governorate: string;
  package: string;
  /** Combined display status; production uses tenantStatus and subscriptionStatus separately. */
  status: Status;
  tenantStatus: TenantStatus;
  subscriptionStatus: SubscriptionStatus;
  subscribers: number; limit: number; towers: number; towerLimit: number;
  expiry: string;
  previousStatus?: 'active' | 'trial';
}

export type {PlatformTenant as CompanyResponse} from '../../../core/api/api.types';

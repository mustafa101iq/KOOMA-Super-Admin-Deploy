/** Source: Kooma.Isp/Modules/Platform/Models/*.cs; Program.cs sets SnakeCaseLower. */
export type PlatformPlanId = string;
export interface ApiEnvelope<T> { success:boolean; data:T; meta?:{page:number;per_page:number;total:number}; }
export interface ApiFailure { success:false; error:{code:string;message:string;details?:unknown}; }
export interface PlatformUser { id:string;name:string;username:string;phone:string;role:string;permissions:string[];active:boolean; }
export interface PlatformLoginSuccess {access_token:string;refresh_token:string;token_type:'Bearer';expires_in:number;user:PlatformUser;}
export interface PlatformPlan {id:string;name:string;monthly_price:number;subscriber_limit:number;tower_limit:number;description:string|null;active:boolean;tenants_count:number;sort_order:number;}
export interface PlatformTenant {id:string;name:string;slug:string;phone:string;status:'active'|'suspended';timezone:string;plan_id:string;plan_name:string;subscription_status:'active'|'trial'|'expired'|'cancelled';ends_at:string;subscribers_used:number;subscriber_limit:number;towers_used:number;tower_limit:number;owner?:{id:string;name:string;username:string;phone:string};created_at:string;}
export interface PlatformDashboard {tenants:{total:number;active:number;suspended:number;subscription_expired:number};plans_breakdown:{plan_id:string;count:number}[];pending_upgrade_requests:number;estimated_mrr:number;new_tenants_this_month:number;recent_tenants:{id:string;name:string;plan_id:string;created_at:string}[];}
export interface CreateTenantRequest {name:string;slug:string;phone:string;timezone?:string;plan_id:string;trial_days?:number;owner:{name:string;username:string;phone:string;password:string};}

/** Distinguish configured tower flags from actual reachability reports. */
export type TowerConnectivity = 'reachable' | 'unreachable' | 'unknown';
export interface PlatformNetworkTower {
  id:string; name:string; code:string; location:string|null;
  active:boolean; is_primary:boolean; subscribers_count:number;
  connectivity:TowerConnectivity; latency_ms:number|null;
  checked_at:string|null; source:'agent_icmp'|null;
}
export interface PlatformTenantNetwork {
  tenant_id:string; tenant_name:string;
  registered_towers:number; enabled_towers:number;
  reachable_towers:number; unreachable_towers:number; unmonitored_towers:number;
  collected_at:string; status_source:string; towers:PlatformNetworkTower[];
}
export interface PlatformTenantStats {
  tenant_id:string;subscribers_used:number;subscriber_limit:number;
  towers_used:number;tower_limit:number;staff_count:number;
  subscription_status:string;remaining_days:number;
  usage:{subscribers_percent:number;towers_percent:number};
}

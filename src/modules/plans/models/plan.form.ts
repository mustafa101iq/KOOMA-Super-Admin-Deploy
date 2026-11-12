import type {PlatformPlan} from '../../../core/api/api.types';
export type PlanDraft=Omit<PlatformPlan,'tenants_count'>;

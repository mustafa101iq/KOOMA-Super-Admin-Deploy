import {useQuery} from '@tanstack/react-query';
import type {Session} from '../../../core/auth/session';
import {canReadPlans} from '../../../core/auth/permissions';
import {queryKeys} from '../../../core/api/queryKeys';
import {plansService} from '../services/plans.service';
export function plansQueryOptions(session:Session){return {queryKey:queryKeys.plans(session),enabled:canReadPlans(session.user),queryFn:()=>plansService.list(session.access_token)};}
export function usePlansQuery(session:Session){return useQuery(plansQueryOptions(session));}

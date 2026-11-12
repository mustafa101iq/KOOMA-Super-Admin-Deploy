import {useQuery} from '@tanstack/react-query';
import type {Session} from '../../../core/auth/session';
import {hasPermission} from '../../../core/auth/permissions';
import {queryKeys} from '../../../core/api/queryKeys';
import {dashboardService} from '../services/dashboard.service';
export function dashboardQueryOptions(session:Session){return {queryKey:queryKeys.dashboard(session),enabled:hasPermission(session.user,'viewPlatformStats'),queryFn:()=>dashboardService.read(session.access_token)};}
export function useDashboardQuery(session:Session){return useQuery(dashboardQueryOptions(session));}

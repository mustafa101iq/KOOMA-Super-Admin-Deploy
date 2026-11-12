import {toCompany} from '../../../core/api/adapters';
import {useQuery} from '@tanstack/react-query';
import type {Session} from '../../../core/auth/session';
import {hasPermission} from '../../../core/auth/permissions';
import {queryKeys} from '../../../core/api/queryKeys';
import {companyService} from '../services/company.service';
export function companiesQueryOptions(session:Session){return {queryKey:queryKeys.companies(session),enabled:hasPermission(session.user,'viewTenants'),queryFn:()=>companyService.list(session.access_token),select:(rows:Awaited<ReturnType<typeof companyService.list>>)=>rows.map(toCompany)};}
export function useCompaniesQuery(session:Session){return useQuery(companiesQueryOptions(session));}

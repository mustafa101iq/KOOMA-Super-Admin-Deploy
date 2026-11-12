import {platformService} from '../../../core/api/platform.service';
export const plansService={list:platformService.plans,create:platformService.createPlan,update:platformService.updatePlan,disable:platformService.disablePlan};

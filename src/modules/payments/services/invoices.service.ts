import {invoicesApi} from '../../../core/api/features.live';
export const invoicesService = {list: invoicesApi.list, get: invoicesApi.get, create: invoicesApi.create, recordPayment: invoicesApi.recordPayment};

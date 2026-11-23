import {invoicesApi} from '../../../core/api/features.live';
export const invoicesService = {list: invoicesApi.list, get: invoicesApi.get, create: invoicesApi.create, update: invoicesApi.update, recordPayment: invoicesApi.recordPayment};

import {invoicesApi} from '../../../core/api/features.live';
export const invoicesService = {list: invoicesApi.list, get: invoicesApi.get, recordPayment: invoicesApi.recordPayment};

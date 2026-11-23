import {invoicesApi, supportApi} from '../../../core/api/features.live';
export const actionItemsService = {invoices: invoicesApi.list, ticketSummary: supportApi.summary};
